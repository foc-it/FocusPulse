package com.focuspulse.app

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.credentials.CredentialManager
import androidx.credentials.CredentialManagerCallback
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetCredentialResponse
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.auth.api.signin.GoogleSignInStatusCodes
import com.google.android.gms.common.api.ApiException
import com.google.android.gms.common.api.CommonStatusCodes
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import org.json.JSONObject

class MainActivity : TauriActivity() {

  companion object {
    private const val NOTIFICATION_PERMISSION_CODE = 1001

    @Volatile
    private var activeInstance: java.lang.ref.WeakReference<MainActivity>? = null

    fun notifyHydrationDrinkInForegroundIfAlive(eventJson: String) {
      val act = activeInstance?.get() ?: return
      val wv = act.mainWebView ?: return
      val eventId = try {
        JSONObject(eventJson).optString("id", "")
      } catch (_: Exception) {
        ""
      }
      val eventLiteral = JSONObject.quote(eventJson)
      act.runOnUiThread {
        val wasPaused = !act.isActivityResumed
        if (wasPaused) {
          try {
            wv.onResume()
            wv.resumeTimers()
          } catch (_: Exception) {}
        }
        wv.evaluateJavascript(
          "(function(){try{return window.__fpOnAndroidHydrationDrinkEvent?window.__fpOnAndroidHydrationDrinkEvent(JSON.parse($eventLiteral)):'not_ready';}catch(e){return 'err';}})();"
        ) { result ->
          val clean = result?.trim()?.trim('"') ?: ""
          if (clean == "applied" && eventId.isNotEmpty()) {
            FocusPulseReminderReceiver.removePendingDrinkEventById(act.applicationContext, eventId)
          }
          if (wasPaused && !act.isActivityResumed) {
            wv.postDelayed({
              if (!act.isActivityResumed) {
                try {
                  wv.onPause()
                } catch (_: Exception) {}
              }
            }, 3500L)
          }
        }
      }
    }
  }

  lateinit var notificationHelper: NotificationHelper
    private set
  lateinit var hapticHelper: HapticFeedbackHelper
    private set
  lateinit var settingsManager: SettingsManager
    private set
  lateinit var androidBridge: FocusPulseAndroidBridge
    private set
  private var mainWebView: WebView? = null
  private var pendingDeepLinkJson: String? = null
  private var pendingGoogleWebClientId: String = ""
  private var googleSignInInFlight: Boolean = false
  @Volatile
  internal var isActivityResumed: Boolean = false

  @Suppress("DEPRECATION")
  private val googleSignInLauncher =
    registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { activityResult ->
      googleSignInInFlight = false
      try {
        val task = GoogleSignIn.getSignedInAccountFromIntent(activityResult.data)
        val account = task.getResult(ApiException::class.java)
        val idToken = account?.idToken?.trim() ?: ""
        if (idToken.isNotEmpty()) {
          deliverNativeGoogleResult(JSONObject().apply {
            put("ok", true)
            put("idToken", idToken)
            put("email", account?.email ?: "")
            put("displayName", account?.displayName ?: "")
          })
        } else {
          deliverNativeGoogleResult(JSONObject().apply {
            put("ok", false)
            put("cancelled", false)
            put("error", "Google account selected (${account?.email ?: "unknown"}), but Play Services returned an empty ID token.")
          })
        }
      } catch (e: ApiException) {
        when (e.statusCode) {
          GoogleSignInStatusCodes.SIGN_IN_CANCELLED,
          CommonStatusCodes.CANCELED -> {
            deliverNativeGoogleResult(JSONObject().apply {
              put("ok", false)
              put("cancelled", true)
              put("statusCode", e.statusCode)
              put("error", "Google Sign-In was cancelled.")
            })
          }
          CommonStatusCodes.DEVELOPER_ERROR -> {
            val sha1 = getAppSigningSha1()
            deliverNativeGoogleResult(JSONObject().apply {
              put("ok", false)
              put("cancelled", false)
              put("statusCode", e.statusCode)
              put("sha1", sha1)
              put(
                "error",
                "Google Play Services OAuth error (code 10). Add SHA-1 $sha1 for package $packageName in Firebase Console -> Project Settings."
              )
            })
          }
          else -> {
            deliverNativeGoogleResult(JSONObject().apply {
              put("ok", false)
              put("cancelled", false)
              put("statusCode", e.statusCode)
              put(
                "error",
                "Native Google Sign-In failed (code ${e.statusCode}: ${e.localizedMessage ?: "Play Services error"})."
              )
            })
          }
        }
      } catch (ex: Exception) {
        deliverNativeGoogleResult(JSONObject().apply {
          put("ok", false)
          put("cancelled", false)
          put("error", ex.message ?: "Native Google Sign-In failed.")
        })
      }
    }

