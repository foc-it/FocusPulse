// =========================================================================
// FocusPulse Authenticated Local Storage Shield (CSP & Integrity Handling)
// TRUST BOUNDARY: Origin-scoped sealing (`fp_dev_seal_k1`) provides
// tamper-evident offline cache handling (HMAC integrity check) and
// obfuscation at rest — NOT cryptographic confidentiality against same-origin
// XSS or local disk access. Do not store auth tokens, passwords, or private
// API secrets (e.g. geminiApiKey) in localStorage offline caches.
// =========================================================================
(function (globalScope) {
    'use strict';

    const DEVICE_KEY_NAME = 'fp_dev_seal_k1';
    const SEAL_PREFIX = 'fpsec:v1:';
    const SENSITIVE_KEY_EXACT = new Set([
        'focuspulse_launch_state',
        'focuspulse_custom_user',
        'focuspulse_saved_device_accounts',
        'focuspulse_last_logged_in_account',
        'focuspulse_guest_cache_backup',
        'focuspulse_state'
    ]);

    const K = new Uint32Array([
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ]);

    function sha256Bytes(bytes) {
        const bitLen = bytes.length * 8;
        const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
        const buf = new Uint8Array(paddedLen);
        buf.set(bytes);
        buf[bytes.length] = 0x80;
        const view = new DataView(buf.buffer);
        view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
        view.setUint32(paddedLen - 4, bitLen >>> 0, false);

        let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
        let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
        const w = new Uint32Array(64);
        const rotr = (x, n) => (x >>> n) | (x << (32 - n));

        for (let off = 0; off < paddedLen; off += 64) {
            for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
            for (let i = 16; i < 64; i++) {
                const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
                const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
                w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
            }
            let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
            for (let i = 0; i < 64; i++) {
                const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
                const ch = (e & f) ^ ((~e) & g);
                const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
                const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
                const maj = (a & b) ^ (a & c) ^ (b & c);
                const t2 = (S0 + maj) >>> 0;
                h = g; g = f; f = e; e = (d + t1) >>> 0;
                d = c; c = b; b = a; a = (t1 + t2) >>> 0;
            }
            h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
            h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
        }
        const out = new Uint8Array(32);
        const outView = new DataView(out.buffer);
        [h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => outView.setUint32(idx * 4, val, false));
        return out;
    }

    function utf8ToBytes(str) {
        if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str || ''));
        const esc = unescape(encodeURIComponent(String(str || '')));
        const arr = new Uint8Array(esc.length);
        for (let i = 0; i < esc.length; i++) arr[i] = esc.charCodeAt(i);
        return arr;
    }

    function bytesToUtf8(bytes) {
        if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(bytes);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return decodeURIComponent(escape(bin));
    }

    function toBase64(bytes) {
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(bin);
    }

    function fromBase64(b64) {
        const bin = atob(String(b64 || ''));
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
    }

    function toHex(bytes) {
        let h = '';
        for (let i = 0; i < bytes.length; i++) h += bytes[i].toString(16).padStart(2, '0');
        return h;
    }

    function randomBytes(n) {
        const out = new Uint8Array(n);
        if (globalScope.crypto && typeof globalScope.crypto.getRandomValues === 'function') {
            globalScope.crypto.getRandomValues(out);
            return out;
        }
        throw new Error('CSPRNG (crypto.getRandomValues) is required.');
    }

    function constTimeEqualStr(a, b) {
        const sa = String(a || '');
        const sb = String(b || '');
        const len = Math.max(sa.length, sb.length);
        let diff = sa.length ^ sb.length;
        for (let i = 0; i < len; i++) {
            diff |= (i < sa.length ? sa.charCodeAt(i) : 0) ^ (i < sb.length ? sb.charCodeAt(i) : 0);
        }
        return diff === 0;
    }

    function sanitizeDeep(val, depth) {
        if (depth > 25 || val === null || typeof val !== 'object') return val;
        if (Array.isArray(val)) return val.map(x => sanitizeDeep(x, depth + 1));
        const out = {};
        const keys = Object.keys(val);
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
            out[k] = sanitizeDeep(val[k], depth + 1);
        }
        return out;
    }

    function getOrCreateMasterSecretBytes() {
        let rawHex = '';
        try { rawHex = globalScope.localStorage.getItem(DEVICE_KEY_NAME) || ''; } catch (e) {}
        if (!/^[0-9a-f]{64}$/i.test(rawHex)) {
            rawHex = toHex(randomBytes(32));
            try { globalScope.localStorage.setItem(DEVICE_KEY_NAME, rawHex); } catch (e) {}
        }
        const originTag = (globalScope.location && globalScope.location.origin) ? globalScope.location.origin : 'fp-local';
        return sha256Bytes(utf8ToBytes(rawHex + '|' + originTag + '|fp-seal-v1'));
    }

    function deriveBlockStream(masterBytes, ivBytes, counter) {
        const input = new Uint8Array(masterBytes.length + ivBytes.length + 4);
        input.set(masterBytes, 0);
        input.set(ivBytes, masterBytes.length);
        const dv = new DataView(input.buffer);
        dv.setUint32(masterBytes.length + ivBytes.length, counter >>> 0, false);
        return sha256Bytes(input);
    }

    function xorStream(dataBytes, masterBytes, ivBytes) {
        const out = new Uint8Array(dataBytes.length);
        let counter = 0;
        for (let off = 0; off < dataBytes.length; off += 32) {
            const keystream = deriveBlockStream(masterBytes, ivBytes, counter++);
            const end = Math.min(32, dataBytes.length - off);
            for (let j = 0; j < end; j++) {
                out[off + j] = dataBytes[off + j] ^ keystream[j];
            }
        }
        return out;
    }

    function computeMacHex(masterBytes, keyName, ivB64, cipherB64) {
        const msg = utf8ToBytes(String(keyName || '') + '|' + ivB64 + '|' + cipherB64);
        const combined = new Uint8Array(masterBytes.length + msg.length);
        combined.set(masterBytes, 0);
        combined.set(msg, masterBytes.length);
        return toHex(sha256Bytes(combined));
    }

    function sealString(keyName, plainStr) {
        const master = getOrCreateMasterSecretBytes();
        const iv = randomBytes(16);
        const plainBytes = utf8ToBytes(String(plainStr || ''));
        const cipherBytes = xorStream(plainBytes, master, iv);
        const ivB64 = toBase64(iv);
        const cipherB64 = toBase64(cipherBytes);
        const macHex = computeMacHex(master, keyName, ivB64, cipherB64);
        return SEAL_PREFIX + ivB64 + ':' + macHex + ':' + cipherB64;
    }

    function unsealString(keyName, storedVal) {
        const s = String(storedVal || '');
        if (!s.startsWith(SEAL_PREFIX)) {
            return { ok: true, legacy: true, value: s };
        }
        const rest = s.slice(SEAL_PREFIX.length);
        const firstSep = rest.indexOf(':');
        const secondSep = firstSep >= 0 ? rest.indexOf(':', firstSep + 1) : -1;
        if (firstSep < 0 || secondSep < 0) return { ok: false, legacy: false, value: null };
        const ivB64 = rest.slice(0, firstSep);
        const macHex = rest.slice(firstSep + 1, secondSep);
        const cipherB64 = rest.slice(secondSep + 1);

        const master = getOrCreateMasterSecretBytes();
        const expectedMac = computeMacHex(master, keyName, ivB64, cipherB64);
        if (!constTimeEqualStr(macHex, expectedMac)) {
            return { ok: false, legacy: false, value: null };
        }
        const iv = fromBase64(ivB64);
        const cipher = fromBase64(cipherB64);
        const plain = xorStream(cipher, master, iv);
        return { ok: true, legacy: false, value: bytesToUtf8(plain) };
    }

    function shouldSealKey(keyName) {
        const k = String(keyName || '');
        return SENSITIVE_KEY_EXACT.has(k) ||
            k.startsWith('focuspulse_account_cache_') ||
            k.startsWith('focuspulse_account_uid_') ||
            k.startsWith('focuspulse_cloud_user_') ||
            k.startsWith('focuspulse_zenith_ai_memory_') ||
            k.startsWith('focuspulse_zenith_memory_v1_');
    }

    function sanitizeForOfflineCache(obj) {
        const clean = sanitizeDeep(obj, 0);
        if (clean && typeof clean === 'object' && !Array.isArray(clean)) {
            if ('geminiApiKey' in clean) delete clean.geminiApiKey;
            if ('authToken' in clean) delete clean.authToken;
        }
        return clean;
    }

    function setJson(keyName, obj) {
        const clean = sanitizeForOfflineCache(obj);
        const jsonStr = JSON.stringify(clean);
        const val = shouldSealKey(keyName) ? sealString(keyName, jsonStr) : jsonStr;
        globalScope.localStorage.setItem(keyName, val);
    }

    function getJson(keyName, fallbackVal) {
        try {
            const raw = globalScope.localStorage.getItem(keyName);
            if (!raw) return fallbackVal !== undefined ? fallbackVal : null;
            const res = unsealString(keyName, raw);
            if (!res.ok || !res.value) return fallbackVal !== undefined ? fallbackVal : null;
            const parsed = JSON.parse(res.value);
            const clean = sanitizeDeep(parsed, 0);
            // Auto-upgrade legacy plaintext JSON for sensitive keys
            if (res.legacy && shouldSealKey(keyName)) {
                try { setJson(keyName, clean); } catch (e) {}
            }
            return clean;
        } catch (e) {
            return fallbackVal !== undefined ? fallbackVal : null;
        }
    }

    function stripSensitiveFieldsForBoot(stateObj) {
        if (!stateObj || typeof stateObj !== 'object') return {};
        return {
            theme: stateObj.theme || 'dark',
            solidTheme: stateObj.solidTheme || 'obsidian',
            accentColor: stateObj.accentColor || '#6366f1',
            customBgColor: stateObj.customBgColor || '#090a0f',
            liquidEffect: stateObj.liquidEffect === true,
            performanceMode: Boolean(stateObj.performanceMode),
            uiScale: Number(stateObj.uiScale || 0),
            logoColorMode: stateObj.logoColorMode === 'icon-tint' ? 'icon-tint' : 'badge',
            profileThemePalette: stateObj.profileThemePalette ? sanitizeDeep(stateObj.profileThemePalette, 0) : null,
            hasCompletedOnboarding: Boolean(stateObj.hasCompletedOnboarding)
        };
    }

    globalScope.fpSecureStorage = {
        sealString,
        unsealString,
        setJson,
        getJson,
        shouldSealKey,
        stripSensitiveFieldsForBoot,
        sanitizeDeep: (v) => sanitizeDeep(v, 0)
    };
})(window);
