import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithRedirect,
  getRedirectResult,
  signInWithPopup
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

// Public Firebase Web SDK client identifiers (not private secrets; protected by Firestore Rules & GCP API key restrictions)
const firebaseConfig = {
  apiKey: "AIzaSyBuj-VMtRbGBF8GHgSLPmbG44I5UiaMoYY",
  authDomain: "focuspulse-3fbdd.firebaseapp.com",
  projectId: "focuspulse-3fbdd",
  storageBucket: "focuspulse-3fbdd.firebasestorage.app",
  messagingSenderId: "515313105970",
  appId: "1:515313105970:web:e07ecf985ca985eb99902b"
};

const params = new URLSearchParams(window.location.search);
const rawState = params.get("state") || sessionStorage.getItem("fp_mobile_oauth_state") || "";
const isValidOAuthState = /^[a-zA-Z0-9_-]{8,128}$/.test(rawState);
const incomingState = isValidOAuthState ? rawState : "";
if (incomingState) sessionStorage.setItem("fp_mobile_oauth_state", incomingState);

const statusBox = document.getElementById("status-box");
const descEl = document.getElementById("mobile-oauth-desc");
const googleBtn = document.getElementById("google-btn");
const cancelBtn = document.getElementById("cancel-btn");

if (!incomingState) {
  if (statusBox) {
    statusBox.textContent = "Invalid or missing OAuth state parameter. Please return to FocusPulse and try again.";
    statusBox.classList.add("err");
  }
  if (googleBtn) googleBtn.disabled = true;
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

function returnToApp(fields) {
  if (!incomingState) return;
  const qs = new URLSearchParams({ state: incomingState, ...fields });
  sessionStorage.removeItem("fp_mobile_oauth_state");
  sessionStorage.removeItem("fp_mobile_redir_" + incomingState);
  window.location.replace("focuspulse://auth/callback?" + qs.toString());
}

async function handleSuccess(result) {
  const cred = GoogleAuthProvider.credentialFromResult(result);
  statusBox.textContent = "Signed in! Returning to FocusPulse...";
  returnToApp({
    status: "ok",
    id_token: cred?.idToken || "",
    access_token: cred?.accessToken || ""
  });
}

function showManualButton(msg) {
  if (descEl) descEl.textContent = "Tap below to choose your Google account.";
  if (googleBtn) googleBtn.classList.remove("hidden");
  statusBox.textContent = msg;
}

async function startFlow() {
  statusBox.textContent = "Opening Google account selector...";
  try {
    const res = await signInWithPopup(auth, provider);
    await handleSuccess(res);
  } catch (err) {
    const code = err?.code || "";
    if (code === "auth/popup-blocked") {
      await signInWithRedirect(auth, provider);
      return;
    }
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      returnToApp({ status: "cancelled", error_message: "Google sign-in cancelled." });
      return;
    }
    statusBox.textContent = err?.message || "Google sign-in failed.";
    returnToApp({ status: "error", error_message: err?.message || "Google sign-in failed." });
  }
}

googleBtn?.addEventListener("click", startFlow);
cancelBtn?.addEventListener("click", () => {
  returnToApp({ status: "cancelled", error_message: "Sign-in cancelled." });
});

(async () => {
  try {
    const redir = await getRedirectResult(auth);
    if (redir && redir.user) {
      await handleSuccess(redir);
      return;
    }
  } catch (e) {
    if (e?.code === "auth/user-cancelled" || e?.code === "auth/popup-closed-by-user") {
      returnToApp({ status: "cancelled", error_message: "Google sign-in cancelled." });
      return;
    }
  }
  const redirKey = "fp_mobile_redir_" + incomingState;
  if (incomingState && !sessionStorage.getItem(redirKey)) {
    sessionStorage.setItem(redirKey, "1");
    statusBox.textContent = "Redirecting directly to Google...";
    try {
      await signInWithRedirect(auth, provider);
      return;
    } catch (err) {}
  }
  showManualButton("Tap \"Choose Google Account\" above to continue.");
})();
