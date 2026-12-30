import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

// Public Firebase Web SDK configuration (same public project identifiers as focuspulse)
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBuj-VMtRbGBF8GHgSLPmbG44I5UiaMoYY",
  authDomain: "focuspulse-3fbdd.firebaseapp.com",
  projectId: "focuspulse-3fbdd",
  storageBucket: "focuspulse-3fbdd.firebasestorage.app",
  messagingSenderId: "515313105970",
  appId: "1:515313105970:web:e07ecf985ca985eb99902b"
};

const SAFE_CSS_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\))$/;

const urlParams = new URLSearchParams(window.location.search);
const rawStateParam = urlParams.get("state") || sessionStorage.getItem("fp_gh_oauth_state") || "";
const isValidState = /^[a-zA-Z0-9_-]{16,128}$/.test(rawStateParam);
const EXPECTED_STATE = isValidState ? rawStateParam : "";
if (EXPECTED_STATE) {
  try {
    sessionStorage.setItem("fp_gh_oauth_state", EXPECTED_STATE);
  } catch (_) {}
}

function readAndPersistSessionParams() {
  const storeKey = EXPECTED_STATE ? `fp_gh_oauth_meta_${EXPECTED_STATE}` : "";
  let stored = {};
  if (storeKey) {
    try {
      stored = JSON.parse(sessionStorage.getItem(storeKey) || "{}") || {};
    } catch (_) {
      stored = {};
    }
  }
  const portParam = urlParams.get("port") || stored.port || "";
  const parsedPort = parseInt(portParam, 10);
  const validPort = (Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65535) ? parsedPort : 0;

  const platformParam = (urlParams.get("platform") || stored.platform || "desktop").toLowerCase();
  const bridgePlatform = platformParam === "android" ? "android" : "desktop";
  const themeParam = urlParams.get("t") || stored.themeRaw || "";

  if (storeKey) {
    try {
      sessionStorage.setItem(storeKey, JSON.stringify({
        port: validPort ? String(validPort) : "",
        platform: bridgePlatform,
        themeRaw: themeParam
      }));
    } catch (_) {}
  }

  return {
    port: validPort,
    platform: bridgePlatform,
    returnLink: bridgePlatform === "android" ? "focuspulse://auth/callback" : "",
    themeRaw: themeParam
  };
}

const SESSION_META = readAndPersistSessionParams();
const CALLBACK_PORT = SESSION_META.port;
const BRIDGE_PLATFORM = SESSION_META.platform;
const RETURN_LINK = SESSION_META.returnLink;

function applyBridgeTheme(themeRaw) {
  try {
    if (!themeRaw) return;
    const t = JSON.parse(themeRaw);
    if (!t || typeof t !== "object") return;
    const root = document.documentElement;
    const surface = t.surface === "light" ? "light" : "dark";
    root.setAttribute("data-surface", surface);
    root.setAttribute("data-liquid", t.liquid ? "1" : "0");
    root.style.colorScheme = surface;

    const map = [
      ["bg0", "--fp-bg0"],
      ["bg1", "--fp-bg1"],
      ["bg2", "--fp-bg2"],
      ["fg", "--fp-fg"],
      ["fg2", "--fp-fg2"],
      ["bdr", "--fp-bdr"],
      ["accent", "--fp-accent"],
      ["accentFg", "--fp-accent-fg"],
      ["secondary", "--fp-secondary"]
    ];
    for (const [k, cssVar] of map) {
      const val = typeof t[k] === "string" ? t[k].trim() : "";
      if (val && SAFE_CSS_COLOR_RE.test(val)) {
        root.style.setProperty(cssVar, val);
      }
    }
  } catch (_) {}
}

applyBridgeTheme(SESSION_META.themeRaw);

const brandLogo = document.getElementById("fpBrandLogo");
if (brandLogo) {
  brandLogo.addEventListener("error", () => {
    brandLogo.classList.add("is-hidden");
  });
}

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
let windowCloseAllowed = false;

function setVisible(el, show) {
  if (!el) return;
  el.classList.toggle("is-hidden", !show);
}

function setStatus(text, cls = "") {
  if (!statusEl) return;
  statusEl.className = "status" + (cls ? " " + cls : "");
  statusEl.textContent = text;
}

