use tauri_plugin_opener::OpenerExt;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Mutex, OnceLock};
use tauri::AppHandle;
use serde::{Deserialize, Serialize};

mod oauth;

#[cfg(desktop)]
use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager, WindowEvent,
};

static CLOSE_TO_TRAY: AtomicBool = AtomicBool::new(true);
static IS_POMO_RUNNING: AtomicBool = AtomicBool::new(false);
static POMO_TARGET_END_MS: AtomicU64 = AtomicU64::new(0);
static POMO_ALARM_PLAYED: AtomicBool = AtomicBool::new(false);
static DESKTOP_REMINDERS_JSON: OnceLock<Mutex<String>> = OnceLock::new();
static LAST_MINI_STATE_JSON: OnceLock<Mutex<String>> = OnceLock::new();

#[cfg(target_os = "windows")]
fn generate_timer_chime_wav(mode: &str) -> Vec<u8> {
    let sample_rate: u32 = 22050;
    let is_focus_done = mode == "pomodoro";
    let notes: &[(f64, f64, f64)] = if is_focus_done {
        &[
            (587.33, 0.00, 0.16),
            (880.00, 0.14, 0.18),
            (1174.66, 0.30, 0.34),
            (587.33, 0.72, 0.16),
            (880.00, 0.86, 0.18),
            (1174.66, 1.02, 0.40),
        ]
    } else {
        &[
            (659.25, 0.00, 0.18),
            (880.00, 0.16, 0.28),
            (659.25, 0.60, 0.18),
            (1046.50, 0.76, 0.34),
        ]
    };
    let total_secs = 1.5;
    let num_samples = (sample_rate as f64 * total_secs) as usize;
    let data_bytes = (num_samples * 2) as u32;
    let mut wav = Vec::with_capacity(44 + data_bytes as usize);
    wav.extend_from_slice(b"RIFF");
    wav.extend_from_slice(&(36 + data_bytes).to_le_bytes());
    wav.extend_from_slice(b"WAVE");
    wav.extend_from_slice(b"fmt ");
    wav.extend_from_slice(&16u32.to_le_bytes());
    wav.extend_from_slice(&1u16.to_le_bytes()); // PCM
    wav.extend_from_slice(&1u16.to_le_bytes()); // Mono
    wav.extend_from_slice(&sample_rate.to_le_bytes());
    wav.extend_from_slice(&(sample_rate * 2).to_le_bytes());
    wav.extend_from_slice(&2u16.to_le_bytes());
    wav.extend_from_slice(&16u16.to_le_bytes());
    wav.extend_from_slice(b"data");
    wav.extend_from_slice(&data_bytes.to_le_bytes());

    let two_pi = std::f64::consts::PI * 2.0;
    for i in 0..num_samples {
        let t = i as f64 / sample_rate as f64;
        let mut s = 0.0;
        for &(freq, start, dur) in notes {
            if t >= start && t <= start + dur {
                let lt = t - start;
                let env = (lt / 0.015).min(1.0) * (-lt * 6.5).exp();
                s += ((two_pi * freq * lt).sin() + 0.35 * (two_pi * freq * 2.0 * lt).sin()) * env;
            }
        }
        let clamped = (s * 0.34).clamp(-0.95, 0.95);
        let pcm = (clamped * 32767.0) as i16;
        wav.extend_from_slice(&pcm.to_le_bytes());
    }
    wav
}

#[cfg(target_os = "windows")]
fn send_windows_toast(title: &str, body: &str) {
    let lower = title.to_lowercase();
    let tag_opt = if lower.contains("hydration") || lower.contains("water") {
        Some("hydration")
    } else {
        None
    };
    send_windows_toast_tagged(title, body, tag_opt);
}

#[cfg(target_os = "windows")]
fn send_windows_toast_tagged(title: &str, body: &str, tag_opt: Option<&str>) {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x08000000;
    let safe_title: String = title.chars().filter(|&c| c != '\0').take(256).collect();
    let safe_body: String = body.chars().filter(|&c| c != '\0').take(1024).collect();
    let safe_tag: Option<String> = tag_opt.map(|tag| {
        let cleaned: String = tag
            .chars()
            .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
            .take(64)
            .collect();
        if cleaned.is_empty() { "fp_toast".to_string() } else { cleaned }
    });
    let tag_setup = if safe_tag.is_some() {
        "$tagVal = $env:FP_TOAST_TAG; \
         $toast.Tag = $tagVal; $toast.Group = $tagVal; \
         try { [Windows.UI.Notifications.ToastNotificationManager]::History.Remove($tagVal, $tagVal, 'FocusPulse'); } catch {}; "
    } else {
        ""
    };
    let script = format!(
        "[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] > $null; \
         $template = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02); \
         $textNodes = $template.GetElementsByTagName('text'); \
         $textNodes.Item(0).AppendChild($template.CreateTextNode($env:FP_TOAST_TITLE)) > $null; \
         $textNodes.Item(1).AppendChild($template.CreateTextNode($env:FP_TOAST_BODY)) > $null; \
         $toast = [Windows.UI.Notifications.ToastNotification]::new($template); \
         {} \
         try {{ [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('FocusPulse').Show($toast); }} \
         catch {{ [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}}\\WindowsPowerShell\\v1.0\\powershell.exe').Show($toast); }}",
        tag_setup
    );
    let mut cmd = std::process::Command::new("powershell");
    cmd.args(["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", &script])
        .env("FP_TOAST_TITLE", safe_title)
        .env("FP_TOAST_BODY", safe_body)
        .creation_flags(CREATE_NO_WINDOW);
    if let Some(tag_val) = safe_tag {
        cmd.env("FP_TOAST_TAG", tag_val);
    }
    let _ = cmd.spawn();
}

