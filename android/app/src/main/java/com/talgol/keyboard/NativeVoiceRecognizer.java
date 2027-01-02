package com.talgol.keyboard;

import android.Manifest;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognitionService;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.WebView;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;

public final class NativeVoiceRecognizer {

    private static final int MODE_ONLINE_DEFAULT = 0;
    private static final int MODE_ON_DEVICE = 1;
    private static final int MODE_DEFAULT_PREFER_OFFLINE = 2;

    private static final long RESTART_SETTLE_DELAY_MS = 160L;

    private final Context context;
    private final WebView webView;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;
    private int sessionToken = 0;

    public NativeVoiceRecognizer(Context context, WebView webView) {
        this.context = context;
        this.webView = webView;
    }

    public void start(final String langTag) {
        start(langTag, false);
    }

    public void startOffline(final String langTag, final String tier) {
        start(langTag, true);
    }

    public void start(final String langTag, final boolean preferOffline) {
        mainHandler.post(() -> {
            final int myToken = ++sessionToken;
            final String effectiveLang = (langTag == null || langTag.trim().isEmpty()) ? "bn-BD" : langTag.trim();

            if (context.checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                    != PackageManager.PERMISSION_GRANTED) {
                launchPromptFallback(effectiveLang, true, preferOffline || isDeviceOffline());
                return;
            }

            final boolean deviceOffline = isDeviceOffline();
            final boolean wantOffline = preferOffline || deviceOffline;
            final List<String> langCandidates = buildLangCandidates(effectiveLang);
            final List<Integer> modes = buildAttemptModes(wantOffline, deviceOffline);

            boolean hadActiveRecognizer = recognizer != null;
            destroyRecognizerInternal();

            if (hadActiveRecognizer) {
                mainHandler.postDelayed(() -> {
                    if (myToken == sessionToken) {
                        runAttempt(myToken, effectiveLang, langCandidates, 0, modes, 0, wantOffline, deviceOffline, false);
                    }
                }, RESTART_SETTLE_DELAY_MS);
            } else {
                runAttempt(myToken, effectiveLang, langCandidates, 0, modes, 0, wantOffline, deviceOffline, false);
            }
        });
    }

    private void runAttempt(
            final int myToken,
            final String primaryLang,
            final List<String> langCandidates,
            final int langIndex,
            final List<Integer> modes,
            final int modeIndex,
            final boolean wantOffline,
            final boolean deviceOffline,
            final boolean busyRetried
    ) {
        if (myToken != sessionToken) return;

        if (modeIndex >= modes.size()) {
            if (langIndex + 1 < langCandidates.size()) {
                runAttempt(myToken, primaryLang, langCandidates, langIndex + 1, modes, 0, wantOffline, deviceOffline, false);
                return;
            }
            launchPromptFallback(primaryLang, true, wantOffline);
            return;
        }

        final String attemptLang = langCandidates.get(langIndex);
        final int attemptMode = modes.get(modeIndex);
        final boolean isOfflineAttempt = attemptMode != MODE_ONLINE_DEFAULT;

        SpeechRecognizer created = createRecognizerForMode(attemptMode);
        if (created == null) {
            runAttempt(myToken, primaryLang, langCandidates, langIndex, modes, modeIndex + 1, wantOffline, deviceOffline, false);
            return;
        }

        destroyRecognizerInternal();
        recognizer = created;
        recognizer.setRecognitionListener(new RecognitionListener() {
            private boolean finished = false;

            @Override
            public void onReadyForSpeech(Bundle params) {}

            @Override
            public void onBeginningOfSpeech() {}

            @Override
            public void onRmsChanged(float rmsdB) {
                if (myToken != sessionToken || finished || webView == null) return;
                webView.evaluateJavascript(
                        "window.__talgolVoiceRms && window.__talgolVoiceRms(" + rmsdB + ");",
                        null
                );
            }

            @Override
            public void onBufferReceived(byte[] buffer) {}

            @Override
            public void onEndOfSpeech() {}

            @Override
            public void onError(int error) {
                if (myToken != sessionToken || finished) return;
                finished = true;
                destroyRecognizerInternal();

                // Retry once after a short settle delay if Android reports recognizer busy
                if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY && !busyRetried) {
                    mainHandler.postDelayed(() -> runAttempt(
                            myToken,
                            primaryLang,
                            langCandidates,
                            langIndex,
                            modes,
                            modeIndex,
                            wantOffline,
                            deviceOffline,
                            true
                    ), 240L);
                    return;
                }

                // Try next recognizer mode or fallback locale (e.g. bn-BD -> bn-IN) for recoverable errors
                boolean shouldFallbackNextMode = isRecoverableModeError(error);
                if (shouldFallbackNextMode && modeIndex + 1 < modes.size()) {
                    mainHandler.postDelayed(() -> runAttempt(
                            myToken,
                            primaryLang,
                            langCandidates,
                            langIndex,
                            modes,
                            modeIndex + 1,
                            wantOffline,
                            deviceOffline,
                            false
                    ), 120L);
                    return;
                }

                boolean isLangPackError = error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED
                        || error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE;
                if (isLangPackError && langIndex + 1 < langCandidates.size()) {
                    mainHandler.postDelayed(() -> runAttempt(
                            myToken,
                            primaryLang,
                            langCandidates,
                            langIndex + 1,
                            modes,
                            0,
                            wantOffline,
                            deviceOffline,
                            false
                    ), 120L);
                    return;
                }

                if (error == SpeechRecognizer.ERROR_CLIENT
                        || error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                    launchPromptFallback(primaryLang, true, isOfflineAttempt);
                    return;
                }

                emitToJs("__talgolVoiceError", formatErrorMessage(error, primaryLang, isOfflineAttempt || deviceOffline));
            }

            @Override
            public void onResults(Bundle results) {
                if (myToken != sessionToken || finished) return;
                finished = true;
                ArrayList<String> matches = results != null
                        ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                        : null;
                if (matches != null && !matches.isEmpty()) {
                    emitToJs("__talgolVoiceResult", matches.get(0));
                } else {
                    emitToJs("__talgolVoiceEnd", "");
                }
                destroyRecognizerInternal();
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                if (myToken != sessionToken || finished || partialResults == null) return;
                ArrayList<String> matches = partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (matches != null && !matches.isEmpty()) {
                    emitToJs("__talgolVoicePartial", matches.get(0));
                }
            }

            @Override
            public void onEvent(int eventType, Bundle params) {}
        });

