use serde::{Deserialize, Serialize};
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{mpsc, Arc, Mutex, OnceLock};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};

#[cfg(desktop)]
use tauri::Manager;

#[cfg(desktop)]
fn close_google_auth_window(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("google-auth") {
        let _ = w.close();
    }
}

#[cfg(not(desktop))]
fn close_google_auth_window(_app: &AppHandle) {}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GoogleOAuthStartResult {
    pub state: String,
    pub auth_url: String,
    pub port: u16,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GoogleOAuthCallbackPayload {
    pub ok: bool,
    #[serde(default)]
    pub cancelled: bool,
    pub state: String,
    #[serde(default)]
    pub id_token: String,
    #[serde(default)]
    pub access_token: String,
    #[serde(default)]
    pub error: String,
    #[serde(default)]
    pub platform: String,
}

struct ActiveOAuthSession {
    state: String,
    cancelled_flag: Arc<AtomicBool>,
    receiver: Mutex<Option<mpsc::Receiver<GoogleOAuthCallbackPayload>>>,
    sender: mpsc::Sender<GoogleOAuthCallbackPayload>,
}

static OAUTH_REGISTRY: OnceLock<Mutex<Option<Arc<ActiveOAuthSession>>>> = OnceLock::new();

fn registry() -> &'static Mutex<Option<Arc<ActiveOAuthSession>>> {
    OAUTH_REGISTRY.get_or_init(|| Mutex::new(None))
}

fn generate_csrf_state() -> Result<String, String> {
    let mut bytes = [0u8; 24];
    getrandom::fill(&mut bytes).map_err(|e| format!("CSPRNG failed: {}", e))?;
    Ok(bytes.iter().map(|b| format!("{:02x}", b)).collect())
}

fn extract_public_firebase_config(raw_json: &str) -> Result<String, String> {
    let parsed: serde_json::Value =
        serde_json::from_str(raw_json).map_err(|e| format!("Invalid Firebase config: {}", e))?;
    let obj = parsed
        .as_object()
        .ok_or_else(|| "Firebase config must be a JSON object".to_string())?;
    let mut safe = serde_json::Map::new();
    for key in [
        "apiKey",
        "authDomain",
        "projectId",
        "storageBucket",
        "messagingSenderId",
        "appId",
        "measurementId",
    ] {
        if let Some(val) = obj.get(key).and_then(|v| v.as_str()) {
            safe.insert(key.to_string(), serde_json::Value::String(val.to_string()));
        }
    }
    if !safe.contains_key("apiKey") || !safe.contains_key("authDomain") {
        return Err("Missing required Firebase apiKey or authDomain".to_string());
    }
    serde_json::to_string(&serde_json::Value::Object(safe))
        .map_err(|e| format!("Config serialization failed: {}", e))
}

fn constant_time_eq(a: &str, b: &str) -> bool {
    let ab = a.as_bytes();
    let bb = b.as_bytes();
    if ab.len() != bb.len() {
        return false;
    }
    let mut diff = 0u8;
    for i in 0..ab.len() {
        diff |= ab[i] ^ bb[i];
    }
    diff == 0
}

fn extract_query_param(target: &str, key: &str) -> Option<String> {
    let (_, query) = target.split_once('?')?;
    for pair in query.split('&') {
        if let Some((k, v)) = pair.split_once('=') {
            if k == key {
                return Some(v.to_string());
            }
        }
    }
    None
}

const FP_LOGO_PNG: &[u8] = include_bytes!("../../assets/logo.png");

fn sanitize_theme_color(raw: &str, fallback: &str) -> String {
    let s = raw.trim();
    if s.is_empty() || s.len() > 64 {
        return fallback.to_string();
    }
    let is_safe = s.chars().all(|c| {
        c.is_ascii_alphanumeric() || matches!(c, '#' | '(' | ')' | ',' | '.' | ' ' | '%' | '-')
    });
    if is_safe {
        s.to_string()
    } else {
        fallback.to_string()
    }
}

fn extract_safe_theme_config(raw_opt: Option<&str>) -> String {
    let mut map = serde_json::Map::new();
    let parsed = raw_opt
        .and_then(|s| serde_json::from_str::<serde_json::Value>(s).ok());
    let obj = parsed.as_ref().and_then(|v| v.as_object());
    let get_str = |k: &str, fb: &str| -> String {
        obj.and_then(|o| o.get(k))
            .and_then(|v| v.as_str())
            .map(|s| sanitize_theme_color(s, fb))
            .unwrap_or_else(|| fb.to_string())
    };
    let surface = if get_str("surface", "dark").eq_ignore_ascii_case("light") {
        "light"
    } else {
        "dark"
    };
    let liquid = obj
        .and_then(|o| o.get("liquid"))
        .and_then(|v| v.as_bool())
        .unwrap_or(false);
    map.insert("surface".to_string(), serde_json::Value::String(surface.to_string()));
    map.insert("liquid".to_string(), serde_json::Value::Bool(liquid));
    map.insert("bg0".to_string(), serde_json::Value::String(get_str("bg0", if surface == "light" { "#f8fafc" } else { "#090a0f" })));
    map.insert("bg1".to_string(), serde_json::Value::String(get_str("bg1", if surface == "light" { "#ffffff" } else { "#111422" })));
    map.insert("bg2".to_string(), serde_json::Value::String(get_str("bg2", if surface == "light" { "#f1f5f9" } else { "#181c2e" })));
    map.insert("fg".to_string(), serde_json::Value::String(get_str("fg", if surface == "light" { "#0f172a" } else { "#f8fafc" })));
    map.insert("fg2".to_string(), serde_json::Value::String(get_str("fg2", if surface == "light" { "#475569" } else { "#94a3b8" })));
    map.insert("bdr".to_string(), serde_json::Value::String(get_str("bdr", if surface == "light" { "rgba(15, 23, 42, 0.12)" } else { "rgba(148, 163, 184, 0.20)" })));
    map.insert("accent".to_string(), serde_json::Value::String(get_str("accent", "#6366f1")));
    map.insert("accentFg".to_string(), serde_json::Value::String(get_str("accentFg", "#ffffff")));
    map.insert("secondary".to_string(), serde_json::Value::String(get_str("secondary", "#22d3ee")));
    serde_json::to_string(&serde_json::Value::Object(map)).unwrap_or_else(|_| "{}".to_string())
}