#[cfg(target_os = "windows")]
fn spawn_windows_timer_chime(mode: &str) {
    #[link(name = "winmm")]
    extern "system" {
        fn PlaySoundA(psz_sound: *const u8, hmod: isize, fdw_sound: u32) -> i32;
    }
    const SND_MEMORY: u32 = 0x0004;
    const SND_NODEFAULT: u32 = 0x0002;
    let m = mode.to_string();
    std::thread::spawn(move || {
        let wav = generate_timer_chime_wav(&m);
        unsafe {
            PlaySoundA(wav.as_ptr(), 0, SND_MEMORY | SND_NODEFAULT);
        }
    });
}

#[cfg(target_os = "windows")]
fn confirm_exit_while_pomodoro_running() -> bool {
    extern "system" {
        fn MessageBoxW(hwnd: isize, text: *const u16, caption: *const u16, u_type: u32) -> i32;
    }
    fn to_wide(s: &str) -> Vec<u16> {
        s.encode_utf16().chain(std::iter::once(0)).collect()
    }
    let text = to_wide("Your Pomodoro timer is currently running!\n\nExiting FocusPulse from the tray will stop your active Pomodoro timer.\n\nDo you still want to exit?");
    let caption = to_wide("FocusPulse — Pomodoro Running");
    const MB_YESNO: u32 = 0x00000004;
    const MB_ICONWARNING: u32 = 0x00000030;
    const MB_TOPMOST: u32 = 0x00040000;
    const IDYES: i32 = 6;
    unsafe { MessageBoxW(0, text.as_ptr(), caption.as_ptr(), MB_YESNO | MB_ICONWARNING | MB_TOPMOST) == IDYES }
}

#[cfg(desktop)]
fn compute_bottom_right_mini_pos(app: &AppHandle) -> (f64, f64) {
    if let Ok(Some(monitor)) = app.primary_monitor() {
        let scale = monitor.scale_factor().max(0.5);
        let p = monitor.position();
        let s = monitor.size();
        let ox = (p.x as f64) / scale;
        let oy = (p.y as f64) / scale;
        let w = (s.width as f64) / scale;
        let h = (s.height as f64) / scale;
        return (
            (ox + w - 292.0 - 20.0).max(ox + 8.0),
            (oy + h - 118.0 - 60.0).max(oy + 8.0),
        );
    }
    (100.0, 100.0)
}

#[cfg(desktop)]
fn open_or_focus_mini_window(app: &AppHandle, bottom_right: bool) -> Result<(), String> {
    let (pos_x, pos_y) = compute_bottom_right_mini_pos(app);
    if let Some(mini) = app.get_webview_window("mini") {
        let _ = mini.show();
        let _ = mini.unminimize();
        let _ = mini.set_always_on_top(true);
        if bottom_right {
            let _ = mini.set_position(tauri::LogicalPosition::new(pos_x, pos_y));
        }
        let _ = mini.set_focus();
        if let Some(m) = LAST_MINI_STATE_JSON.get().and_then(|l| l.lock().ok()) {
            if !m.is_empty() {
                let _ = mini.emit("fp-pomo-mini-sync", m.clone());
            }
        }
        return Ok(());
    }
    let mini = tauri::WebviewWindowBuilder::new(
        app,
        "mini",
        tauri::WebviewUrl::App("index.html?mini=1".into()),
    )
    .title("FocusPulse Mini")
    .inner_size(292.0, 118.0)
    .position(pos_x, pos_y)
    .resizable(false)
    .decorations(false)
    .always_on_top(true)
    .skip_taskbar(false)
    .build()
    .map_err(|e| format!("Failed to create mini player window: {}", e))?;
    let _ = mini.set_focus();
    Ok(())
}

/// Typed representation of FocusPulse application metadata
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub identifier: String,
    pub platform: String,
    pub is_desktop: bool,
    pub is_mobile: bool,
}

/// Typed representation of window state for UI synchronization
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowState {
    pub is_maximized: bool,
    pub is_fullscreen: bool,
    pub is_minimized: bool,
    pub is_visible: bool,
}

/// Typed result for file backup operations
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileOperationResult {
    pub success: bool,
    pub message: String,
    pub file_path: Option<String>,
}

const MAX_IPC_JSON_BYTES: usize = 2 * 1024 * 1024;
const MAX_BACKUP_BYTES: usize = 16 * 1024 * 1024;
const MAX_PNG_BYTES: usize = 16 * 1024 * 1024;