        Intent intent = buildRecognitionIntent(attemptLang, isOfflineAttempt);
        try {
            recognizer.startListening(intent);
        } catch (Exception e) {
            destroyRecognizerInternal();
            if (modeIndex + 1 < modes.size()) {
                mainHandler.postDelayed(() -> runAttempt(
                        myToken,
                        primaryLang,
                        langCandidates,
                        langIndex,
                        modes,
                        modeIndex + 1,
                        wantOffline,
                        deviceOffline,
                        false
                ), 120L);
            } else {
                launchPromptFallback(primaryLang, true, isOfflineAttempt);
            }
        }
    }

    private boolean isRecoverableModeError(int error) {
        return error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED
                || error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE
                || error == SpeechRecognizer.ERROR_CANNOT_CHECK_SUPPORT
                || error == SpeechRecognizer.ERROR_SERVER_DISCONNECTED
                || error == SpeechRecognizer.ERROR_SERVER
                || error == SpeechRecognizer.ERROR_NETWORK
                || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT
                || error == SpeechRecognizer.ERROR_CLIENT
                || error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY;
    }

    private String formatErrorMessage(int error, String langTag, boolean offlineContext) {
        switch (error) {
            case SpeechRecognizer.ERROR_AUDIO:
                return "অডিও রেকর্ড করা যাচ্ছে না, মাইক্রোফোন পরীক্ষা করুন";
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "কোনো কথা শোনা যায়নি, আবার বলুন";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return offlineContext
                        ? "ইন্টারনেট নেই ও অফলাইন ভয়েস প্যাক পাওয়া যায়নি। Google Settings > Voice > Offline speech recognition থেকে প্যাক ডাউনলোড করুন।"
                        : "ইন্টারনেট সংযোগ পরীক্ষা করুন";
            case SpeechRecognizer.ERROR_SERVER:
                return offlineContext
                        ? "অফলাইন ভয়েস সার্ভিস সাড়া দিচ্ছে না। ফোনে অফলাইন ভাষা প্যাক ডাউনলোড করে আবার চেষ্টা করুন।"
                        : "ভয়েস সার্ভিস সাড়া দিচ্ছে না, আবার চেষ্টা করুন";
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "ভয়েস ইঞ্জিন ব্যস্ত আছে, একটু পরে আবার বলুন";
            case SpeechRecognizer.ERROR_TOO_MANY_REQUESTS:
                return "অনেক দ্রুত চেষ্টা করা হয়েছে, একটু পরে আবার বলুন";
            case SpeechRecognizer.ERROR_SERVER_DISCONNECTED:
                return "ভয়েস সার্ভিস বিচ্ছিন্ন হয়েছে। Google Offline Speech Recognition প্যাক পরীক্ষা করে আবার চেষ্টা করুন।";
            case SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED:
            case SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE:
                return "ফোনে " + langTag + " অফলাইন ভয়েস প্যাক নেই। Google App > Settings > Voice > Offline speech recognition থেকে ডাউনলোড করুন।";
            case SpeechRecognizer.ERROR_CANNOT_CHECK_SUPPORT:
                return "অফলাইন ভয়েস সাপোর্ট যাচাই করা যায়নি, আবার চেষ্টা করুন";
            default:
                return "ভয়েস ইনপুট বন্ধ হয়েছে (কোড " + error + "), আবার বলুন";
        }
    }

    private Intent buildRecognitionIntent(String langTag, boolean preferOffline) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, langTag);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, langTag);
        intent.putExtra(RecognizerIntent.EXTRA_ONLY_RETURN_LANGUAGE_PREFERENCE, false);
        intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, context.getPackageName());
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 1500L);
        intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2000L);
        intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L);
        if (preferOffline) {
            intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        }
        return intent;
    }

    private List<Integer> buildAttemptModes(boolean wantOffline, boolean deviceOffline) {
        List<Integer> modes = new ArrayList<>();
        if (wantOffline) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                    && SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
                modes.add(MODE_ON_DEVICE);
            }
            modes.add(MODE_DEFAULT_PREFER_OFFLINE);
            // If user opted into offline/tinyASR while online and device lacks local pack,
            // fall back gracefully to online SpeechRecognizer instead of stopping silently.
            if (!deviceOffline) {
                modes.add(MODE_ONLINE_DEFAULT);
            }
        } else {
            modes.add(MODE_ONLINE_DEFAULT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                    && SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
                modes.add(MODE_ON_DEVICE);
            }
            modes.add(MODE_DEFAULT_PREFER_OFFLINE);
        }
        return modes;
    }

    private List<String> buildLangCandidates(String langTag) {
        List<String> list = new ArrayList<>();
        list.add(langTag);
        if ("bn-BD".equalsIgnoreCase(langTag)) {
            list.add("bn-IN");
        } else if ("bn-IN".equalsIgnoreCase(langTag)) {
            list.add("bn-BD");
        } else if ("en-US".equalsIgnoreCase(langTag)) {
            list.add("en-IN");
            list.add("en-GB");
        } else if ("ar-SA".equalsIgnoreCase(langTag)) {
            list.add("ar-EG");
        }
        return list;
    }

    private boolean isDeviceOffline() {
        try {
            ConnectivityManager cm = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Network active = cm.getActiveNetwork();
                if (active == null) return true;
                NetworkCapabilities caps = cm.getNetworkCapabilities(active);
                if (caps == null) return true;
                return !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
            }
            return false;
        } catch (Exception ignored) {
            return false;
        }
    }

    private SpeechRecognizer createRecognizerForMode(int mode) {
        try {
            if (mode == MODE_ON_DEVICE) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                        && SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
                    return SpeechRecognizer.createOnDeviceSpeechRecognizer(context);
                }
                return null;
            }
            return createDefaultOrGoogleRecognizer();
        } catch (Exception ignored) {
            return null;
        }
    }

    private SpeechRecognizer createDefaultOrGoogleRecognizer() {
        try {
            if (SpeechRecognizer.isRecognitionAvailable(context)) {
                return SpeechRecognizer.createSpeechRecognizer(context);
            }
            PackageManager pm = context.getPackageManager();
            List<ResolveInfo> services = pm.queryIntentServices(
                    new Intent(RecognitionService.SERVICE_INTERFACE),
                    0
            );
            if (services != null && !services.isEmpty()) {
                ResolveInfo preferred = services.get(0);
                for (ResolveInfo ri : services) {
                    if (ri.serviceInfo != null && ri.serviceInfo.packageName.contains("google")) {
                        preferred = ri;
                        break;
                    }
                }
                if (preferred.serviceInfo != null) {
                    return SpeechRecognizer.createSpeechRecognizer(
                            context,
                            new ComponentName(preferred.serviceInfo.packageName, preferred.serviceInfo.name)
                    );
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private void launchPromptFallback(String langTag, boolean launchSpeechUi, boolean preferOffline) {
        VoicePromptActivity.setCallback(new VoicePromptActivity.VoiceCallback() {
            @Override
            public void onResult(String text) {
                if (text != null && !text.trim().isEmpty()) {
                    emitToJs("__talgolVoiceResult", text);
                } else {
                    emitToJs("__talgolVoiceEnd", "");
                }
            }

            @Override
            public void onError(String message) {
                if (message != null && !message.isEmpty()) {
                    emitToJs("__talgolVoiceError", message);
                } else {
                    emitToJs("__talgolVoiceEnd", "");
                }
            }
        });

        try {
            Intent promptIntent = new Intent(context, VoicePromptActivity.class);
            promptIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            promptIntent.putExtra(VoicePromptActivity.EXTRA_LANG, langTag);
            promptIntent.putExtra(VoicePromptActivity.EXTRA_LAUNCH_SPEECH_UI, launchSpeechUi);
            promptIntent.putExtra(VoicePromptActivity.EXTRA_PREFER_OFFLINE, preferOffline);
            context.startActivity(promptIntent);
        } catch (Exception e) {
            emitToJs("__talgolVoiceError", "ভয়েস টাইপিং চালু করা যাচ্ছে না");
        }
    }

    public void stop() {
        mainHandler.post(() -> {
            sessionToken++;
            destroyRecognizerInternal();
        });
    }

    public void destroy() {
        mainHandler.post(() -> {
            sessionToken++;
            destroyRecognizerInternal();
        });
    }

    private void destroyRecognizerInternal() {
        if (recognizer != null) {
            try {
                recognizer.cancel();
                recognizer.destroy();
            } catch (Exception ignored) {
            }
            recognizer = null;
        }
    }

    private void emitToJs(String fnName, String payload) {
        if (webView == null) return;
        String quoted = JSONObject.quote(payload == null ? "" : payload);
        mainHandler.post(() -> {
            if (webView != null) {
                webView.evaluateJavascript("window." + fnName + " && window." + fnName + "(" + quoted + ");", null);
            }
        });
    }
}