fn escape_json_for_html_script(json: &str) -> String {
    json.replace('&', "\\u0026")
        .replace('<', "\\u003c")
        .replace('>', "\\u003e")
        .replace('\u{2028}', "\\u2028")
        .replace('\u{2029}', "\\u2029")
}

fn is_allowed_loopback_host(host_header: &str) -> bool {
    let trimmed = host_header.trim();
    if trimmed.is_empty() {
        return false;
    }
    let host_only = if trimmed.starts_with('[') {
        trimmed
            .find(']')
            .map(|end| &trimmed[..=end])
            .unwrap_or(trimmed)
    } else {
        trimmed.split(':').next().unwrap_or("")
    };
    host_only.eq_ignore_ascii_case("127.0.0.1")
        || host_only.eq_ignore_ascii_case("localhost")
        || host_only == "[::1]"
}

fn percent_encode_uri_component(input: &str) -> String {
    let mut out = String::with_capacity(input.len() * 3);
    for &b in input.as_bytes() {
        let is_unreserved = b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~');
        if is_unreserved {
            out.push(b as char);
        } else {
            out.push('%');
            out.push_str(&format!("{:02X}", b));
        }
    }
    out
}

fn decode_form_component(input: &str) -> String {
    let mut bytes = Vec::with_capacity(input.len());
    let raw = input.as_bytes();
    let mut i = 0;
    while i < raw.len() {
        if raw[i] == b'+' {
            bytes.push(b' ');
            i += 1;
        } else if raw[i] == b'%' && i + 2 < raw.len() {
            if let Ok(hex_str) = std::str::from_utf8(&raw[i + 1..i + 3]) {
                if let Ok(val) = u8::from_str_radix(hex_str, 16) {
                    bytes.push(val);
                    i += 3;
                    continue;
                }
            }
            bytes.push(raw[i]);
            i += 1;
        } else {
            bytes.push(raw[i]);
            i += 1;
        }
    }
    String::from_utf8_lossy(&bytes).into_owned()
}

fn parse_urlencoded_callback_payload(body: &[u8]) -> Option<GoogleOAuthCallbackPayload> {
    let text = std::str::from_utf8(body).ok()?;
    let mut ok = false;
    let mut cancelled = false;
    let mut state = String::new();
    let mut id_token = String::new();
    let mut access_token = String::new();
    let mut error = String::new();
    let mut platform = String::new();
    for pair in text.split('&') {
        if let Some((k, v)) = pair.split_once('=') {
            let key = decode_form_component(k);
            let val = decode_form_component(v);
            match key.as_str() {
                "ok" => ok = val == "true" || val == "1",
                "cancelled" => cancelled = val == "true" || val == "1",
                "state" => state = val,
                "idToken" => id_token = val,
                "accessToken" => access_token = val,
                "error" => error = val,
                "platform" => platform = val,
                _ => {}
            }
        }
    }
    if state.is_empty() {
        return None;
    }
    Some(GoogleOAuthCallbackPayload {
        ok,
        cancelled,
        state,
        id_token,
        access_token,
        error,
        platform,
    })
}

fn is_allowed_local_origin(origin_header: &str) -> bool {
    let lower = origin_header.trim().to_ascii_lowercase();
    lower.starts_with("http://127.0.0.1:")
        || lower == "http://127.0.0.1"
        || lower.starts_with("http://localhost:")
        || lower == "http://localhost"
        || lower.starts_with("http://[::1]:")
        || lower == "http://[::1]"
        || lower == "https://foc-it.github.io"
        || lower == "https://foc-it.github.io:443"
        || lower == "https://focuspulse-3fbdd.web.app"
        || lower == "https://focuspulse-3fbdd.firebaseapp.com"
}