pub(crate) fn validate_safe_external_url(url: &str) -> Result<String, String> {
    let trimmed = url.trim();
    if trimmed.is_empty() || trimmed.len() > 2048 {
        return Err("Security Violation: Invalid external URL length.".to_string());
    }
    if !(trimmed.starts_with("https://")
        || trimmed.starts_with("http://")
        || trimmed.starts_with("mailto:"))
    {
        return Err("Security Violation: Only http://, https://, and mailto: protocols are permitted.".to_string());
    }
    if trimmed.chars().any(|c| {
        c.is_control()
            || c.is_whitespace()
            || matches!(c, '"' | '\'' | '`' | '<' | '>' | '^' | '|' | '&' | ';')
    }) {
        return Err("Security Violation: URL contains unsafe characters.".to_string());
    }
    Ok(trimmed.to_string())
}

pub(crate) fn open_url_in_default_browser(app: &AppHandle, url: &str) -> Result<(), String> {
    let safe_url = validate_safe_external_url(url)?;
    let trimmed = safe_url.as_str();

    // 1. Primary: Official Tauri v2 Opener plugin
    if let Ok(()) = app.opener().open_url(trimmed, None::<&str>) {
        return Ok(());
    }

    // 2. Windows fallback using Windows ShellExecute via rundll32 or explorer (never cmd.exe)
    #[cfg(target_os = "windows")]
    {
        let _ = std::process::Command::new("rundll32.exe")
            .args(["url.dll,FileProtocolHandler", trimmed])
            .spawn()
            .or_else(|_| {
                std::process::Command::new("explorer.exe")
                    .arg(trimmed)
                    .spawn()
            });
    }

    #[cfg(target_os = "macos")]
    {
        let _ = std::process::Command::new("open").arg(trimmed).spawn();
    }

    #[cfg(target_os = "linux")]
    {
        let _ = std::process::Command::new("xdg-open").arg(trimmed).spawn();
    }

    #[cfg(target_os = "android")]
    {
        let _ = std::process::Command::new("am")
            .args(["start", "-a", "android.intent.action.VIEW", "-d", trimmed])
            .spawn();
    }

    Ok(())
}

#[tauri::command]
async fn get_app_info() -> Result<AppInfo, String> {
    let platform = if cfg!(target_os = "windows") {
        "windows"
    } else if cfg!(target_os = "android") {
        "android"
    } else if cfg!(target_os = "macos") {
        "macos"
    } else if cfg!(target_os = "linux") {
        "linux"
    } else {
        "web"
    };

    Ok(AppInfo {
        name: "FocusPulse".to_string(),
        version: "1.1.0".to_string(),
        identifier: "com.focuspulse.app".to_string(),
        platform: platform.to_string(),
        is_desktop: cfg!(desktop),
        is_mobile: cfg!(target_os = "android") || cfg!(target_os = "ios"),
    })
}

#[tauri::command]
fn open_external_url(app: AppHandle, url: String) -> Result<(), String> {
    open_url_in_default_browser(&app, &url)
}

#[tauri::command]
fn window_ready_to_show(app: AppHandle) -> Result<(), String> {
    #[cfg(desktop)]
    {
        if let Some(win) = app.get_webview_window("main") {
            if !win.is_maximized().unwrap_or(false) {
                let _ = win.maximize();
            }
            let _ = win.show();
            let _ = win.set_focus();
        }
    }
    let _ = app;
    Ok(())
}

#[tauri::command]
fn window_minimize(app: AppHandle) -> Result<(), String> {
    #[cfg(desktop)]
    {
        if let Some(win) = app.get_webview_window("main") {
            win.minimize().map_err(|e| e.to_string())?;
        }
    }
    let _ = app;
    Ok(())
}

#[tauri::command]
fn window_toggle_maximize(app: AppHandle) -> Result<bool, String> {
    #[cfg(desktop)]
    {
        if let Some(win) = app.get_webview_window("main") {
            if win.is_maximized().unwrap_or(false) {
                win.unmaximize().map_err(|e| e.to_string())?;
                let _ = win.set_size(tauri::LogicalSize::new(480.0, 720.0));
                let _ = win.center();
                return Ok(false);
            } else {
                win.maximize().map_err(|e| e.to_string())?;
                return Ok(true);
            }
        }
    }
    let _ = app;
    Ok(false)
}

#[tauri::command]
fn window_toggle_fullscreen(app: AppHandle) -> Result<bool, String> {
    #[cfg(desktop)]
    {
        if let Some(win) = app.get_webview_window("main") {
            let is_fullscreen = win.is_fullscreen().unwrap_or(false);
            let target = !is_fullscreen;
            win.set_fullscreen(target).map_err(|e| e.to_string())?;
            return Ok(target);
        }
    }
    let _ = app;
    Ok(false)
}

#[tauri::command]
fn window_get_state(app: AppHandle) -> Result<WindowState, String> {
    #[cfg(desktop)]
    {
        if let Some(win) = app.get_webview_window("main") {
            return Ok(WindowState {
                is_maximized: win.is_maximized().unwrap_or(false),
                is_fullscreen: win.is_fullscreen().unwrap_or(false),
                is_minimized: win.is_minimized().unwrap_or(false),
                is_visible: win.is_visible().unwrap_or(true),
            });
        }
    }
    let _ = app;
    Ok(WindowState {
        is_maximized: false,
        is_fullscreen: false,
        is_minimized: false,
        is_visible: true,
    })
}

