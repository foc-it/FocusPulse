(function () {
    try {
        var fontsLink = document.getElementById('fp-google-fonts-css');
        if (fontsLink) {
            if (fontsLink.sheet) {
                fontsLink.media = 'all';
            } else {
                fontsLink.addEventListener('load', function () {
                    fontsLink.media = 'all';
                }, { once: true });
            }
        }
    } catch (e) {}

    try {
        var root = document.documentElement;
        var ua = navigator.userAgent || '';
        var isApkBoot = Boolean(
            (window.Capacitor && (!window.Capacitor.getPlatform || window.Capacitor.getPlatform() === 'android')) ||
            ((window.__TAURI__ || window.__TAURI_INTERNALS__) && /Android/i.test(ua)) ||
            /Android.*(wv|Version\/\d+\.\d+)/i.test(ua)
        );
        var isMobileBoot = isApkBoot || /Android|wv|Adr|Mobile|iPhone|iPad|iPod/i.test(ua) || (window.innerWidth < 768);
        var isWinDesktopBoot = !isApkBoot && Boolean(
            ((window.__TAURI__ || window.__TAURI_INTERNALS__) && !/Android|iPhone|iPad/i.test(ua)) ||
            /Electron/i.test(ua) || window.focusPulseDesktop
        );
        root.classList.toggle('android-apk', isApkBoot);
        root.classList.toggle('mobile-ui', isMobileBoot);
        root.classList.toggle('desk-ui', isWinDesktopBoot);
        root.classList.toggle('web-ui', !isWinDesktopBoot && !isApkBoot);

        var isExplicitLogoutBoot = localStorage.getItem('focuspulse_explicitly_logged_out') === 'true';
        if (isExplicitLogoutBoot) {
            root.classList.add('fp-onboarding-active');
        }

        var raw = localStorage.getItem('focuspulse_theme_boot');
        if (!raw && typeof window.fpSecureStorage === 'undefined') {
            raw = localStorage.getItem('focuspulse_launch_state');
        }
        if (!raw) {
            root.classList.add('fp-onboarding-active');
            return;
        }
        var st = JSON.parse(raw);
        if (!st || typeof st !== 'object') return;
        var sTheme = st.solidTheme || 'obsidian';
        var accent = st.accentColor || '#6366f1';
        var customBg = st.customBgColor || '#090a0f';

        var hexToRgbLocal = function (hex) {
            var c = String(hex || '').replace('#', '').trim();
            if (c.length === 3) c = c.split('').map(function (x) { return x + x; }).join('');
            if (c.length !== 6) return '95, 91, 246';
            var r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
            return (isNaN(r) || isNaN(g) || isNaN(b)) ? '95, 91, 246' : (r + ', ' + g + ', ' + b);
        };
        var isLightLocal = function (hex) {
            var c = String(hex || '').replace('#', '').trim();
            if (c.length === 3) c = c.split('').map(function (x) { return x + x; }).join('');
            if (c.length !== 6) return false;
            var r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
            return ((0.299 * r + 0.587 * g + 0.114 * b) / 255) > 0.65;
        };
        var lightenLocal = function (hex, pct) {
            var c = String(hex || '').replace('#', '').trim();
            if (c.length !== 6) return '#141212';
            var num = parseInt(c, 16);
            if (isNaN(num)) return '#141212';
            var amt = Math.round(2.55 * pct);
            var r = Math.max(0, Math.min(255, (num >> 16) + amt));
            var g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amt));
            var b = Math.max(0, Math.min(255, (num & 255) + amt));
            return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        };

        var isLightSurface = (st.theme === 'light') || (sTheme === 'purewhite') || (sTheme === 'custom' && isLightLocal(customBg));
        root.setAttribute('data-theme', sTheme);
        root.setAttribute('data-surface', isLightSurface ? 'light' : 'dark');
        var themeFallbacks = { obsidian: '#6366f1', midnight: '#5b6cf9', forest: '#10b981', cyberpunk: '#d946ef', sunset: '#f43f5e', aurora: '#06b6d4', amethyst: '#8b5cf6', amber: '#f59e0b', rose: '#f43f5e', pureblack: '#818cf8', purewhite: '#4f46e5' };
        var themeSecondaryMap = { obsidian: '#22d3ee', midnight: '#38bdf8', forest: '#2dd4bf', cyberpunk: '#38bdf8', sunset: '#fb923c', aurora: '#34d399', amethyst: '#f472b6', amber: '#fb7185', rose: '#c084fc', pureblack: '#22d3ee', purewhite: '#f26b5b' };
        var extraThemeBases = {
            aurora: { dark: '#051014', card: '#0b1e26', light: '#f2fcfc' },
            amethyst: { dark: '#0b0716', card: '#150f29', light: '#f8f5ff' },
            amber: { dark: '#110b06', card: '#1e150b', light: '#fffaf0' },
            rose: { dark: '#12070d', card: '#1f0e18', light: '#fff4f7' }
        };
        if (sTheme === 'profile' && st.profileThemePalette) {
            extraThemeBases.profile = {
                dark: st.profileThemePalette.bg || '#0c1020',
                card: st.profileThemePalette.cardBg || '#151c33',
                light: st.profileThemePalette.lightBg || '#f4f6fc'
            };
            if (st.profileThemePalette.accent) themeFallbacks.profile = st.profileThemePalette.accent;
            if (st.profileThemePalette.secondary) themeSecondaryMap.profile = st.profileThemePalette.secondary;
        }
        if (isLightSurface) {
            root.classList.remove('dark');
            if (isLightLocal(accent)) {
                accent = themeFallbacks[sTheme] && !isLightLocal(themeFallbacks[sTheme]) ? themeFallbacks[sTheme] : '#334155';
            }
        } else {
            root.classList.add('dark');
        }

        if (sTheme === 'custom' || extraThemeBases[sTheme]) {
            var bgBase = sTheme === 'custom'
                ? (isLightSurface && !isLightLocal(customBg) ? lightenLocal(customBg, 84) : customBg)
                : (isLightSurface ? extraThemeBases[sTheme].light : extraThemeBases[sTheme].dark);
            var lightSurf = isLightLocal(bgBase);
            var bgCard = !lightSurf && extraThemeBases[sTheme] ? extraThemeBases[sTheme].card : (lightSurf ? '#ffffff' : lightenLocal(bgBase, 5));
            root.style.setProperty('--v-bg0', bgBase);
            root.style.setProperty('--v-bg0-rgb', hexToRgbLocal(bgBase));
            root.style.setProperty('--v-bg1', lightSurf ? '#ffffff' : lightenLocal(bgBase, 2));
            root.style.setProperty('--v-bg2', bgCard);
            root.style.setProperty('--v-bg2-rgb', hexToRgbLocal(bgCard));
            root.style.setProperty('--v-bg3', lightSurf ? '#f1f2f6' : lightenLocal(bgBase, 8));
            root.style.setProperty('--v-bg4', lightSurf ? '#e6e8ee' : lightenLocal(bgBase, 12));
            root.style.setProperty('--v-bg5', lightSurf ? '#d6d9e2' : lightenLocal(bgBase, 16));
            root.style.setProperty('--v-bdr', lightSurf ? '#e6e6ea' : 'rgba(148, 163, 184, 0.12)');
            root.style.setProperty('--v-bdr2', lightSurf ? '#d8dae0' : 'rgba(148, 163, 184, 0.20)');
            root.style.setProperty('--v-bdr3', lightSurf ? '#b8bcc6' : 'rgba(148, 163, 184, 0.30)');
            root.style.setProperty('--v-fg', lightSurf ? '#0c0c0e' : '#f4f5f9');
            root.style.setProperty('--v-fg2', lightSurf ? '#5c5e6b' : '#a5aec6');
            root.style.setProperty('--v-fg3', lightSurf ? '#7a7d8c' : '#717b99');
        }

        var secHex = themeSecondaryMap[sTheme] || '#38bdf8';
        root.style.setProperty('--v-accent', accent);
        root.style.setProperty('--v-accent-rgb', hexToRgbLocal(accent));
        root.style.setProperty('--v-accent-fg', isLightLocal(accent) ? '#0c0c0e' : '#ffffff');
        root.style.setProperty('--v-secondary', secHex);
        root.style.setProperty('--v-secondary-rgb', hexToRgbLocal(secHex));

        if (st.liquidEffect === true) {
            root.classList.remove('liquid-off');
            root.classList.add('liquid-on');
        }
        if (st.performanceMode) {
            root.classList.add('v-perf-mode');
            root.setAttribute('data-perf-mode', 'on');
        }
        if (st.uiScale) {
            var sc = Math.max(-5, Math.min(5, Number(st.uiScale) || 0));
            root.style.fontSize = (100 + sc * 5) + '%';
            root.style.setProperty('--fp-ui-scale', String((1 + sc * 0.05).toFixed(2)));
            root.setAttribute('data-ui-scale', String(sc));
        }
        root.setAttribute('data-icon-mode', st.logoColorMode === 'icon-tint' ? 'icon-tint' : 'badge');
        if (localStorage.getItem('focuspulse_explicitly_logged_out') === 'true' || st.hasCompletedOnboarding === false) {
            root.classList.add('fp-onboarding-active');
        }
    } catch (e) {}
})();
