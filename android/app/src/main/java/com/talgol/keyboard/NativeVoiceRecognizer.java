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
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public final class NativeVoiceRecognizer {

    private static final String PKG_GOOGLE_TTS = "com.google.android.tts";
    private static final String PKG_GOOGLE_APP = "com.google.android.googlequicksearchbox";
    private static final long RESTART_SETTLE_DELAY_MS = 150L;

    private static final class RecognitionTarget {
        final String label;
        final ComponentName component;
        final boolean useOnDeviceApi;
        final boolean preferOffline;

        RecognitionTarget(String label, ComponentName component, boolean useOnDeviceApi, boolean preferOffline) {
            this.label = label;
            this.component = component;
            this.useOnDeviceApi = useOnDeviceApi;
            this.preferOffline = preferOffline;
        }
    }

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
            final List<RecognitionTarget> targets = buildTargets(wantOffline, deviceOffline);

            boolean hadActiveRecognizer = recognizer != null;
            destroyRecognizerInternal();

            if (targets.isEmpty()) {
                launchPromptFallback(effectiveLang, true, wantOffline);
                return;
            }

            if (hadActiveRecognizer) {
                mainHandler.postDelayed(() -> {
                    if (myToken == sessionToken) {
                        runAttempt(myToken, effectiveLang, langCandidates, 0, targets, 0, wantOffline, deviceOffline, false, -1, "");
                    }
                }, RESTART_SETTLE_DELAY_MS);
            } else {
                runAttempt(myToken, effectiveLang, langCandidates, 0, targets, 0, wantOffline, deviceOffline, false, -1, "");
            }
        });
    }

    private void runAttempt(
            final int myToken,
            final String primaryLang,
            final List<String> langCandidates,
            final int langIndex,
            final List<RecognitionTarget> targets,
            final int targetIndex,
            final boolean wantOffline,
            final boolean deviceOffline,
            final boolean busyRetried,
            final int lastError,
            final String lastDiag
    ) {
        if (myToken != sessionToken) return;

        if (targetIndex >= targets.size()) {
            if (lastError == SpeechRecognizer.ERROR_CLIENT
                    || lastError == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS
                    || lastError == SpeechRecognizer.ERROR_SERVER_DISCONNECTED) {
                launchPromptFallback(primaryLang, true, wantOffline);
                return;
            }
            emitToJs(
                    "__talgolVoiceError",
                    formatErrorMessage(lastError, primaryLang, wantOffline || deviceOffline, lastDiag)
            );
            return;
        }

        if (langIndex >= langCandidates.size()) {
            runAttempt(
                    myToken,
                    primaryLang,
                    langCandidates,
                    0,
                    targets,
                    targetIndex + 1,
                    wantOffline,
                    deviceOffline,
                    false,
                    lastError,
                    lastDiag
            );
            return;
        }

        final RecognitionTarget target = targets.get(targetIndex);
        final String attemptLang = langCandidates.get(langIndex);
        final String diagTag = target.label + ", " + attemptLang;

        SpeechRecognizer created = createRecognizerForTarget(target);
        if (created == null) {
            runAttempt(
                    myToken,
                    primaryLang,
                    langCandidates,
                    0,
                    targets,
                    targetIndex + 1,
                    wantOffline,
                    deviceOffline,
                    false,
                    lastError,
                    lastDiag.isEmpty() ? diagTag + ", unavailable" : lastDiag
            );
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

                final String errDiag = diagTag + ", code " + error;

                // Retry once after a short settle delay if Android reports recognizer busy
                if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY && !busyRetried) {
                    mainHandler.postDelayed(() -> runAttempt(
                            myToken,
                            primaryLang,
                            langCandidates,
                            langIndex,
                            targets,
                            targetIndex,
                            wantOffline,
                            deviceOffline,
                            true,
                            error,
                            errDiag
                    ), 240L);
                    return;
                }

                // Immediate user-facing stop when mic opened and heard silence/no speech
                if (error == SpeechRecognizer.ERROR_NO_MATCH
                        || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT
                        || error == SpeechRecognizer.ERROR_AUDIO
                        || error == SpeechRecognizer.ERROR_TOO_MANY_REQUESTS) {
                    emitToJs("__talgolVoiceError", formatErrorMessage(error, primaryLang, target.preferOffline || deviceOffline, errDiag));
                    return;
                }

                // Locale-specific pack error: try next locale (e.g. bn-BD -> bn-IN -> bn) on same engine
                boolean isLangError = error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED
                        || error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE
                        || error == SpeechRecognizer.ERROR_CANNOT_CHECK_SUPPORT;
                if (isLangError && langIndex + 1 < langCandidates.size()) {
                    mainHandler.postDelayed(() -> runAttempt(
                            myToken,
                            primaryLang,
                            langCandidates,
                            langIndex + 1,
                            targets,
                            targetIndex,
                            wantOffline,
                            deviceOffline,
                            false,
                            error,
                            errDiag
                    ), 120L);
                    return;
                }

                // Network error while offline: try one alternate locale on this engine before moving on
                if ((error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT)
                        && target.preferOffline
                        && langIndex + 1 < langCandidates.size()) {
                    mainHandler.postDelayed(() -> runAttempt(
                            myToken,
                            primaryLang,
                            langCandidates,
                            langIndex + 1,
                            targets,
                            targetIndex,
                            wantOffline,
                            deviceOffline,
                            false,
                            error,
                            errDiag
                    ), 120L);
                    return;
                }

                // Otherwise move to the next RecognitionService target (e.g. google.tts -> googlequicksearchbox -> default -> on-device)
                if (targetIndex + 1 < targets.size()) {
                    mainHandler.postDelayed(() -> runAttempt(
                            myToken,
                            primaryLang,
                            langCandidates,
                            0,
                            targets,
                            targetIndex + 1,
                            wantOffline,
                            deviceOffline,
                            false,
                            error,
                            errDiag
                    ), 140L);
                    return;
                }

                if (error == SpeechRecognizer.ERROR_CLIENT
                        || error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS
                        || error == SpeechRecognizer.ERROR_SERVER_DISCONNECTED) {
                    launchPromptFallback(primaryLang, true, wantOffline);
                    return;
                }

                emitToJs("__talgolVoiceError", formatErrorMessage(error, primaryLang, wantOffline || deviceOffline, errDiag));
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

        Intent intent = buildRecognitionIntent(attemptLang, target.preferOffline);
        try {
            recognizer.startListening(intent);
        } catch (Exception e) {
            destroyRecognizerInternal();
            runAttempt(
                    myToken,
                    primaryLang,
                    langCandidates,
                    0,
                    targets,
                    targetIndex + 1,
                    wantOffline,
                    deviceOffline,
                    false,
                    SpeechRecognizer.ERROR_CLIENT,
                    diagTag + ", startEx"
            );
        }
    }

    private String formatErrorMessage(int error, String langTag, boolean offlineContext, String diag) {
        String suffix = (diag != null && !diag.isEmpty()) ? " [" + diag + "]" : "";
        switch (error) {
            case SpeechRecognizer.ERROR_AUDIO:
                return "অডিও রেকর্ড করা যাচ্ছে না, মাইক্রোফোন পরীক্ষা করুন" + suffix;
            case SpeechRecognizer.ERROR_NO_MATCH:
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                return "কোনো কথা শোনা যায়নি, আবার বলুন";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return (offlineContext
                        ? "অফলাইন ভয়েস সার্ভিস ইন্টারনেট ছাড়া সাড়া দেয়নি। Speech Services by Google থেকে বাংলা (India/Bangladesh) প্যাক যাচাই করুন।"
                        : "ইন্টারনেট সংযোগ পরীক্ষা করুন") + suffix;
            case SpeechRecognizer.ERROR_SERVER:
                return (offlineContext
                        ? "অফলাইন ভয়েস সার্ভিস সাড়া দিচ্ছে না। Speech Services by Google আপডেট ও বাংলা প্যাক পরীক্ষা করুন।"
                        : "ভয়েস সার্ভিস সাড়া দিচ্ছে না, আবার চেষ্টা করুন") + suffix;
            case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                return "ভয়েস ইঞ্জিন ব্যস্ত আছে, একটু পরে আবার বলুন" + suffix;
            case SpeechRecognizer.ERROR_TOO_MANY_REQUESTS:
                return "অনেক দ্রুত চেষ্টা করা হয়েছে, একটু পরে আবার বলুন";
            case SpeechRecognizer.ERROR_SERVER_DISCONNECTED:
                return "ভয়েস সার্ভিস বিচ্ছিন্ন হয়েছে। Google Offline Speech Recognition প্যাক পরীক্ষা করে আবার চেষ্টা করুন।" + suffix;
            case SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED:
            case SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE:
                return "ফোনে " + langTag + " অফলাইন ভয়েস প্যাক পাওয়া যায়নি। Google App / Speech Services থেকে বাংলা প্যাক ডাউনলোড করুন।" + suffix;
            case SpeechRecognizer.ERROR_CANNOT_CHECK_SUPPORT:
                return "অফলাইন ভয়েস সাপোর্ট যাচাই করা যায়নি, আবার চেষ্টা করুন" + suffix;
            default:
                return "ভয়েস ইনপুট বন্ধ হয়েছে" + suffix + ", আবার বলুন";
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
        if (preferOffline) {
            intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        }
        return intent;
    }

    private List<RecognitionTarget> buildTargets(boolean wantOffline, boolean deviceOffline) {
        List<RecognitionTarget> targets = new ArrayList<>();
        List<ComponentName> discovered = discoverRecognitionServices();
        ComponentName googleTts = findComponentByPackage(discovered, PKG_GOOGLE_TTS);
        ComponentName googleApp = findComponentByPackage(discovered, PKG_GOOGLE_APP);
        Set<String> added = new HashSet<>();

        if (wantOffline) {
            // 1. Speech Services by Google (modern Android offline speech packs live here)
            addComponentTarget(targets, added, "google-tts", googleTts, true);
            // 2. Google App (classic Offline speech recognition packs live here)
            addComponentTarget(targets, added, "google-app", googleApp, true);
            // 3. System default SpeechRecognizer with EXTRA_PREFER_OFFLINE=true
            if (SpeechRecognizer.isRecognitionAvailable(context)) {
                targets.add(new RecognitionTarget("sys-default", null, false, true));
            }
            // 4. API 31+ on-device recognizer (Android System Intelligence / com.google.android.as)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                    && SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
                targets.add(new RecognitionTarget("on-device", null, true, true));
            }
            // 5. Any other installed RecognitionService providers (OEM speech engines)
            for (ComponentName cn : discovered) {
                addComponentTarget(targets, added, shortPkgLabel(cn.getPackageName()), cn, true);
            }
            // 6. Graceful online fallback ONLY when internet is available
            if (!deviceOffline) {
                if (SpeechRecognizer.isRecognitionAvailable(context)) {
                    targets.add(new RecognitionTarget("sys-online", null, false, false));
                } else if (googleTts != null) {
                    targets.add(new RecognitionTarget("google-tts-online", googleTts, false, false));
                } else if (googleApp != null) {
                    targets.add(new RecognitionTarget("google-app-online", googleApp, false, false));
                }
            }
        } else {
            if (SpeechRecognizer.isRecognitionAvailable(context)) {
                targets.add(new RecognitionTarget("sys-online", null, false, false));
            }
            addComponentTarget(targets, added, "google-tts", googleTts, false);
            addComponentTarget(targets, added, "google-app", googleApp, false);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                    && SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
                targets.add(new RecognitionTarget("on-device", null, true, true));
            }
            for (ComponentName cn : discovered) {
                addComponentTarget(targets, added, shortPkgLabel(cn.getPackageName()), cn, false);
            }
        }
        return targets;
    }

    private void addComponentTarget(
            List<RecognitionTarget> targets,
            Set<String> added,
            String label,
            ComponentName component,
            boolean preferOffline
    ) {
        if (component == null) return;
        String key = component.flattenToString() + ":" + preferOffline;
        if (added.add(key)) {
            targets.add(new RecognitionTarget(label, component, false, preferOffline));
        }
    }

    private String shortPkgLabel(String pkg) {
        if (pkg == null || pkg.isEmpty()) return "svc";
        int lastDot = pkg.lastIndexOf('.');
        return lastDot >= 0 && lastDot + 1 < pkg.length() ? pkg.substring(lastDot + 1) : pkg;
    }

    private List<ComponentName> discoverRecognitionServices() {
        List<ComponentName> result = new ArrayList<>();
        try {
            PackageManager pm = context.getPackageManager();
            List<ResolveInfo> services = pm.queryIntentServices(
                    new Intent(RecognitionService.SERVICE_INTERFACE),
                    0
            );
            if (services != null) {
                for (ResolveInfo ri : services) {
                    if (ri.serviceInfo != null && ri.serviceInfo.packageName != null && ri.serviceInfo.name != null) {
                        result.add(new ComponentName(ri.serviceInfo.packageName, ri.serviceInfo.name));
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return result;
    }

    private ComponentName findComponentByPackage(List<ComponentName> services, String targetPkg) {
        for (ComponentName cn : services) {
            if (targetPkg.equals(cn.getPackageName())) {
                return cn;
            }
        }
        return null;
    }

    private List<String> buildLangCandidates(String langTag) {
        List<String> list = new ArrayList<>();
        list.add(langTag);
        if ("bn-BD".equalsIgnoreCase(langTag)) {
            list.add("bn-IN");
            list.add("bn");
        } else if ("bn-IN".equalsIgnoreCase(langTag)) {
            list.add("bn-BD");
            list.add("bn");
        } else if ("bn".equalsIgnoreCase(langTag)) {
            list.add("bn-IN");
            list.add("bn-BD");
        } else if ("en-US".equalsIgnoreCase(langTag)) {
            list.add("en-IN");
            list.add("en-GB");
            list.add("en");
        } else if ("ar-SA".equalsIgnoreCase(langTag)) {
            list.add("ar-EG");
            list.add("ar");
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

    private SpeechRecognizer createRecognizerForTarget(RecognitionTarget target) {
        try {
            if (target.useOnDeviceApi) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                        && SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
                    return SpeechRecognizer.createOnDeviceSpeechRecognizer(context);
                }
                return null;
            }
            if (target.component != null) {
                return SpeechRecognizer.createSpeechRecognizer(context, target.component);
            }
            if (SpeechRecognizer.isRecognitionAvailable(context)) {
                return SpeechRecognizer.createSpeechRecognizer(context);
            }
        } catch (Exception ignored) {
            return null;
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