#[tauri::command]
fn window_close_or_hide(app: AppHandle, close_to_tray: Option<bool>, pomodoro_running: Option<bool>) -> Result<(), String> {
    #[cfg(desktop)]
    {
        if let Some(val) = close_to_tray {
            CLOSE_TO_TRAY.store(val, Ordering::SeqCst);
        }
        let running = pomodoro_running.unwrap_or_else(|| IS_POMO_RUNNING.load(Ordering::SeqCst));
        if running {
            IS_POMO_RUNNING.store(true, Ordering::SeqCst);
            let _ = open_or_focus_mini_window(&app, true);
        }
        if let Some(win) = app.get_webview_window("main") {
            if running || CLOSE_TO_TRAY.load(Ordering::SeqCst) {
                win.hide().map_err(|e| e.to_string())?;
            } else {
                win.close().map_err(|e| e.to_string())?;
            }
        }
    }
    let _ = (app, close_to_tray, pomodoro_running);
    Ok(())
}

#[tauri::command]
fn exit_app_completely(app: AppHandle) -> Result<(), String> {
    #[cfg(desktop)]
    {
        IS_POMO_RUNNING.store(false, Ordering::SeqCst);
        if let Some(mini) = app.get_webview_window("mini") {
            let _ = mini.close();
        }
        app.exit(0);
    }
    #[cfg(not(desktop))]
    let _ = app;
    Ok(())
}

#[tauri::command]
fn sync_exe_settings(close_to_tray: Option<bool>, run_at_startup: Option<bool>) -> Result<(), String> {
    if let Some(val) = close_to_tray {
        CLOSE_TO_TRAY.store(val, Ordering::SeqCst);
    }
    #[cfg(target_os = "windows")]
    if let Some(enabled) = run_at_startup {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let reg_key = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
        if enabled {
            let exe_path = std::env::current_exe().map_err(|e| format!("Failed to locate executable: {}", e))?;
            let quoted = format!("\"{}\"", exe_path.to_string_lossy());
            let out = std::process::Command::new("reg.exe")
                .args(["add", reg_key, "/v", "FocusPulse", "/t", "REG_SZ", "/d", &quoted, "/f"])
                .creation_flags(CREATE_NO_WINDOW)
                .output()
                .map_err(|e| format!("Failed to run reg.exe: {}", e))?;
            if !out.status.success() {
                return Err(String::from_utf8_lossy(&out.stderr).trim().to_string());
            }
        } else {
            let _ = std::process::Command::new("reg.exe")
                .args(["delete", reg_key, "/v", "FocusPulse", "/f"])
                .creation_flags(CREATE_NO_WINDOW)
                .output();
        }
    }
    #[cfg(not(target_os = "windows"))]
    let _ = run_at_startup;
    Ok(())
}