  private fun ensureBridgeInitialized() {
    if (!::notificationHelper.isInitialized) {
      notificationHelper = NotificationHelper(this)
    }
    if (!::hapticHelper.isInitialized) {
      hapticHelper = HapticFeedbackHelper(this)
    }
    if (!::settingsManager.isInitialized) {
      settingsManager = SettingsManager(this)
    }
    if (!::androidBridge.isInitialized) {
      androidBridge = FocusPulseAndroidBridge(this, notificationHelper, hapticHelper, settingsManager)
    }
  }

  private var pendingPomoControlAction: String? = null

  private fun handlePomodoroControlIntent(incomingIntent: Intent?) {
    val action = incomingIntent?.getStringExtra("pomoControl") ?: return
    incomingIntent.removeExtra("pomoControl")
    val wv = mainWebView
    if (wv == null) {
      pendingPomoControlAction = action
      return
    }
    val jsonAction = JSONObject.quote(action)
    runOnUiThread {
      wv.evaluateJavascript(
        "window.__fpOnAndroidPomodoroControl && window.__fpOnAndroidPomodoroControl($jsonAction);",
        null
      )
    }
  }

  fun getAppSigningSha1(): String {
    return try {
      val sigs = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        val info = packageManager.getPackageInfo(packageName, PackageManager.GET_SIGNING_CERTIFICATES)
        info.signingInfo?.apkContentsSigners
      } else {
        @Suppress("DEPRECATION")
        packageManager.getPackageInfo(packageName, PackageManager.GET_SIGNATURES).signatures
      }
      val certBytes = sigs?.firstOrNull()?.toByteArray() ?: return "unknown"
      val md = java.security.MessageDigest.getInstance("SHA-1")
      val digest = md.digest(certBytes)
      digest.joinToString(":") { b -> "%02X".format(b) }
    } catch (_: Exception) {
      "9E:33:FA:AD:D6:5E:72:4F:E6:E7:E2:BB:29:35:01:73:96:8B:76:F8"
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    activeInstance = java.lang.ref.WeakReference(this)
    ensureBridgeInitialized()
    handleAuthDeepLink(intent)
    handlePomodoroControlIntent(intent)

    // Lifecycle observer for background / foreground events
    lifecycle.addObserver(
      AppLifecycleObserver(
        onAppForeground = {
          val wv = mainWebView
          if (wv != null) {
            runOnUiThread {
              wv.evaluateJavascript(
                "window.__fpSyncTimerOnForeground && window.__fpSyncTimerOnForeground();",
                null
              )
            }
          }
        },
        onAppBackground = { /* Native PomodoroTimerService continues counting smoothly while screen is off */ }
      )
    )

    // Restore last-known app surface color across status bar / notch & navigation bar immediately on boot
    try {
      val prefs = getSharedPreferences("focuspulse_theme_native", Context.MODE_PRIVATE)
      val savedBg = prefs.getString("surface_bg_hex", "#090A0F") ?: "#090A0F"
      val savedLight = prefs.getBoolean("surface_is_light", false)
      updateSystemBarAppearance(savedBg, savedLight)
    } catch (_: Exception) {}

    // Respect status bar & system navigation bar safe-area insets
    ViewCompat.setOnApplyWindowInsetsListener(findViewById(android.R.id.content)) { view, insets ->
      val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
      view.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom)
      insets
    }
  }

  @Suppress("DEPRECATION")
  fun updateSystemBarAppearance(bgHex: String, isLightSurface: Boolean) {
    runOnUiThread {
      try {
        val cleanHex = bgHex.trim().ifEmpty { if (isLightSurface) "#F4F4F6" else "#090A0F" }
        val colorInt = Color.parseColor(cleanHex)
        window.statusBarColor = colorInt
        window.navigationBarColor = colorInt
        window.decorView.setBackgroundColor(colorInt)
        findViewById<View>(android.R.id.content)?.setBackgroundColor(colorInt)
        mainWebView?.setBackgroundColor(colorInt)
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.isAppearanceLightStatusBars = isLightSurface
        controller.isAppearanceLightNavigationBars = isLightSurface
        getSharedPreferences("focuspulse_theme_native", Context.MODE_PRIVATE)
          .edit()
          .putString("surface_bg_hex", cleanHex)
          .putBoolean("surface_is_light", isLightSurface)
          .apply()
      } catch (_: Exception) {}
    }
  }

  fun applyWebViewPerformanceTuning(perfModeEnabled: Boolean) {
    runOnUiThread {
      mainWebView?.let { wv ->
        WebViewPerformanceOptimizer.apply(this, wv, perfModeEnabled)
      }
    }
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    mainWebView = webView
    ensureBridgeInitialized()
    WebViewPerformanceOptimizer.apply(this, webView, settingsManager.isPerfModeEnabled())
    webView.addJavascriptInterface(androidBridge, "AndroidBridge")
    pendingDeepLinkJson?.let { payloadJson ->
      pendingDeepLinkJson = null
      dispatchDeepLinkPayload(payloadJson)
    }
    pendingPomoControlAction?.let { ctrl ->
      pendingPomoControlAction = null
      mainWebView?.evaluateJavascript(
        "window.__fpOnAndroidPomodoroControl && window.__fpOnAndroidPomodoroControl(${JSONObject.quote(ctrl)});",
        null
      )
    }
  }

  private fun dispatchDeepLinkPayload(payloadJson: String) {
    val wv = mainWebView
    if (wv == null) {
      pendingDeepLinkJson = payloadJson
      return
    }
    val jsonLiteral = JSONObject.quote(payloadJson)
    runOnUiThread {
      wv.evaluateJavascript(
        "window.__fpOnAndroidAuthDeepLink && window.__fpOnAndroidAuthDeepLink(JSON.parse($jsonLiteral));",
        null
      )
    }
  }

  private fun handleAuthDeepLink(incomingIntent: Intent?) {
    val data = incomingIntent?.data ?: return
    if (data.scheme != "focuspulse" || data.host != "auth") return
    val status = data.getQueryParameter("status") ?: "ok"
    val payload = JSONObject().apply {
      put("deepLinkStatus", status)
      put("state", data.getQueryParameter("state") ?: "")
      put("idToken", data.getQueryParameter("id_token") ?: "")
      put("accessToken", data.getQueryParameter("access_token") ?: "")
      put("cancelled", status == "cancelled")
      put("error", data.getQueryParameter("error_message") ?: "")
    }.toString()
    dispatchDeepLinkPayload(payload)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    handleAuthDeepLink(intent)
    handlePomodoroControlIntent(intent)
  }

  override fun onResume() {
    isActivityResumed = true
    super.onResume()
    mainWebView?.let { wv ->
      runOnUiThread {
        wv.evaluateJavascript(
          "window.__fpSyncTimerOnForeground && window.__fpSyncTimerOnForeground();",
          null
        )
      }
    }
  }

  override fun onPause() {
    isActivityResumed = false
    super.onPause()
  }

  private fun deliverNativeGoogleResult(payload: JSONObject) {
    googleSignInInFlight = false
    val jsonLiteral = JSONObject.quote(payload.toString())
    runOnUiThread {
      mainWebView?.evaluateJavascript(
        "window.__fpReceiveNativeGoogleSignInResult && window.__fpReceiveNativeGoogleSignInResult(JSON.parse($jsonLiteral));",
        null
      )
    }
  }

  @Suppress("DEPRECATION")
  fun startNativeGoogleSignIn(webClientId: String) {
    val cleanClientId = webClientId.trim()
    if (cleanClientId.isEmpty()) {
      deliverNativeGoogleResult(JSONObject().apply {
        put("ok", false)
        put("error", "No Google Web Client ID configured for native account sign-in.")
      })
      return
    }
    if (googleSignInInFlight) {
      return
    }
    googleSignInInFlight = true
    pendingGoogleWebClientId = cleanClientId
    try {
      // Single-prompt web-free native picker: GoogleSignInClient with signOut() clears any
      // remembered account so Android displays ALL Google accounts logged into this device
      // in one dialog without asking to re-login or opening any browser.
      val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
        .requestIdToken(cleanClientId)
        .requestEmail()
        .requestProfile()
        .build()
      val googleClient = GoogleSignIn.getClient(this, gso)
      googleClient.signOut().addOnCompleteListener(this) {
        try {
          googleSignInLauncher.launch(googleClient.signInIntent)
        } catch (launchEx: Exception) {
          // Only fall back to CredentialManager if Play Services signInIntent failed to launch
          launchCredentialManagerAllAccountsPicker(cleanClientId, launchEx.message)
        }
      }
    } catch (ex: Exception) {
      launchCredentialManagerAllAccountsPicker(cleanClientId, ex.message)
    }
  }

  private fun launchCredentialManagerAllAccountsPicker(webClientId: String, priorReason: String? = null) {
    val cleanClientId = webClientId.trim()
    if (cleanClientId.isEmpty()) {
      deliverNativeGoogleResult(JSONObject().apply {
        put("ok", false)
        put("error", priorReason ?: "No Google Web Client ID configured.")
      })
      return
    }
    try {
      val credentialManager = CredentialManager.create(this)
      // Explicit button-flow Sign in with Google bottom sheet shows all Google accounts on device
      // without One-Tap cooldown or browser launch.
      val signInWithGoogleOption = GetSignInWithGoogleOption.Builder(cleanClientId)
        .build()
      val request = GetCredentialRequest.Builder()
        .addCredentialOption(signInWithGoogleOption)
        .build()
      credentialManager.getCredentialAsync(
        this,
        request,
        null,
        ContextCompat.getMainExecutor(this),
        object : CredentialManagerCallback<GetCredentialResponse, GetCredentialException> {
          override fun onResult(result: GetCredentialResponse) {
            try {
              val cred = result.credential
              if (cred.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                val googleCred = GoogleIdTokenCredential.createFrom(cred.data)
                deliverNativeGoogleResult(JSONObject().apply {
                  put("ok", true)
                  put("idToken", googleCred.idToken)
                  put("email", googleCred.id)
                  put("displayName", googleCred.displayName ?: "")
                })
              } else {
                deliverNativeGoogleResult(JSONObject().apply {
                  put("ok", false)
                  put("error", "Unsupported credential type returned from device.")
                })
              }
            } catch (ex: Exception) {
              deliverNativeGoogleResult(JSONObject().apply {
                put("ok", false)
                put("error", ex.message ?: "Failed to parse Google credential.")
              })
            }
          }

          override fun onError(e: GetCredentialException) {
            when (e) {
              is GetCredentialCancellationException -> {
                deliverNativeGoogleResult(JSONObject().apply {
                  put("ok", false)
                  put("cancelled", true)
                  put("error", "Google Sign-In was cancelled.")
                })
              }
              is NoCredentialException -> {
                deliverNativeGoogleResult(JSONObject().apply {
                  put("ok", false)
                  put("error", "No Google account found on this device. Add a Google account in Android Settings.")
                })
              }
              else -> {
                deliverNativeGoogleResult(JSONObject().apply {
                  put("ok", false)
                  put("error", e.message ?: priorReason ?: "Native Google Sign-In unavailable on this device.")
                })
              }
            }
          }
        }
      )
    } catch (ex: Exception) {
      deliverNativeGoogleResult(JSONObject().apply {
        put("ok", false)
        put("error", ex.message ?: priorReason ?: "Native Google Sign-In unavailable on this device.")
      })
    }
  }

  fun openExternalBrowserUrl(authUrl: String) {
    val cleanUrl = authUrl.trim()
    if (!(cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://") || cleanUrl.startsWith("mailto:"))) {
      return
    }
    try {
      val browserIntent = Intent(Intent.ACTION_VIEW, Uri.parse(cleanUrl)).apply {
        addCategory(Intent.CATEGORY_BROWSABLE)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      startActivity(browserIntent)
    } catch (e: Exception) {
      if (cleanUrl.startsWith("http://") || cleanUrl.startsWith("https://")) {
        openCustomTabAuth(cleanUrl)
      }
    }
  }

  fun openCustomTabAuth(authUrl: String) {
    val cleanUrl = authUrl.trim()
    if (!(cleanUrl.startsWith("http://localhost:") || cleanUrl.startsWith("https://"))) {
      return
    }
    try {
      val customTabsIntent = CustomTabsIntent.Builder()
        .setShowTitle(true)
        .build()
      customTabsIntent.launchUrl(this, Uri.parse(cleanUrl))
    } catch (e: Exception) {
      val fallbackIntent = Intent(Intent.ACTION_VIEW, Uri.parse(cleanUrl))
      startActivity(fallbackIntent)
    }
  }

  fun checkNotificationPermission(): Boolean {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
    } else {
      true
    }
  }

  fun requestNotificationPermission() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      if (!checkNotificationPermission()) {
        ActivityCompat.requestPermissions(
          this,
          arrayOf(Manifest.permission.POST_NOTIFICATIONS),
          NOTIFICATION_PERMISSION_CODE
        )
      }
    }
  }

  fun openAppNotificationSettings() {
    val intent = Intent().apply {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        action = Settings.ACTION_APP_NOTIFICATION_SETTINGS
        putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
      } else {
        action = Settings.ACTION_APPLICATION_DETAILS_SETTINGS
        data = Uri.fromParts("package", packageName, null)
      }
    }
    startActivity(intent)
  }
}