fn build_oauth_bridge_html(safe_config_json: &str, state: &str, platform: &str, safe_theme_json: &str) -> String {
    let return_link = if platform == "android" {
        "focuspulse://auth/callback"
    } else {
        ""
    };
    let template = r##"<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>FocusPulse — Sign in with Google</title>
<style>
  :root {
    --fp-bg0: #090a0f;
    --fp-bg1: #111422;
    --fp-bg2: #181c2e;
    --fp-fg: #f8fafc;
    --fp-fg2: #94a3b8;
    --fp-bdr: rgba(148, 163, 184, 0.20);
    --fp-accent: #6366f1;
    --fp-accent-fg: #ffffff;
    --fp-secondary: #22d3ee;
    color-scheme: dark;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: "Outfit", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: var(--fp-bg0);
    color: var(--fp-fg);
    padding: 20px;
    transition: background-color .2s ease, color .2s ease;
  }
  .shell {
    width: 100%;
    max-width: 440px;
  }
  .card {
    width: 100%;
    background: var(--fp-bg1);
    border: 1px solid var(--fp-bdr);
    border-radius: 26px;
    padding: 26px 26px 24px;
    box-shadow: 0 22px 54px -16px rgba(0, 0, 0, 0.32);
    text-align: left;
  }
  html[data-liquid="1"] .card {
    background: rgba(255, 255, 255, 0.06);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border-color: rgba(255, 255, 255, 0.18);
  }
  html[data-surface="light"][data-liquid="1"] .card {
    background: rgba(255, 255, 255, 0.34);
    border-color: rgba(255, 255, 255, 0.72);
    box-shadow: 0 18px 42px -14px rgba(0, 0, 0, 0.10);
  }
  .brand-header {
    display: flex;
    align-items: center;
    gap: 14px;
    padding-bottom: 18px;
    margin-bottom: 18px;
    border-bottom: 1px solid var(--fp-bdr);
  }
  .logo-box {
    width: 46px;
    height: 46px;
    border-radius: 14px;
    background: var(--fp-accent);
    color: var(--fp-accent-fg);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    padding: 8px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    box-shadow: 0 8px 20px -6px rgba(0, 0, 0, 0.25);
  }
  .logo-box img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .brand-text h1 {
    margin: 0;
    font-size: 19px;
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.15;
    color: var(--fp-fg);
  }
  .brand-text p {
    margin: 3px 0 0;
    font-size: 12.5px;
    font-weight: 600;
    color: var(--fp-fg2);
  }
  .step-pill {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 11px;
    border-radius: 9999px;
    font-size: 10.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    border: 1px solid var(--fp-bdr);
    background: var(--fp-bg2);
    color: var(--fp-accent);
    margin-bottom: 12px;
  }
  .step-pill.ok {
    color: #10b981;
    border-color: rgba(16, 185, 129, 0.38);
    background: rgba(16, 185, 129, 0.12);
  }
  .step-pill.warn {
    color: #f59e0b;
    border-color: rgba(245, 158, 11, 0.38);
    background: rgba(245, 158, 11, 0.12);
  }
  .lead-title {
    margin: 0 0 6px;
    font-size: 16px;
    font-weight: 800;
    color: var(--fp-fg);
  }
  .lead-desc {
    margin: 0 0 16px;
    font-size: 13px;
    line-height: 1.55;
    color: var(--fp-fg2);
  }
  .guide-box {
    background: var(--fp-bg2);
    border: 1px solid var(--fp-bdr);
    border-radius: 16px;
    padding: 13px 14px;
    margin-bottom: 16px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--fp-fg2);
  }
  .guide-box strong { color: var(--fp-fg); }
  .guide-row {
    display: flex;
    align-items: flex-start;
    gap: 9px;
  }
  .guide-row + .guide-row { margin-top: 8px; }
  .num-dot {
    width: 19px;
    height: 19px;
    border-radius: 9999px;
    background: var(--fp-accent);
    color: var(--fp-accent-fg);
    font-size: 10.5px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .btn-stack {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .btn {
    width: 100%;
    padding: 12px 16px;
    border-radius: 14px;
    font-weight: 700;
    font-size: 13.5px;
    cursor: pointer;
    border: 1px solid var(--fp-bdr);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    transition: opacity .15s, transform .12s, background-color .15s, border-color .15s;
    font-family: inherit;
  }
  .btn:active:not(:disabled) { transform: scale(0.99); }
  .btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .btn-accent {
    background: var(--fp-accent);
    color: var(--fp-accent-fg);
    border-color: transparent;
  }
  .btn-accent:hover:not(:disabled) { opacity: 0.92; }
  .btn-google {
    background: var(--fp-bg2);
    color: var(--fp-fg);
    border-color: var(--fp-bdr);
  }
  .btn-google.ready {
    background: var(--fp-accent);
    color: var(--fp-accent-fg);
    border-color: transparent;
  }
  .btn-cancel {
    background: transparent;
    color: var(--fp-fg2);
    border-color: var(--fp-bdr);
    font-size: 12.5px;
    padding: 10px 14px;
  }
  .btn-cancel:hover:not(:disabled) { opacity: 0.85; }
  .status {
    font-size: 12.5px;
    font-weight: 600;
    margin-top: 14px;
    color: var(--fp-fg2);
    min-height: 18px;
    text-align: center;
  }
  .status.err { color: #f87171; }
  .status.ok { color: #10b981; }
  .spinner {
    width: 30px;
    height: 30px;
    margin: 4px auto 14px;
    border-radius: 50%;
    border: 3px solid var(--fp-bdr);
    border-top-color: var(--fp-accent);
    animation: fpSpin .8s linear infinite;
  }
  @keyframes fpSpin { to { transform: rotate(360deg); } }
</style>
</head>
<body>
  <div class="shell">
    <div class="card">
      <div class="brand-header">
        <div class="logo-box">
          <img src="/logo.png" alt="FocusPulse Logo" onerror="this.style.display='none';">
        </div>
        <div class="brand-text">
          <h1>FocusPulse</h1>
          <p>Sign in with Google</p>
        </div>
      </div>

      <div id="stepPill" class="step-pill">
        <span id="stepPillText">Step 1 • Browser Popup Permission</span>
      </div>

      <h2 id="titleEl" class="lead-title">Allow Browser Popup to Work</h2>
      <p id="desc" class="lead-desc">FocusPulse opens your Google account selector in a secure browser popup window. Please verify browser popups are allowed before continuing.</p>

      <div id="spinnerWrap" style="display:none;">
        <div class="spinner"></div>
      </div>

      <div id="popupGuideBox" class="guide-box">
        <div class="guide-row">
          <span class="num-dot">1</span>
          <div>Look at the right side of your browser address bar for the <strong>Pop-up blocked</strong> icon and select <strong>Always allow pop-ups and redirects</strong>.</div>
        </div>
        <div class="guide-row">
          <span class="num-dot">2</span>
          <div>Click <strong>Verify Popup Permission</strong> below. Google Sign-In stays locked on this page until persistent popup permission is enabled.</div>
        </div>
      </div>

      <div class="btn-stack">
        <button id="allowPopupBtn" class="btn btn-accent" type="button">
          <span id="allowPopupLabel">Verify Popup Permission</span>
        </button>

        <button id="goBtn" class="btn btn-google" type="button" disabled>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          <span id="goLabel">Continue with Google (Locked until popup allowed)</span>
        </button>

        <button id="cancelBtn" class="btn btn-cancel" type="button">Cancel &amp; Return to FocusPulse</button>
      </div>

      <div id="status" class="status"></div>
    </div>
  </div>

<script type="module">
  import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
  import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

  const EXPECTED_STATE = __FP_STATE_JSON__;
  const RETURN_LINK = __FP_RETURN_LINK_JSON__;
  const BRIDGE_PLATFORM = __FP_PLATFORM_JSON__;
  const FIREBASE_CONFIG = __FP_FIREBASE_CONFIG_JSON__;
  const THEME_CONFIG = __FP_THEME_JSON__;

  // Apply active FocusPulse site theme directly onto the local OAuth page
  (function applyBridgeTheme() {
    try {
      const root = document.documentElement;
      const t = THEME_CONFIG || {};
      const surface = t.surface === "light" ? "light" : "dark";
      root.setAttribute("data-surface", surface);
      root.setAttribute("data-liquid", t.liquid ? "1" : "0");
      root.style.colorScheme = surface;
      if (t.bg0) root.style.setProperty("--fp-bg0", t.bg0);
      if (t.bg1) root.style.setProperty("--fp-bg1", t.bg1);
      if (t.bg2) root.style.setProperty("--fp-bg2", t.bg2);
      if (t.fg) root.style.setProperty("--fp-fg", t.fg);
      if (t.fg2) root.style.setProperty("--fp-fg2", t.fg2);
      if (t.bdr) root.style.setProperty("--fp-bdr", t.bdr);
      if (t.accent) root.style.setProperty("--fp-accent", t.accent);
      if (t.accentFg) root.style.setProperty("--fp-accent-fg", t.accentFg);
      if (t.secondary) root.style.setProperty("--fp-secondary", t.secondary);
    } catch (_) {}
  })();

  const urlParams = new URLSearchParams(window.location.search);
  const queryState = urlParams.get("state") || "";
  const allowPopupBtn = document.getElementById("allowPopupBtn");
  const allowPopupLabel = document.getElementById("allowPopupLabel");
  const goBtn = document.getElementById("goBtn");
  const goLabel = document.getElementById("goLabel");
  const cancelBtn = document.getElementById("cancelBtn");
  const statusEl = document.getElementById("status");
  const titleEl = document.getElementById("titleEl");
  const descEl = document.getElementById("desc");
  const stepPill = document.getElementById("stepPill");
  const stepPillText = document.getElementById("stepPillText");
  const popupGuideBox = document.getElementById("popupGuideBox");
  const spinnerWrap = document.getElementById("spinnerWrap");

  let popupPermissionVerified = false;

  function setStatus(text, cls = "") {
    statusEl.className = "status" + (cls ? " " + cls : "");
    statusEl.textContent = text;
  }

  function unlockAuthAfterPopupAllowed() {
    popupPermissionVerified = true;
    if (stepPill) stepPill.className = "step-pill ok";
    if (stepPillText) stepPillText.textContent = "Step 2 • Browser Popup Allowed ✓";
    if (titleEl) titleEl.textContent = "Ready to Sign In";
    if (descEl) descEl.textContent = "Browser popups are allowed! Click Continue with Google below to choose your Google account.";
    if (popupGuideBox) popupGuideBox.style.display = "none";
    if (allowPopupBtn) allowPopupBtn.style.display = "none";
    if (goBtn) {
      goBtn.disabled = false;
      goBtn.classList.add("ready");
    }
    if (goLabel) goLabel.textContent = "Continue with Google";
    setStatus("Popup permission verified. Ready for Google Sign-In.", "ok");
  }

  function showPopupBlockedWarning(fromRetry = false) {
    popupPermissionVerified = false;
    if (stepPill) stepPill.className = "step-pill warn";
    if (stepPillText) stepPillText.textContent = fromRetry ? "Popup Still Blocked — Action Required" : "Step 1 • Browser Popup Permission";
    if (titleEl) titleEl.textContent = fromRetry ? "Browser Popup Is Still Blocked" : "Allow Browser Popup to Work";
    if (descEl) descEl.textContent = "Please click the Pop-up blocked icon in your browser address bar and select 'Always allow pop-ups', then click Verify Popup Permission.";
    if (popupGuideBox) popupGuideBox.style.display = "block";
    if (allowPopupBtn) {
      allowPopupBtn.style.display = "flex";
      allowPopupBtn.disabled = false;
      if (allowPopupLabel) allowPopupLabel.textContent = fromRetry ? "Retry Popup Verification" : "Verify Popup Permission";
    }
    if (goBtn) {
      goBtn.disabled = true;
      goBtn.classList.remove("ready");
    }
    if (goLabel) goLabel.textContent = "Continue with Google (Locked until popup allowed)";
    setStatus(fromRetry ? "Still blocked by browser. Allow popups in the address bar first, then retry." : "Waiting for browser popup permission in your address bar...", fromRetry ? "err" : "");
  }

  let lastFocusProbeAt = 0;
  function verifyPopupWithoutUserGesture(fromRetry = false) {
    // Browsers exempt synchronous window.open() inside click events even when popups are blocked.
    // Never accept or unlock while userActivation.isActive is true; verify strictly gesture-free.
    try {
      if (navigator.userActivation && navigator.userActivation.isActive) {
        return false;
      }
      const probe = window.open("", "fp_popup_probe", "width=220,height=140,left=120,top=120");
      if (!probe || probe.closed || typeof probe.closed === "undefined") {
        showPopupBlockedWarning(fromRetry);
        return false;
      }
      try {
        probe.document.write("<title>Popup Verified</title><p style='font-family:sans-serif;padding:18px;font-weight:bold;'>FocusPulse Popup Verified ✓</p>");
      } catch (_) {}
      setTimeout(() => {
        try { probe.close(); } catch (_) {}
      }, 80);
      unlockAuthAfterPopupAllowed();
      return true;
    } catch (_) {
      showPopupBlockedWarning(fromRetry);
      return false;
    }
  }

  function requestCleanPopupVerification() {
    // Reload the local OAuth bridge cleanly so transient click userActivation resets to false,
    // forcing the browser to enforce real site-level popup permission before Step 2 unlocks.
    const recheckKey = "fp_popup_recheck_" + EXPECTED_STATE;
    try { sessionStorage.setItem(recheckKey, "1"); } catch (_) {}
    if (allowPopupBtn) allowPopupBtn.disabled = true;
    if (allowPopupLabel) allowPopupLabel.textContent = "Checking Permission...";
    setStatus("Verifying browser popup permission...", "");
    setTimeout(() => {
      window.location.reload();
    }, 60);
  }

  async function postCallback(payload) {
    const res = await fetch("/callback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Callback rejected (" + res.status + ")");
  }

  function returnToApp(statusTag, extra = {}) {
    if (RETURN_LINK) {
      const qs = new URLSearchParams({
        status: statusTag,
        state: EXPECTED_STATE,
        ...(extra || {})
      });
      window.location.href = RETURN_LINK + "?" + qs.toString();
      return;
    }
    setTimeout(() => {
      try { window.close(); } catch (e) {}
    }, 300);
  }

  if (queryState !== EXPECTED_STATE) {
    if (allowPopupBtn) allowPopupBtn.style.display = "none";
    if (goBtn) goBtn.style.display = "none";
    if (popupGuideBox) popupGuideBox.style.display = "none";
    setStatus("Invalid OAuth state parameter. Please restart Sign-In inside FocusPulse.", "err");
  } else {
    const app = initializeApp(FIREBASE_CONFIG);
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });

    let busy = false;
    async function finalizePopupOrRedirectResult(result) {
      const cred = GoogleAuthProvider.credentialFromResult(result);
      const idToken = (cred && cred.idToken) ? cred.idToken : "";
      const accessToken = (cred && cred.accessToken) ? cred.accessToken : "";
      if (!idToken && !accessToken) {
        throw new Error("Google did not return an OAuth token.");
      }
      await postCallback({
        ok: true,
        cancelled: false,
        state: EXPECTED_STATE,
        idToken,
        accessToken,
        error: ""
      });
      const email = result?.user?.email || "";
      if (spinnerWrap) spinnerWrap.style.display = "none";
      if (popupGuideBox) popupGuideBox.style.display = "none";
      if (allowPopupBtn) allowPopupBtn.style.display = "none";
      if (stepPill) stepPill.className = "step-pill ok";
      if (stepPillText) stepPillText.textContent = "Signed In ✓";
      if (titleEl) titleEl.textContent = "Authentication Complete";
      descEl.textContent = "Signed in" + (email ? " as " + email : "") + ". Returning to FocusPulse...";
      setStatus("✓ Authentication complete!", "ok");
      goBtn.style.display = "none";
      cancelBtn.textContent = "Close Window";
      cancelBtn.disabled = false;
      cancelBtn.onclick = () => { try { window.close(); } catch (e) {} };
      returnToApp("ok", { id_token: idToken, access_token: accessToken });
    }

    function triggerDirectRedirect() {
      if (busy) return;
      busy = true;
      goBtn.disabled = true;
      goLabel.textContent = "Opening Google...";
      setStatus("Opening Google account selector...");
      signInWithRedirect(auth, provider).catch((err) => {
        busy = false;
        goBtn.disabled = !popupPermissionVerified;
        goLabel.textContent = "Continue with Google";
        setStatus(err?.message || "Could not start Google sign-in.", "err");
      });
    }

    async function triggerPopupAuthOnlyWhenAllowed() {
      if (!popupPermissionVerified) {
        requestCleanPopupVerification();
        return;
      }
      if (busy) return;
      busy = true;
      goBtn.disabled = true;
      goLabel.textContent = "Opening Google...";
      if (spinnerWrap) spinnerWrap.style.display = "block";
      setStatus("Choose your Google account in the popup window...");
      try {
        const popupRes = await signInWithPopup(auth, provider);
        if (popupRes && popupRes.user) {
          await finalizePopupOrRedirectResult(popupRes);
          return;
        }
      } catch (err) {
        if (spinnerWrap) spinnerWrap.style.display = "none";
        const code = err?.code || "";
        if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
          busy = false;
          showPopupBlockedWarning();
          return;
        }
        busy = false;
        goBtn.disabled = false;
        goLabel.textContent = "Continue with Google";
        setStatus(
          (code === "auth/popup-closed-by-user" || code === "auth/user-cancelled")
            ? "Sign-in popup closed. Click Continue with Google to try again."
            : (err?.message || "Could not complete Google sign-in."),
          "err"
        );
        return;
      }
      if (spinnerWrap) spinnerWrap.style.display = "none";
      busy = false;
      goBtn.disabled = false;
      goLabel.textContent = "Continue with Google";
    }

    if (allowPopupBtn) {
      allowPopupBtn.addEventListener("click", () => {
        requestCleanPopupVerification();
      });
    }
    window.addEventListener("focus", () => {
      if (BRIDGE_PLATFORM === "android" || popupPermissionVerified) return;
      const now = Date.now();
      if (now - lastFocusProbeAt < 1800) return;
      lastFocusProbeAt = now;
      setTimeout(() => {
        if (!popupPermissionVerified && (!navigator.userActivation || !navigator.userActivation.isActive)) {
          verifyPopupWithoutUserGesture(false);
        }
      }, 180);
    });
    goBtn.addEventListener("click", triggerPopupAuthOnlyWhenAllowed);
    cancelBtn.addEventListener("click", async () => {
      goBtn.disabled = true;
      if (allowPopupBtn) allowPopupBtn.disabled = true;
      cancelBtn.disabled = true;
      try {
        await postCallback({
          ok: false,
          cancelled: true,
          state: EXPECTED_STATE,
          idToken: "",
          accessToken: "",
          error: "Cancelled by user"
        });
      } catch (e) {}
      if (titleEl) titleEl.textContent = "Sign-In Cancelled";
      descEl.textContent = "Returning to FocusPulse...";
      setStatus("Cancelled.", "");
      returnToApp("cancelled");
    });

    (async () => {
      const redirKey = "fp_oauth_redir_" + EXPECTED_STATE;
      try {
        if (typeof auth.authStateReady === "function") {
          await auth.authStateReady();
        }
        const redir = await getRedirectResult(auth);
        if (redir && redir.user) {
          try { sessionStorage.removeItem(redirKey); } catch (_) {}
          await finalizePopupOrRedirectResult(redir);
          return;
        }
      } catch (e) {
        try { sessionStorage.removeItem(redirKey); } catch (_) {}
      }

      if (BRIDGE_PLATFORM === "android") {
        // Mobile Chrome Custom Tab flow uses system redirect cleanly
        let alreadyTried = false;
        try { alreadyTried = sessionStorage.getItem(redirKey) === "1"; } catch (_) {}
        if (!alreadyTried) {
          try { sessionStorage.setItem(redirKey, "1"); } catch (_) {}
          if (popupGuideBox) popupGuideBox.style.display = "none";
          if (allowPopupBtn) allowPopupBtn.style.display = "none";
          if (titleEl) titleEl.textContent = "Connecting to Google";
          if (spinnerWrap) spinnerWrap.style.display = "block";
          triggerDirectRedirect();
          return;
        }
        unlockAuthAfterPopupAllowed();
        return;
      }

      // Desktop Browser: Test real persistent popup permission WITHOUT user gesture on load.
      // Never auto-advance from a click gesture; stay on Step 1 until browser allows popups.
      const recheckKey = "fp_popup_recheck_" + EXPECTED_STATE;
      let isRetry = false;
      try {
        isRetry = sessionStorage.getItem(recheckKey) === "1";
        sessionStorage.removeItem(recheckKey);
      } catch (_) {}
      setTimeout(() => {
        verifyPopupWithoutUserGesture(isRetry);
      }, 60);
    })();
  }
</script>
</body>
</html>"##;

    let state_json = escape_json_for_html_script(&serde_json::to_string(state).unwrap_or_else(|_| "\"\"".to_string()));
    let return_link_json = escape_json_for_html_script(&serde_json::to_string(return_link).unwrap_or_else(|_| "\"\"".to_string()));
    let platform_json = escape_json_for_html_script(&serde_json::to_string(platform).unwrap_or_else(|_| "\"desktop\"".to_string()));
    let safe_config_escaped = escape_json_for_html_script(safe_config_json);
    let safe_theme_escaped = escape_json_for_html_script(safe_theme_json);
    template
        .replace("__FP_STATE_JSON__", &state_json)
        .replace("__FP_RETURN_LINK_JSON__", &return_link_json)
        .replace("__FP_PLATFORM_JSON__", &platform_json)
        .replace("__FP_FIREBASE_CONFIG_JSON__", &safe_config_escaped)
        .replace("__FP_THEME_JSON__", &safe_theme_escaped)
}