function unlockAuthAfterPopupAllowed() {
  popupPermissionVerified = true;
  if (stepPill) stepPill.className = "step-pill ok";
  if (stepPillText) {
    stepPillText.textContent = BRIDGE_PLATFORM === "android"
      ? "Google Sign-In"
      : "Step 2 • Browser Popup Allowed ✓";
  }
  if (titleEl) {
    titleEl.textContent = BRIDGE_PLATFORM === "android" ? "Continue with Google" : "Ready to Sign In";
  }
  if (descEl) {
    descEl.textContent = BRIDGE_PLATFORM === "android"
      ? "Tap below once to choose your Google account and return straight to FocusPulse."
      : "Browser popups are allowed! Click Continue with Google below to choose your Google account.";
  }
  setVisible(popupGuideBox, false);
  setVisible(allowPopupBtn, false);
  if (goBtn) {
    goBtn.disabled = false;
    goBtn.classList.add("ready");
  }
  if (goLabel) goLabel.textContent = "Continue with Google";
  setStatus(
    BRIDGE_PLATFORM === "android"
      ? "Ready for one-step Google Sign-In."
      : "Popup permission verified. Ready for Google Sign-In.",
    "ok"
  );
}

function showPopupBlockedWarning(fromRetry = false) {
  popupPermissionVerified = false;
  if (stepPill) stepPill.className = "step-pill warn";
  if (stepPillText) stepPillText.textContent = fromRetry ? "Popup Still Blocked — Action Required" : "Step 1 • Browser Popup Permission";
  if (titleEl) titleEl.textContent = fromRetry ? "Browser Popup Is Still Blocked" : "Allow Browser Popup to Work";
  if (descEl) descEl.textContent = "Please click the Pop-up blocked icon in your browser address bar and select 'Always allow pop-ups', then click Verify Popup Permission.";
  setVisible(popupGuideBox, true);
  if (allowPopupBtn) {
    setVisible(allowPopupBtn, true);
    allowPopupBtn.disabled = false;
    if (allowPopupLabel) allowPopupLabel.textContent = fromRetry ? "Retry Popup Verification" : "Verify Popup Permission";
  }
  if (goBtn) {
    goBtn.disabled = true;
    goBtn.classList.remove("ready");
  }
  if (goLabel) goLabel.textContent = "Continue with Google (Locked until popup allowed)";
  setStatus(
    fromRetry
      ? "Still blocked by browser. Allow popups in the address bar first, then retry."
      : "Waiting for browser popup permission in your address bar...",
    fromRetry ? "err" : ""
  );
}

let lastFocusProbeAt = 0;
function verifyPopupWithoutUserGesture(fromRetry = false) {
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
  const recheckKey = "fp_popup_recheck_" + EXPECTED_STATE;
  try { sessionStorage.setItem(recheckKey, "1"); } catch (_) {}
  if (allowPopupBtn) allowPopupBtn.disabled = true;
  if (allowPopupLabel) allowPopupLabel.textContent = "Checking Permission...";
  setStatus("Verifying browser popup permission...", "");
  setTimeout(() => {
    window.location.reload();
  }, 60);
}

function submitTopLevelFormFallback(payload) {
  if (!CALLBACK_PORT) return false;
  const form = document.createElement("form");
  form.method = "POST";
  form.action = `http://127.0.0.1:${CALLBACK_PORT}/callback`;
  form.style.display = "none";
  const fields = {
    ok: payload.ok ? "true" : "false",
    cancelled: payload.cancelled ? "true" : "false",
    state: payload.state || "",
    idToken: payload.idToken || "",
    accessToken: payload.accessToken || "",
    error: payload.error || "",
    platform: BRIDGE_PLATFORM,
    theme: SESSION_META.themeRaw || ""
  };
  Object.entries(fields).forEach(([k, v]) => {
    const inp = document.createElement("input");
    inp.type = "hidden";
    inp.name = k;
    inp.value = String(v);
    form.appendChild(inp);
  });
  document.body.appendChild(form);
  form.submit();
  return true;
}

async function postCallback(payload) {
  if (!CALLBACK_PORT) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`http://127.0.0.1:${CALLBACK_PORT}/callback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error("Callback rejected (" + res.status + ")");
    return "fetch";
  } catch (err) {
    // If Chrome Private Network Access or cross-scheme policy blocks background fetch() to 127.0.0.1,
    // top-level POST form navigation delivers tokens in request body securely without CORS/PNA blocks.
    submitTopLevelFormFallback(payload);
    return "form";
  }
}

function returnToApp(statusTag, extra = {}, deliveryMode = "fetch") {
  if (RETURN_LINK) {
    const qs = new URLSearchParams({
      status: statusTag,
      state: EXPECTED_STATE,
      ...(extra || {})
    });
    const intentUrl = `intent://auth/callback?${qs.toString()}#Intent;scheme=focuspulse;package=com.focuspulse.app;end`;
    const schemeUrl = `${RETURN_LINK}?${qs.toString()}`;
    if (deliveryMode !== "form") {
      try {
        window.location.href = intentUrl;
      } catch (_) {
        window.location.href = schemeUrl;
      }
    }
    return;
  }
  if (deliveryMode === "form") return;
  setTimeout(() => {
    try { window.close(); } catch (_) {}
  }, 320);
}