#[tauri::command]
fn get_exe_startup_status() -> bool {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        if let Ok(out) = std::process::Command::new("reg.exe")
            .args(["query", r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run", "/v", "FocusPulse"])
            .creation_flags(CREATE_NO_WINDOW)
            .output()
        {
            return out.status.success();
        }
    }
    false
}

#[tauri::command]
async fn open_pomo_mini_window(app: AppHandle, bottom_right: Option<bool>) -> Result<(), String> {
    #[cfg(desktop)]
    {
        open_or_focus_mini_window(&app, bottom_right.unwrap_or(true))?;
    }
    #[cfg(not(desktop))]
    let _ = (app, bottom_right);
    Ok(())
}

#[tauri::command]
fn close_pomo_mini_window(app: AppHandle) -> Result<(), String> {
    #[cfg(desktop)]
    {
        if let Some(mini) = app.get_webview_window("mini") {
            let _ = mini.close();
        }
    }
    #[cfg(not(desktop))]
    let _ = app;
    Ok(())
}

#[tauri::command]
fn sync_pomo_mini_state(app: AppHandle, state_json: String) -> Result<(), String> {
    if state_json.len() > MAX_IPC_JSON_BYTES {
        return Err("Mini state payload exceeds size limit".to_string());
    }
    #[cfg(desktop)]
    {
        if let Ok(val) = serde_json::from_str::<serde_json::Value>(&state_json) {
            let running = val.get("isRunning").and_then(|v| v.as_bool()).unwrap_or(false);
            let target_end = val.get("targetEndTimeMs").and_then(|v| v.as_u64()).unwrap_or(0);
            IS_POMO_RUNNING.store(running, Ordering::SeqCst);
            if running && target_end > 0 {
                let prev = POMO_TARGET_END_MS.swap(target_end, Ordering::SeqCst);
                if prev != target_end {
                    POMO_ALARM_PLAYED.store(false, Ordering::SeqCst);
                }
            } else if !running {
                POMO_TARGET_END_MS.store(0, Ordering::SeqCst);
            }
        }
        let store = LAST_MINI_STATE_JSON.get_or_init(|| Mutex::new(String::new()));
        if let Ok(mut guard) = store.lock() {
            *guard = state_json.clone();
        }
        let _ = app.emit("fp-pomo-mini-sync", state_json);
    }
    #[cfg(not(desktop))]
    let _ = (app, state_json);
    Ok(())
}

#[tauri::command]
fn sync_desktop_reminders(payload_json: String) -> Result<(), String> {
    if payload_json.len() > MAX_IPC_JSON_BYTES {
        return Err("Reminder sync payload exceeds size limit".to_string());
    }
    let store = DESKTOP_REMINDERS_JSON.get_or_init(|| Mutex::new(String::new()));
    if let Ok(mut guard) = store.lock() {
        *guard = payload_json;
    }
    Ok(())
}

#[tauri::command]
fn focus_main_window_from_mini(app: AppHandle, open_pomodoro: Option<bool>) -> Result<(), String> {
    #[cfg(desktop)]
    {
        if let Some(win) = app.get_webview_window("main") {
            let _ = win.show();
            let _ = win.unminimize();
            let _ = win.set_always_on_top(true);
            let _ = win.set_focus();
            let _ = win.set_always_on_top(false);
            if open_pomodoro.unwrap_or(true) {
                let _ = win.emit("fp-open-pomodoro-view", ());
            }
        } else {
            let win = tauri::WebviewWindowBuilder::new(
                &app,
                "main",
                tauri::WebviewUrl::App("index.html".into()),
            )
            .title("FocusPulse \u{2014} Study, Tasks, Habits & Hydration")
            .inner_size(1280.0, 820.0)
            .min_inner_size(480.0, 720.0)
            .resizable(true)
            .decorations(false)
            .build()
            .map_err(|e| format!("Failed to restore FocusPulse window: {}", e))?;
            let _ = win.set_focus();
        }
    }
    #[cfg(not(desktop))]
    let _ = (app, open_pomodoro);
    Ok(())
}

#[tauri::command]
fn mini_pomo_action(app: AppHandle, action: String) -> Result<(), String> {
    #[cfg(desktop)]
    {
        let _ = app.emit("fp-pomo-mini-action", action);
    }
    #[cfg(not(desktop))]
    let _ = (app, action);
    Ok(())
}

#[tauri::command]
fn play_timer_alarm_sound(mode: Option<String>) -> Result<(), String> {
    POMO_ALARM_PLAYED.store(true, Ordering::SeqCst);
    #[cfg(target_os = "windows")]
    {
        let m = mode.unwrap_or_else(|| "pomodoro".to_string());
        spawn_windows_timer_chime(&m);
    }
    #[cfg(not(target_os = "windows"))]
    let _ = mode;
    Ok(())
}

#[tauri::command]
fn send_native_notification(title: String, body: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    send_windows_toast(&title, &body);
    let _ = (title, body);
    Ok(())
}

#[tauri::command]
async fn secure_export_backup(json_content: String) -> Result<FileOperationResult, String> {
    if json_content.trim().is_empty() {
        return Err("Cannot export empty state backup".to_string());
    }
    if json_content.len() > MAX_BACKUP_BYTES {
        return Err("Backup export exceeds maximum allowed size".to_string());
    }

    #[cfg(desktop)]
    {
        if let Some(mut download_dir) = dirs_download() {
            let filename = format!("focuspulse-backup-{}.json", chrono_timestamp());
            download_dir.push(&filename);
            let path_str = download_dir.to_string_lossy().to_string();
            match std::fs::write(&download_dir, json_content) {
                Ok(_) => {
                    return Ok(FileOperationResult {
                        success: true,
                        message: format!("Backup safely exported to {}", filename),
                        file_path: Some(path_str),
                    });
                }
                Err(e) => return Err(format!("Failed to write backup file: {}", e)),
            }
        }
    }

    Ok(FileOperationResult {
        success: false,
        message: "Desktop export not supported on this platform".to_string(),
        file_path: None,
    })
}

fn allowed_backup_roots() -> Vec<std::path::PathBuf> {
    let mut roots = Vec::new();
    for env_key in ["USERPROFILE", "HOME"] {
        if let Ok(base) = std::env::var(env_key) {
            for folder in ["Downloads", "Documents", "Desktop"] {
                let candidate = std::path::PathBuf::from(&base).join(folder);
                if let Ok(canon) = std::fs::canonicalize(&candidate) {
                    if !roots.contains(&canon) {
                        roots.push(canon);
                    }
                }
            }
        }
    }
    roots
}

fn validate_backup_read_path(file_path: &str, allowed_roots: &[std::path::PathBuf]) -> Result<std::path::PathBuf, String> {
    let trimmed = file_path.trim();
    if trimmed.is_empty() {
        return Err("No backup file path provided".to_string());
    }
    let canon = std::fs::canonicalize(trimmed)
        .map_err(|_| "Selected file does not exist or cannot be resolved".to_string())?;
    let meta = std::fs::metadata(&canon)
        .map_err(|_| "Selected file metadata unavailable".to_string())?;
    if !meta.is_file() {
        return Err("Selected path is not a regular file".to_string());
    }
    if meta.len() > MAX_BACKUP_BYTES as u64 {
        return Err("Backup file exceeds maximum allowed size".to_string());
    }
    let ext_ok = canon
        .extension()
        .and_then(|s| s.to_str())
        .map(|ext| ext.eq_ignore_ascii_case("json"))
        .unwrap_or(false);
    if !ext_ok {
        return Err("Only valid .json FocusPulse backup files are supported".to_string());
    }
    let has_hidden_component = canon.components().any(|comp| match comp {
        std::path::Component::Normal(seg) => seg.to_string_lossy().starts_with('.'),
        _ => false,
    });
    if has_hidden_component {
        return Err("Access denied for hidden directories or files".to_string());
    }
    if !allowed_roots.iter().any(|root| canon.starts_with(root)) {
        return Err("Access denied: backups can only be read from Downloads, Documents, or Desktop".to_string());
    }
    Ok(canon)
}

#[tauri::command]
async fn secure_read_backup(file_path: String) -> Result<String, String> {
    let roots = allowed_backup_roots();
    let canon = validate_backup_read_path(&file_path, &roots)?;
    let content = std::fs::read_to_string(&canon).map_err(|e| format!("Could not read file: {}", e))?;
    let parsed: serde_json::Value = serde_json::from_str(&content)
        .map_err(|_| "Selected file is not valid JSON".to_string())?;
    if !parsed.is_object() {
        return Err("Invalid FocusPulse backup structure".to_string());
    }
    Ok(content)
}

#[cfg(desktop)]
fn dirs_download() -> Option<std::path::PathBuf> {
    if let Ok(user_profile) = std::env::var("USERPROFILE") {
        let p = std::path::PathBuf::from(user_profile).join("Downloads");
        if p.exists() {
            return Some(p);
        }
    }
    if let Ok(home) = std::env::var("HOME") {
        let p = std::path::PathBuf::from(home).join("Downloads");
        if p.exists() {
            return Some(p);
        }
    }
    std::env::current_dir().ok()
}

fn decode_base64_bytes(input: &str) -> Result<Vec<u8>, String> {
    let raw = input.split(',').last().unwrap_or(input).trim();
    let estimated_max_b64 = ((MAX_PNG_BYTES + 2) / 3) * 4 + 1024;
    if raw.len() > estimated_max_b64 {
        return Err("Image payload exceeds maximum allowed size".to_string());
    }
    let mut out = Vec::with_capacity((raw.len() * 3) / 4);
    let mut buf: u32 = 0;
    let mut bits: u8 = 0;
    for b in raw.bytes() {
        let val = match b {
            b'A'..=b'Z' => b - b'A',
            b'a'..=b'z' => b - b'a' + 26,
            b'0'..=b'9' => b - b'0' + 52,
            b'+' => 62,
            b'/' => 63,
            b'=' | b'\n' | b'\r' | b' ' | b'\t' => continue,
            _ => return Err("Invalid base64 character".to_string()),
        };
        buf = (buf << 6) | (val as u32);
        bits += 6;
        if bits >= 8 {
            bits -= 8;
            out.push(((buf >> bits) & 0xff) as u8);
            if out.len() > MAX_PNG_BYTES {
                return Err("Decoded image exceeds maximum allowed size".to_string());
            }
        }
    }
    Ok(out)
}

fn sanitize_png_filename(file_name: &str) -> String {
    let base = std::path::Path::new(file_name)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("focuspulse-card");
    let mut clean: String = base
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_' { c } else { '_' })
        .collect();
    while clean.contains("..") {
        clean = clean.replace("..", "_");
    }
    clean = clean.trim_start_matches('.').to_string();
    if clean.is_empty() {
        clean = "focuspulse-card".to_string();
    }
    if clean.len() > 100 {
        clean.truncate(100);
    }
    if clean.to_lowercase().ends_with(".png") {
        clean
    } else {
        format!("{}.png", clean)
    }
}

fn is_valid_png_signature(bytes: &[u8]) -> bool {
    const PNG_SIG: [u8; 8] = [0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a];
    bytes.len() >= PNG_SIG.len() && bytes.starts_with(&PNG_SIG)
}

#[tauri::command]
async fn save_share_image_png(base64_data: String, file_name: String) -> Result<FileOperationResult, String> {
    #[cfg(desktop)]
    {
        let bytes = decode_base64_bytes(&base64_data)?;
        if bytes.is_empty() {
            return Err("Image buffer is empty".to_string());
        }
        if !is_valid_png_signature(&bytes) {
            return Err("Invalid PNG image signature".to_string());
        }
        let final_name = sanitize_png_filename(&file_name);
        if let Some(download_dir) = dirs_download() {
            let canon_dir = std::fs::canonicalize(&download_dir).unwrap_or(download_dir);
            let target_path = canon_dir.join(&final_name);
            if target_path.parent() != Some(canon_dir.as_path()) {
                return Err("Security Violation: Invalid export destination path".to_string());
            }
            let path_str = target_path.to_string_lossy().to_string();
            std::fs::write(&target_path, &bytes).map_err(|e| format!("Failed to save PNG: {}", e))?;
            return Ok(FileOperationResult {
                success: true,
                message: format!("Saved {} to Downloads", final_name),
                file_path: Some(path_str),
            });
        }
    }
    let _ = (base64_data, file_name);
    Ok(FileOperationResult {
        success: false,
        message: "Desktop Downloads path unavailable".to_string(),
        file_path: None,
    })
}

#[cfg(desktop)]
fn chrono_timestamp() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let now = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default();
    format!("{}", now.as_secs())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();

    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
        if let Some(win) = app.get_webview_window("main") {
            let _ = win.show();
            let _ = win.unminimize();
            let _ = win.set_focus();
            let _ = win.emit("single-instance-focus", ());
        }
    }));

    builder
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            #[cfg(desktop)]
            {
                let show_item = MenuItemBuilder::with_id("tray_show", "Show FocusPulse").build(app)?;
                let mini_item = MenuItemBuilder::with_id("tray_mini", "Open Mini Player").build(app)?;
                let toggle_item = MenuItemBuilder::with_id("tray_toggle_pomo", "Play / Pause Pomodoro").build(app)?;
                let quit_item = MenuItemBuilder::with_id("tray_quit", "Exit FocusPulse").build(app)?;
                let tray_menu = MenuBuilder::new(app)
                    .items(&[&show_item, &mini_item, &toggle_item, &quit_item])
                    .build()?;

                let mut tray_builder = TrayIconBuilder::new()
                    .menu(&tray_menu)
                    .tooltip("FocusPulse — Foc-it")
                    .show_menu_on_left_click(false)
                    .on_menu_event(|app_handle, event| {
                        match event.id().as_ref() {
                            "tray_show" => {
                                let _ = focus_main_window_from_mini(app_handle.clone(), Some(false));
                            }
                            "tray_mini" => {
                                let _ = open_or_focus_mini_window(app_handle, true);
                            }
                            "tray_toggle_pomo" => {
                                let _ = app_handle.emit("tray_toggle_timer", ());
                                let _ = app_handle.emit("fp-pomo-mini-action", "toggle".to_string());
                            }
                            "tray_quit" => {
                                if IS_POMO_RUNNING.load(Ordering::SeqCst) {
                                    #[cfg(target_os = "windows")]
                                    if !confirm_exit_while_pomodoro_running() {
                                        return;
                                    }
                                }
                                app_handle.exit(0);
                            }
                            _ => {}
                        }
                    })
                    .on_tray_icon_event(|tray, event| {
                        if let TrayIconEvent::Click {
                            button: MouseButton::Left,
                            button_state: MouseButtonState::Up,
                            ..
                        } = event
                        {
                            let _ = focus_main_window_from_mini(tray.app_handle().clone(), Some(false));
                        }
                    });
                if let Some(icon) = app.default_window_icon() {
                    tray_builder = tray_builder.icon(icon.clone());
                }
                let _ = tray_builder.build(app)?;

                // Pre-maximize hidden main window so it never blinks unmaximized/black before WebView2 first paint
                if let Some(main_win) = app.get_webview_window("main") {
                    let _ = main_win.maximize();
                }
                let fallback_handle = app.handle().clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(900));
                    if let Some(w) = fallback_handle.get_webview_window("main") {
                        if !w.is_visible().unwrap_or(true) {
                            let _ = w.maximize();
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                });

                // Background Windows notification daemon thread for 8 AM tasks, 7 PM habits, hydration & custom AI reminders
                #[cfg(target_os = "windows")]
                {
                    let daemon_handle = app.handle().clone();
                    std::thread::spawn(move || {
                        use std::collections::HashSet;
                        let mut fired_custom: HashSet<String> = HashSet::new();
                        let mut last_water_ts: u64 = 0;
                        let mut last_water_intake_ml: u64 = u64::MAX;
                        loop {
                            std::thread::sleep(std::time::Duration::from_secs(2));
                            let now_ms = std::time::SystemTime::now()
                                .duration_since(std::time::UNIX_EPOCH)
                                .unwrap_or_default()
                                .as_millis() as u64;

                            // Backup Pomodoro completion sound & notification if WebView timer was throttled while closed to mini-player/tray
                            let target_end = POMO_TARGET_END_MS.load(Ordering::SeqCst);
                            if IS_POMO_RUNNING.load(Ordering::SeqCst)
                                && target_end > 0
                                && now_ms >= target_end + 800
                                && !POMO_ALARM_PLAYED.swap(true, Ordering::SeqCst)
                            {
                                spawn_windows_timer_chime("pomodoro");
                                send_windows_toast("Pomodoro Time's Up! 🎉", "Your FocusPulse timer has finished.");
                            }

                            let json_opt = DESKTOP_REMINDERS_JSON
                                .get()
                                .and_then(|m| m.lock().ok())
                                .map(|g| g.clone());
                            if let Some(raw) = json_opt {
                                if let Ok(v) = serde_json::from_str::<serde_json::Value>(&raw) {
                                    if !v.get("enabled").and_then(|x| x.as_bool()).unwrap_or(true) {
                                        continue;
                                    }
                                    if let Some(arr) = v.get("customReminders").and_then(|x| x.as_array()) {
                                        for item in arr {
                                            let id = item.get("id").and_then(|x| x.as_str()).unwrap_or("");
                                            let title = item.get("title").and_then(|x| x.as_str()).unwrap_or("Reminder");
                                            let trigger = item.get("triggerAtMs").and_then(|x| x.as_u64()).unwrap_or(0);
                                            if !id.is_empty() && trigger > 0 && now_ms >= trigger && !fired_custom.contains(id) {
                                                fired_custom.insert(id.to_string());
                                                send_windows_toast(&format!("⏰ Reminder: {}", title), "Scheduled FocusPulse reminder.");
                                            }
                                        }
                                    }
                                    let intake_ml = v.get("waterIntakeMl").and_then(|x| x.as_u64()).unwrap_or(0);
                                    if last_water_intake_ml != u64::MAX && intake_ml > last_water_intake_ml {
                                        last_water_ts = now_ms;
                                    }
                                    last_water_intake_ml = intake_ml;

                                    let is_main_visible_focused = daemon_handle
                                        .get_webview_window("main")
                                        .map(|w| w.is_visible().unwrap_or(true) && w.is_focused().unwrap_or(false))
                                        .unwrap_or(false);

                                    if v.get("waterEnabled").and_then(|x| x.as_bool()).unwrap_or(false)
                                        && v.get("waterRemainingMl").and_then(|x| x.as_u64()).unwrap_or(0) > 0
                                    {
                                        let interval_ms = v.get("waterIntervalMin").and_then(|x| x.as_u64()).unwrap_or(90).max(15) * 60_000;
                                        if last_water_ts == 0 || is_main_visible_focused {
                                            if last_water_ts == 0 {
                                                last_water_ts = now_ms;
                                            }
                                        } else if now_ms.saturating_sub(last_water_ts) >= interval_ms {
                                            last_water_ts = now_ms;
                                            let glass = v.get("glassSizeMl").and_then(|x| x.as_u64()).unwrap_or(250);
                                            send_windows_toast("Hydration Reminder 💧", &format!("Time for a {}ml glass of water!", glass));
                                        }
                                    }
                                }
                            }
                        }
                    });
                }
            }
            let _ = app;
            Ok(())
        })
        .on_window_event(|window, event| {
            #[cfg(desktop)]
            if window.label() == "main" {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    if IS_POMO_RUNNING.load(Ordering::SeqCst) {
                        api.prevent_close();
                        let _ = open_or_focus_mini_window(window.app_handle(), true);
                        let _ = window.hide();
                    } else if CLOSE_TO_TRAY.load(Ordering::SeqCst) {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_app_info,
            open_external_url,
            window_ready_to_show,
            window_minimize,
            window_toggle_maximize,
            window_toggle_fullscreen,
            window_get_state,
            window_close_or_hide,
            exit_app_completely,
            sync_exe_settings,
            get_exe_startup_status,
            send_native_notification,
            play_timer_alarm_sound,
            secure_export_backup,
            secure_read_backup,
            save_share_image_png,
            open_pomo_mini_window,
            close_pomo_mini_window,
            sync_pomo_mini_state,
            sync_desktop_reminders,
            focus_main_window_from_mini,
            mini_pomo_action,
            oauth::start_google_oauth,
            oauth::wait_google_oauth_result,
            oauth::cancel_google_oauth
        ])
        .run(tauri::generate_context!())
        .expect("error while running focuspulse application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn external_url_blocks_unsafe_schemes_and_shell_chars() {
        assert!(validate_safe_external_url("https://foc-it.github.io/FocusPulse/").is_ok());
        assert!(validate_safe_external_url("mailto:support@example.com").is_ok());
        assert!(validate_safe_external_url("javascript:alert(1)").is_err());
        assert!(validate_safe_external_url("file:///C:/Windows/System32/calc.exe").is_err());
        assert!(validate_safe_external_url("https://example.com & calc.exe").is_err());
        assert!(validate_safe_external_url("https://example.com/\"foo").is_err());
    }

    #[test]
    fn png_filename_and_signature_validation_work() {
        assert_eq!(sanitize_png_filename("../../etc/passwd"), "passwd.png");
        assert_eq!(sanitize_png_filename("..hidden.png"), "_hidden.png");
        assert_eq!(sanitize_png_filename(".hidden.png"), "hidden.png");
        assert_eq!(sanitize_png_filename("my-card"), "my-card.png");
        assert!(is_valid_png_signature(&[0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a, 0x00]));
        assert!(!is_valid_png_signature(b"<svg onload=alert(1)>"));
    }

    #[test]
    fn backup_read_blocks_outside_allowed_roots_and_hidden_paths() {
        let tmp = std::env::temp_dir().join("fp_sec_test_backup");
        let _ = std::fs::remove_dir_all(&tmp);
        let allowed = tmp.join("Downloads");
        let disallowed = tmp.join("Secret");
        let hidden = allowed.join(".ssh");
        std::fs::create_dir_all(&allowed).unwrap();
        std::fs::create_dir_all(&disallowed).unwrap();
        std::fs::create_dir_all(&hidden).unwrap();

        let good_file = allowed.join("backup.json");
        let bad_ext = allowed.join("notes.txt");
        let outside_file = disallowed.join("other.json");
        let hidden_file = hidden.join("keys.json");
        std::fs::write(&good_file, "{}").unwrap();
        std::fs::write(&bad_ext, "{}").unwrap();
        std::fs::write(&outside_file, "{}").unwrap();
        std::fs::write(&hidden_file, "{}").unwrap();

        let roots = vec![std::fs::canonicalize(&allowed).unwrap()];
        assert!(validate_backup_read_path(good_file.to_str().unwrap(), &roots).is_ok());
        assert!(validate_backup_read_path(bad_ext.to_str().unwrap(), &roots).is_err());
        assert!(validate_backup_read_path(outside_file.to_str().unwrap(), &roots).is_err());
        assert!(validate_backup_read_path(hidden_file.to_str().unwrap(), &roots).is_err());

        let _ = std::fs::remove_dir_all(&tmp);
    }
}