fn write_http_response(
    stream: &mut TcpStream,
    status_line: &str,
    content_type: &str,
    body: &[u8],
) {
    write_http_response_cors(stream, status_line, content_type, body, None);
}

fn write_http_response_cors(
    stream: &mut TcpStream,
    status_line: &str,
    content_type: &str,
    body: &[u8],
    allowed_origin: Option<&str>,
) {
    let cors_hdrs = if let Some(orig) = allowed_origin {
        format!(
            "Access-Control-Allow-Origin: {orig}\r\nAccess-Control-Allow-Methods: POST, GET, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\nAccess-Control-Allow-Private-Network: true\r\nVary: Origin\r\n"
        )
    } else {
        String::new()
    };
    let header = format!(
        "HTTP/1.1 {status_line}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\n{cors_hdrs}Cache-Control: no-store\r\nConnection: close\r\n\r\n",
        body.len()
    );
    let _ = stream.write_all(header.as_bytes());
    let _ = stream.write_all(body);
    let _ = stream.flush();
}

fn handle_client_connection(
    mut stream: TcpStream,
    app: &AppHandle,
    session: &Arc<ActiveOAuthSession>,
    bridge_html: &str,
) {
    let deadline = std::time::Instant::now() + Duration::from_secs(6);
    let _ = stream.set_read_timeout(Some(Duration::from_secs(4)));
    let mut buf = Vec::with_capacity(4096);
    let mut temp = [0u8; 2048];
    let mut header_end = None;

    while buf.len() < 65536 {
        if std::time::Instant::now() >= deadline {
            write_http_response(&mut stream, "408 Request Timeout", "text/plain", b"Request Timeout");
            return;
        }
        match stream.read(&mut temp) {
            Ok(0) => break,
            Ok(n) => {
                buf.extend_from_slice(&temp[..n]);
                if let Some(pos) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
                    header_end = Some(pos + 4);
                    break;
                }
            }
            Err(_) => return,
        }
    }

    let Some(hdr_end) = header_end else {
        write_http_response(&mut stream, "400 Bad Request", "text/plain", b"Bad Request");
        return;
    };

    let header_str = String::from_utf8_lossy(&buf[..hdr_end]);
    let mut lines = header_str.lines();
    let request_line = lines.next().unwrap_or("");
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let path_full = parts.next().unwrap_or("/");
    let path_only = path_full.split('?').next().unwrap_or("/");

    let mut content_length: usize = 0;
    let mut content_type_header: Option<String> = None;
    let mut host_header: Option<String> = None;
    let mut origin_header: Option<String> = None;
    for line in lines {
        if let Some((k, v)) = line.split_once(':') {
            let key = k.trim();
            let val = v.trim();
            if key.eq_ignore_ascii_case("content-length") {
                content_length = val.parse::<usize>().unwrap_or(0);
            } else if key.eq_ignore_ascii_case("content-type") {
                content_type_header = Some(val.to_string());
            } else if key.eq_ignore_ascii_case("host") {
                host_header = Some(val.to_string());
            } else if key.eq_ignore_ascii_case("origin") {
                origin_header = Some(val.to_string());
            }
        }
    }

    let cors_origin = origin_header
        .as_deref()
        .filter(|o| is_allowed_local_origin(o));

    if let Some(ref host) = host_header {
        if !is_allowed_loopback_host(host) {
            write_http_response(&mut stream, "403 Forbidden", "text/plain", b"Forbidden Host");
            return;
        }
    }

    if method == "OPTIONS" && path_only == "/callback" {
        if origin_header.is_some() && cors_origin.is_none() {
            write_http_response(&mut stream, "403 Forbidden", "application/json", b"{\"error\":\"Forbidden origin\"}");
            return;
        }
        write_http_response_cors(&mut stream, "204 No Content", "text/plain", b"", cors_origin);
        return;
    }

    if method == "GET" && path_only == "/favicon.ico" {
        write_http_response(&mut stream, "204 No Content", "text/plain", b"");
        return;
    }

    if method == "GET" && path_only == "/logo.png" {
        write_http_response(&mut stream, "200 OK", "image/png", FP_LOGO_PNG);
        return;
    }

    if method == "GET" && path_only == "/oauth" {
        let incoming_state = extract_query_param(path_full, "state").unwrap_or_default();
        if !constant_time_eq(&incoming_state, &session.state) {
            write_http_response(
                &mut stream,
                "400 Bad Request",
                "text/html; charset=utf-8",
                b"<h3>Invalid OAuth state parameter. Please restart Sign-In from FocusPulse.</h3>",
            );
            return;
        }
        write_http_response(
            &mut stream,
            "200 OK",
            "text/html; charset=utf-8",
            bridge_html.as_bytes(),
        );
        return;
    }

    if method == "POST" && path_only == "/callback" {
        if let Some(ref origin) = origin_header {
            if !is_allowed_local_origin(origin) {
                write_http_response(
                    &mut stream,
                    "403 Forbidden",
                    "application/json",
                    b"{\"error\":\"Forbidden origin\"}",
                );
                return;
            }
        }
        if content_length > 65536 {
            write_http_response_cors(
                &mut stream,
                "413 Payload Too Large",
                "application/json",
                b"{\"error\":\"Payload too large\"}",
                cors_origin,
            );
            return;
        }

        let mut body = buf[hdr_end..].to_vec();
        while body.len() < content_length {
            if std::time::Instant::now() >= deadline {
                write_http_response_cors(&mut stream, "408 Request Timeout", "application/json", b"{\"error\":\"Request Timeout\"}", cors_origin);
                return;
            }
            match stream.read(&mut temp) {
                Ok(0) => break,
                Ok(n) => body.extend_from_slice(&temp[..n]),
                Err(_) => break,
            }
        }
        body.truncate(content_length);

        let is_form = content_type_header
            .as_deref()
            .map(|ct| ct.to_ascii_lowercase().contains("application/x-www-form-urlencoded"))
            .unwrap_or(false);

        let parsed_payload = if is_form {
            parse_urlencoded_callback_payload(&body)
        } else {
            serde_json::from_slice::<GoogleOAuthCallbackPayload>(&body).ok()
        };

        let Some(payload) = parsed_payload else {
            write_http_response_cors(
                &mut stream,
                "400 Bad Request",
                "application/json",
                b"{\"error\":\"Invalid callback payload\"}",
                cors_origin,
            );
            return;
        };

        if !constant_time_eq(&payload.state, &session.state) {
            write_http_response_cors(
                &mut stream,
                "403 Forbidden",
                "application/json",
                b"{\"error\":\"Invalid OAuth state\"}",
                cors_origin,
            );
            return;
        }

        if session.cancelled_flag.swap(true, Ordering::SeqCst) {
            write_http_response_cors(
                &mut stream,
                "409 Conflict",
                "application/json",
                b"{\"error\":\"OAuth session already completed\"}",
                cors_origin,
            );
            return;
        }

        if is_form {
            let is_android = payload.platform.eq_ignore_ascii_case("android");
            let status_title = if payload.cancelled { "Sign-In Cancelled" } else { "Authentication Complete" };
            let status_desc = if payload.cancelled {
                "You can close this browser tab and return to FocusPulse."
            } else if is_android {
                "Signed in! Returning you to FocusPulse..."
            } else {
                "Signed in! Returning you to FocusPulse Desktop..."
            };
            let return_href = if is_android {
                format!(
                    "intent://auth/callback?status={}&state={}#Intent;scheme=focuspulse;package=com.focuspulse.app;end",
                    if payload.cancelled { "cancelled" } else { "ok" },
                    percent_encode_uri_component(&payload.state)
                )
            } else {
                String::new()
            };
            let redirect_script = if is_android {
                format!(
                    "<script>setTimeout(function(){{window.location.href=\"{}\";}},60);</script>",
                    return_href
                )
            } else {
                "<script>setTimeout(function(){try{window.close();}catch(e){}},350);</script>".to_string()
            };
            let return_btn = if is_android {
                format!(
                    "<a href=\"{}\" style=\"display:inline-block;margin-top:14px;padding:10px 18px;border-radius:12px;background:#6366f1;color:#fff;font-weight:700;font-size:13px;text-decoration:none;\">Open FocusPulse</a>",
                    return_href
                )
            } else {
                String::new()
            };
            let done_html = format!(
                "<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>FocusPulse — {status_title}</title><style>body{{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif;background:#090a0f;color:#f8fafc;padding:24px}}.card{{max-width:420px;background:#111422;border:1px solid rgba(148,163,184,.2);border-radius:22px;padding:26px;text-align:center}}h1{{margin:0 0 8px;font-size:19px}}p{{margin:0;font-size:13px;color:#94a3b8;line-height:1.5}}</style></head><body><div class=\"card\"><h1>{status_title}</h1><p>{status_desc}</p>{return_btn}</div>{redirect_script}</body></html>"
            );
            write_http_response_cors(
                &mut stream,
                "200 OK",
                "text/html; charset=utf-8",
                done_html.as_bytes(),
                cors_origin,
            );
        } else {
            write_http_response_cors(
                &mut stream,
                "200 OK",
                "application/json",
                b"{\"received\":true}",
                cors_origin,
            );
        }

        let _ = session.sender.send(payload.clone());
        let _ = app.emit("fp-google-auth-callback", &payload);
        close_google_auth_window(app);

        #[cfg(desktop)]
        {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                let _ = win.unminimize();
                let _ = win.set_always_on_top(true);
                let _ = win.set_focus();
                let _ = win.set_always_on_top(false);
            }
        }
        return;
    }

    write_http_response(&mut stream, "404 Not Found", "text/plain", b"Not Found");
}