if (!EXPECTED_STATE) {
  setVisible(allowPopupBtn, false);
  setVisible(goBtn, false);
  setVisible(popupGuideBox, false);
  setStatus("Invalid or missing OAuth state parameter. Please restart Sign-In inside FocusPulse.", "err");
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
    const mode = await postCallback({
      ok: true,
      cancelled: false,
      state: EXPECTED_STATE,
      idToken,
      accessToken,
      error: ""
    });
    const email = result?.user?.email || "";
    setVisible(spinnerWrap, false);
    setVisible(popupGuideBox, false);
    setVisible(allowPopupBtn, false);
    if (stepPill) stepPill.className = "step-pill ok";
    if (stepPillText) stepPillText.textContent = "Signed In ✓";
    if (titleEl) titleEl.textContent = "Authentication Complete";
    if (descEl) descEl.textContent = "Signed in" + (email ? " as " + email : "") + ". Returning to FocusPulse...";
    setStatus("✓ Authentication complete!", "ok");
    setVisible(goBtn, false);
    if (cancelBtn) {
      cancelBtn.textContent = "Close Window";
      cancelBtn.disabled = false;
      windowCloseAllowed = true;
    }
    returnToApp("ok", { id_token: idToken, access_token: accessToken }, mode);
  }

  function triggerDirectRedirect() {
    if (busy) return;
    busy = true;
    if (goBtn) goBtn.disabled = true;
    if (goLabel) goLabel.textContent = "Opening Google...";
    setStatus("Opening Google account selector...");
    signInWithRedirect(auth, provider).catch((err) => {
      busy = false;
      if (goBtn) goBtn.disabled = !popupPermissionVerified;
      if (goLabel) goLabel.textContent = "Continue with Google";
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
    if (goBtn) goBtn.disabled = true;
    if (goLabel) goLabel.textContent = "Opening Google...";
    setVisible(spinnerWrap, true);
    setStatus("Choose your Google account in the popup window...");
    try {
      const popupRes = await signInWithPopup(auth, provider);
      if (popupRes && popupRes.user) {
        await finalizePopupOrRedirectResult(popupRes);
        return;
      }
    } catch (err) {
      setVisible(spinnerWrap, false);
      const code = err?.code || "";
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        busy = false;
        showPopupBlockedWarning(false);
        return;
      }
      busy = false;
      if (goBtn) goBtn.disabled = false;
      if (goLabel) goLabel.textContent = "Continue with Google";
      setStatus(
        (code === "auth/popup-closed-by-user" || code === "auth/user-cancelled")
          ? "Sign-in popup closed. Click Continue with Google to try again."
          : (err?.message || "Could not complete Google sign-in."),
        "err"
      );
      return;
    }
    setVisible(spinnerWrap, false);
    busy = false;
    if (goBtn) goBtn.disabled = false;
    if (goLabel) goLabel.textContent = "Continue with Google";
  }

  if (allowPopupBtn) {
    allowPopupBtn.addEventListener("click", requestCleanPopupVerification);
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

  if (goBtn) {
    goBtn.addEventListener("click", triggerPopupAuthOnlyWhenAllowed);
  }

  if (cancelBtn) {
    cancelBtn.addEventListener("click", async () => {
      if (windowCloseAllowed) {
        try { window.close(); } catch (_) {}
        return;
      }
      if (goBtn) goBtn.disabled = true;
      if (allowPopupBtn) allowPopupBtn.disabled = true;
      cancelBtn.disabled = true;
      let mode = "fetch";
      try {
        mode = await postCallback({
          ok: false,
          cancelled: true,
          state: EXPECTED_STATE,
          idToken: "",
          accessToken: "",
          error: "Cancelled by user"
        });
      } catch (_) {}
      if (titleEl) titleEl.textContent = "Sign-In Cancelled";
      if (descEl) descEl.textContent = "Returning to FocusPulse...";
      setStatus("Cancelled.", "");
      returnToApp("cancelled", {}, mode);
    });
  }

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
    } catch (_) {
      try { sessionStorage.removeItem(redirKey); } catch (_) {}
    }

    if (BRIDGE_PLATFORM === "android") {
      // Avoid cross-origin signInWithRedirect loops on Android Custom Tabs;
      // unlock single-step popup sign-in immediately so user selects account once.
      setVisible(spinnerWrap, false);
      unlockAuthAfterPopupAllowed();
      return;
    }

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