#[tauri::command]
pub async fn start_google_oauth(
    app: AppHandle,
    firebase_config_json: String,
    open_in_browser: bool,
    platform: String,
    open_in_app_window: Option<bool>,
    theme_json: Option<String>,
) -> Result<GoogleOAuthStartResult, String> {
    let safe_config_json = extract_public_firebase_config(&firebase_config_json)?;
    let state = generate_csrf_state()?;
    let listener_v4 =
        TcpListener::bind("127.0.0.1:0").map_err(|e| format!("Failed to start local auth listener: {}", e))?;
    let port = listener_v4
        .local_addr()
        .map_err(|e| format!("Failed to read local auth port: {}", e))?
        .port();
    let _ = listener_v4.set_nonblocking(true);

    let listener_v6 = TcpListener::bind(format!("[::1]:{port}")).ok();
    if let Some(ref l6) = listener_v6 {
        let _ = l6.set_nonblocking(true);
    }

    let (tx, rx) = mpsc::channel::<GoogleOAuthCallbackPayload>();
    let cancelled_flag = Arc::new(AtomicBool::new(false));
    let session = Arc::new(ActiveOAuthSession {
        state: state.clone(),
        cancelled_flag: cancelled_flag.clone(),
        receiver: Mutex::new(Some(rx)),
        sender: tx,
    });

    {
        let mut guard = registry()
            .lock()
            .map_err(|_| "Failed to acquire auth session lock".to_string())?;
        if let Some(prev) = guard.take() {
            prev.cancelled_flag.store(true, Ordering::SeqCst);
            let _ = prev.sender.send(GoogleOAuthCallbackPayload {
                ok: false,
                cancelled: true,
                state: prev.state.clone(),
                id_token: String::new(),
                access_token: String::new(),
                error: "Replaced by new sign-in request".to_string(),
                ..Default::default()
            });
        }
        *guard = Some(session.clone());
    }

    let safe_theme_json = extract_safe_theme_config(theme_json.as_deref());
    let bridge_html = build_oauth_bridge_html(&safe_config_json, &state, &platform, &safe_theme_json);
    let spawn_accept_thread = |listener: TcpListener, app_clone: AppHandle, sess: Arc<ActiveOAuthSession>, html: String| {
        std::thread::spawn(move || {
            let deadline = Instant::now() + Duration::from_secs(300);
            while !sess.cancelled_flag.load(Ordering::SeqCst) && Instant::now() < deadline {
                match listener.accept() {
                    Ok((stream, _addr)) => {
                        let app_ref = app_clone.clone();
                        let sess_ref = sess.clone();
                        let html_ref = html.clone();
                        std::thread::spawn(move || {
                            handle_client_connection(stream, &app_ref, &sess_ref, &html_ref);
                        });
                    }
                    Err(ref e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                        std::thread::sleep(Duration::from_millis(80));
                    }
                    Err(_) => break,
                }
            }
            if !sess.cancelled_flag.swap(true, Ordering::SeqCst) {
                let _ = sess.sender.send(GoogleOAuthCallbackPayload {
                    ok: false,
                    cancelled: true,
                    state: sess.state.clone(),
                    id_token: String::new(),
                    access_token: String::new(),
                    error: "Sign-in timed out".to_string(),
                    ..Default::default()
                });
            }
        });
    };

    spawn_accept_thread(listener_v4, app.clone(), session.clone(), bridge_html.clone());
    if let Some(l6) = listener_v6 {
        spawn_accept_thread(l6, app.clone(), session.clone(), bridge_html);
    }

    let encoded_theme = percent_encode_uri_component(&safe_theme_json);
    let auth_url = format!(
        "https://foc-it.github.io/FocusPulse/Authentication/?state={}&port={}&platform={}&t={}",
        state, port, platform, encoded_theme
    );

    if open_in_browser {
        super::open_url_in_default_browser(&app, &auth_url)?;
    } else if open_in_app_window.unwrap_or(false) {
        #[cfg(desktop)]
        {
            close_google_auth_window(&app);
            if let Ok(parsed_url) = auth_url.parse::<tauri::Url>() {
                let state_for_close = state.clone();
                let app_for_close = app.clone();
                if let Ok(auth_win) = tauri::WebviewWindowBuilder::new(
                    &app,
                    "google-auth",
                    tauri::WebviewUrl::External(parsed_url),
                )
                .title("Sign in with Google — FocusPulse")
                .inner_size(480.0, 660.0)
                .center()
                .resizable(true)
                .build()
                {
                    let _ = auth_win.set_focus();
                    auth_win.on_window_event(move |event| {
                        if let tauri::WindowEvent::CloseRequested { .. } = event {
                            let _ = cancel_google_oauth(
                                app_for_close.clone(),
                                Some(state_for_close.clone()),
                            );
                        }
                    });
                } else {
                    super::open_url_in_default_browser(&app, &auth_url)?;
                }
            } else {
                super::open_url_in_default_browser(&app, &auth_url)?;
            }
        }
    }

    Ok(GoogleOAuthStartResult {
        state,
        auth_url,
        port,
    })
}

#[tauri::command]
pub async fn wait_google_oauth_result(state: String) -> Result<GoogleOAuthCallbackPayload, String> {
    let sess = {
        let guard = registry()
            .lock()
            .map_err(|_| "Failed to acquire auth session lock".to_string())?;
        guard
            .as_ref()
            .cloned()
            .ok_or_else(|| "No active OAuth session".to_string())?
    };
    if sess.state != state {
        return Err("OAuth state mismatch".to_string());
    }
    let rx = sess
        .receiver
        .lock()
        .map_err(|_| "Receiver lock failed".to_string())?
        .take()
        .ok_or_else(|| "OAuth listener already awaited".to_string())?;

    let result = tauri::async_runtime::spawn_blocking(move || {
        rx.recv_timeout(Duration::from_secs(310)).unwrap_or(GoogleOAuthCallbackPayload {
            ok: false,
            cancelled: true,
            state,
            id_token: String::new(),
            access_token: String::new(),
            error: "Google Sign-In timed out. Please try again.".to_string(),
            ..Default::default()
        })
    })
    .await
    .map_err(|e| format!("Auth wait task error: {}", e))?;

    Ok(result)
}

#[tauri::command]
pub fn cancel_google_oauth(app: AppHandle, state: Option<String>) -> Result<(), String> {
    let mut guard = registry()
        .lock()
        .map_err(|_| "Failed to acquire auth session lock".to_string())?;
    if let Some(sess) = guard.as_ref() {
        let should_cancel = state
            .as_ref()
            .map(|s| constant_time_eq(s, &sess.state))
            .unwrap_or(true);
        if should_cancel {
            sess.cancelled_flag.store(true, Ordering::SeqCst);
            let _ = sess.sender.send(GoogleOAuthCallbackPayload {
                ok: false,
                cancelled: true,
                state: sess.state.clone(),
                id_token: String::new(),
                access_token: String::new(),
                error: "Google Sign-In was cancelled.".to_string(),
                ..Default::default()
            });
            *guard = None;
            close_google_auth_window(&app);
        }
    } else {
        close_google_auth_window(&app);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn csrf_state_and_public_config_filter_work() {
        let state = generate_csrf_state().expect("csprng state");
        assert_eq!(state.len(), 48);
        assert!(constant_time_eq(&state, &state));
        assert!(!constant_time_eq(&state, "wrong"));

        let raw = r#"{"apiKey":"abc","authDomain":"focuspulse-3fbdd.firebaseapp.com","projectId":"focuspulse-3fbdd","serviceAccount":"SECRET_SHOULD_STRIP"}"#;
        let sanitized = extract_public_firebase_config(raw).expect("sanitize config");
        assert!(sanitized.contains("focuspulse-3fbdd"));
        assert!(!sanitized.contains("SECRET_SHOULD_STRIP"));
    }

    #[test]
    fn extract_query_param_parses_state() {
        assert_eq!(
            extract_query_param("/oauth?state=abc123&platform=desktop", "state").as_deref(),
            Some("abc123")
        );
        assert_eq!(
            extract_query_param("/oauth?platform=desktop", "state"),
            None
        );
    }

    #[test]
    fn script_json_escape_and_origin_host_checks_work() {
        let escaped = escape_json_for_html_script(r#"{"x":"</script><img onerror=1>&"}"#);
        assert!(!escaped.contains("</script>"));
        assert!(escaped.contains("\\u003c/script\\u003e"));
        assert!(escaped.contains("\\u0026"));

        assert!(is_allowed_loopback_host("127.0.0.1:43210"));
        assert!(is_allowed_loopback_host("localhost:8080"));
        assert!(is_allowed_loopback_host("[::1]:8080"));
        assert!(!is_allowed_loopback_host("evil.com:43210"));
        assert!(!is_allowed_loopback_host("127.0.0.1.evil.com"));

        assert!(is_allowed_local_origin("http://127.0.0.1:51234"));
        assert!(is_allowed_local_origin("http://localhost:3000"));
        assert!(is_allowed_local_origin("https://foc-it.github.io"));
        assert!(!is_allowed_local_origin("https://foc-it.github.io.evil.com"));
        assert!(!is_allowed_local_origin("https://evil.com"));
        assert!(!is_allowed_local_origin("http://127.0.0.1.evil.com"));
    }
}
