import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  CheckCircle2,
  Download,
  HardDrive,
  Loader2,
  Mic,
  Server,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { DEFAULT_FREE_GEMINI_MODEL } from '../../shared/aiPrompts';
import {
  type AiServerStatus,
  DEFAULT_AI_SERVER_BASE_URL,
  fetchAiServerStatus,
  getConfiguredAiServerBaseUrl,
  isLocalAndroidAssetHost,
  setActiveAiServerBaseUrl,
  testAiServerConnection,
} from '../../utils/aiClient';
import {
  type AiVoiceHubConfig,
  type ResolvedAiVoiceHubConfig,
  mergeAiVoiceHubConfig,
} from '../../utils/aiVoiceHub';
import {
  deleteTinyAsrLanguagePack,
  downloadTinyAsrLanguagePack,
  formatBytesCompact,
  getTotalTinyAsrBytes,
  isTierDownloaded,
  mergeTinyAsrConfig,
  recordInstalledPackTier,
  switchInstalledPackTier,
  TINY_ASR_LANGUAGE_PACKS,
  type TinyAsrConfig,
  type TinyAsrDownloadProgress,
  type TinyAsrLanguageId,
  type TinyAsrPackTier,
} from '../../utils/tinyAsrOffline';
import { TalGolState } from '../../types/keyboard';

interface AiVoiceTabProps {
  state: TalGolState;
  onUpdateState: (updater: (prev: TalGolState) => TalGolState) => void;
}

export const AiVoiceTab: React.FC<AiVoiceTabProps> = ({ state, onUpdateState }) => {
  const hubCfg: ResolvedAiVoiceHubConfig = useMemo(
    () => mergeAiVoiceHubConfig(state.settings.aiVoiceHub),
    [state.settings.aiVoiceHub]
  );

  const tinyAsr: TinyAsrConfig = useMemo(
    () => mergeTinyAsrConfig(hubCfg.tinyAsr),
    [hubCfg.tinyAsr]
  );

  const [serverStatus, setServerStatus] = useState<AiServerStatus | null>(null);
  const [serverUrlDraft, setServerUrlDraft] = useState<string>(
    () =>
      state.settings.aiVoiceHub?.serverBaseUrl ||
      getConfiguredAiServerBaseUrl() ||
      DEFAULT_AI_SERVER_BASE_URL
  );
  const [serverTesting, setServerTesting] = useState(false);
  const [serverFeedback, setServerFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // tinyASR download state
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<TinyAsrDownloadProgress | null>(null);
  const [tinyAsrNotice, setTinyAsrNotice] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const updateHub = (patch: Partial<AiVoiceHubConfig>) => {
    onUpdateState((prev) => {
      const current = mergeAiVoiceHubConfig(prev.settings.aiVoiceHub);
      const next: AiVoiceHubConfig = { ...current, ...patch };
      return {
        ...prev,
        settings: {
          ...prev.settings,
          aiVoiceHub: next,
        },
      };
    });
  };

  const updateTinyAsr = (
    patch: Partial<TinyAsrConfig>,
    hubPatch?: Partial<AiVoiceHubConfig>
  ) => {
    onUpdateState((prev) => {
      const current = mergeAiVoiceHubConfig(prev.settings.aiVoiceHub);
      const currentAsr = mergeTinyAsrConfig(current.tinyAsr);
      const nextAsr: TinyAsrConfig = { ...currentAsr, ...patch };
      return {
        ...prev,
        settings: {
          ...prev.settings,
          aiVoiceHub: {
            ...current,
            ...(hubPatch ?? {}),
            tinyAsr: nextAsr,
          },
        },
      };
    });
  };

  useEffect(() => {
    setActiveAiServerBaseUrl(hubCfg.serverBaseUrl, false);
    void fetchAiServerStatus(hubCfg.serverBaseUrl).then((st) => {
      if (st) {
        setServerStatus(st);
      }
    });
  }, [hubCfg.serverBaseUrl]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleSaveAndTestServer = async () => {
    setServerTesting(true);
    setServerFeedback(null);
    const result = await testAiServerConnection(serverUrlDraft);
    setServerTesting(false);
    if (!result.ok || !result.normalizedUrl) {
      setServerFeedback({
        ok: false,
        message: result.error || 'সার্ভার সংযোগ পরীক্ষা ব্যর্থ হয়েছে।',
      });
      return;
    }
    setActiveAiServerBaseUrl(result.normalizedUrl, true);
    setServerUrlDraft(result.normalizedUrl);
    updateHub({ serverBaseUrl: result.normalizedUrl });
    if (result.status) {
      setServerStatus(result.status);
    }
    setServerFeedback({
      ok: true,
      message: `সংযুক্ত হয়েছে! ফ্রি মডেল: ${result.status?.defaultModel || DEFAULT_FREE_GEMINI_MODEL}`,
    });
  };

  const handleClearServerUrl = () => {
    setActiveAiServerBaseUrl(null, true);
    setServerUrlDraft('');
    updateHub({ serverBaseUrl: '' });
    setServerFeedback({
      ok: true,
      message: 'কাস্টম সার্ভার URL মুছে ফেলা হয়েছে।',
    });
    void fetchAiServerStatus(null).then((st) => setServerStatus(st));
  };

  const handleDownloadPack = async (langId: TinyAsrLanguageId, tier: TinyAsrPackTier) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setDownloadingKey(`${langId}:${tier}`);
    setDownloadProgress({
      langId,
      tier,
      fileIndex: 1,
      totalFiles: tier === 'full' ? 4 : 3,
      currentFile: 'সংযোগ হচ্ছে...',
      bytesDownloaded: 0,
      percent: 2,
    });
    setTinyAsrNotice(null);

    const result = await downloadTinyAsrLanguagePack(
      langId,
      tier,
      (prog) => setDownloadProgress(prog),
      controller.signal
    );

    setDownloadingKey(null);
    setDownloadProgress(null);

    if (!result.ok || !result.meta) {
      setTinyAsrNotice({
        ok: false,
        message: result.error || 'tinyASR ভাষা ফাইল ডাউনলোড করা যায়নি।',
      });
      return;
    }

    onUpdateState((prev) => {
      const current = mergeAiVoiceHubConfig(prev.settings.aiVoiceHub);
      const currentAsr = mergeTinyAsrConfig(current.tinyAsr);
      const mergedMeta = recordInstalledPackTier(
        currentAsr.installedPacks[langId],
        result.meta!
      );
      const nextPacks = {
        ...currentAsr.installedPacks,
        [langId]: mergedMeta,
      };
      return {
        ...prev,
        settings: {
          ...prev.settings,
          voiceLang: langId === 'en-US' ? 'en-US' : 'bn-BD',
          aiVoiceHub: {
            ...current,
            voiceEngine: 'tinyasr_offline',
            tinyAsr: {
              ...currentAsr,
              enabled: true,
              activeLanguage: langId,
              installedPacks: nextPacks,
            },
          },
        },
      };
    });

    setTinyAsrNotice({
      ok: true,
      message: `${
        TINY_ASR_LANGUAGE_PACKS.find((p) => p.id === langId)?.nativeName ?? langId
      } (${tier === 'full' ? 'Full ONNX' : 'Fast Pack'}) ডাউনলোড সম্পন্ন হয়েছে ও অফলাইন টাইপিং চালু করা হয়েছে!`,
    });
  };

  const handleSwitchTier = (langId: TinyAsrLanguageId, targetTier: TinyAsrPackTier) => {
    const installed = tinyAsr.installedPacks[langId];
    if (!installed) {
      void handleDownloadPack(langId, targetTier);
      return;
    }
    if (!isTierDownloaded(installed, targetTier)) {
      void handleDownloadPack(langId, targetTier);
      return;
    }
    const updatedMeta = switchInstalledPackTier(installed, targetTier);
    updateTinyAsr(
      {
        enabled: true,
        activeLanguage: langId,
        installedPacks: {
          ...tinyAsr.installedPacks,
          [langId]: updatedMeta,
        },
      },
      { voiceEngine: 'tinyasr_offline' }
    );
    const label = TINY_ASR_LANGUAGE_PACKS.find((p) => p.id === langId)?.nativeName ?? langId;
    setTinyAsrNotice({
      ok: true,
      message: `${label} মডেলটি ${targetTier === 'full' ? 'Full' : 'Fast'} মোডে সুইচ করা হয়েছে।`,
    });
  };

  const handleCancelDownload = () => {
    abortRef.current?.abort();
    setDownloadingKey(null);
    setDownloadProgress(null);
  };

  const handleDeletePack = async (langId: TinyAsrLanguageId) => {
    const existing = tinyAsr.installedPacks[langId];
    await deleteTinyAsrLanguagePack(langId, existing);
    const nextPacks = { ...tinyAsr.installedPacks };
    delete nextPacks[langId];
    const remainingIds = Object.keys(nextPacks) as TinyAsrLanguageId[];
    const nextActive =
      tinyAsr.activeLanguage === langId
        ? remainingIds[0] ?? 'bn-BD'
        : tinyAsr.activeLanguage;

    updateTinyAsr({
      installedPacks: nextPacks,
      activeLanguage: nextActive,
      enabled: remainingIds.length > 0 ? tinyAsr.enabled : false,
    });
    setTinyAsrNotice({
      ok: true,
      message: `${
        TINY_ASR_LANGUAGE_PACKS.find((p) => p.id === langId)?.nativeName ?? langId
      } ভাষা ফাইল মুছে ফেলা হয়েছে।`,
    });
  };

  const totalInstalledBytes = getTotalTinyAsrBytes(tinyAsr.installedPacks);
  const installedCount = Object.keys(tinyAsr.installedPacks).length;
  const activePack = tinyAsr.installedPacks[tinyAsr.activeLanguage];

  return (
    <div data-testid="ai-voice-tab" className="space-y-5 pb-10">
      {/* Studio Header Card */}
      <div className="rounded-[26px] bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 text-white p-5 shadow-[0_10px_28px_rgba(37,99,235,0.26)] border border-blue-400/30">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/20 border border-white/35 flex items-center justify-center shrink-0">
            <Bot className="w-6 h-6 text-yellow-200" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
              AI &amp; Voice
            </h1>
            <p className="text-xs sm:text-sm text-sky-100 mt-0.5 leading-snug">
              AI সার্ভার সংযোগ এবং tinyASR অফলাইন ভয়েস টাইপিং পরিচালনা করুন
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: AI সার্ভার সংযোগ (APK / ইন্টারনেট) */}
      <section
        data-testid="hub-ai-server-section"
        className="rounded-[26px] bg-[#EDF3F8] border border-slate-200/85 p-4 sm:p-5 space-y-3 shadow-xs"
      >
        <div className="flex items-center gap-3.5 px-1">
          <div className="w-11 h-11 rounded-[15px] bg-gradient-to-br from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_rgba(13,148,136,0.28)]">
            <Server className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[16px] font-bold text-slate-900 leading-tight">
                AI সার্ভার সংযোগ (APK / ইন্টারনেট)
              </h2>
              <span
                data-testid="hub-ai-server-badge"
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  serverStatus?.ok
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {serverStatus?.ok ? 'সংযুক্ত' : 'URL প্রয়োজন'}
              </span>
            </div>
            <p className="text-[12px] text-slate-500 mt-0.5 leading-snug">
              Android APK থেকে ইন্টারনেটে AI চালাতে আপনার পাবলিশড AI Studio সার্ভার URL বসান
            </p>
          </div>
        </div>

        <div className="bg-white rounded-[22px] shadow-[0_6px_20px_rgba(15,23,42,0.05)] border border-white/90 p-4 space-y-2.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="url"
              data-testid="hub-ai-server-url-input"
              value={serverUrlDraft}
              onChange={(e) => {
                setServerUrlDraft(e.target.value);
                if (serverFeedback) setServerFeedback(null);
              }}
              placeholder="https://your-app.run.app"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className="w-full sm:flex-1 min-w-0 min-h-[42px] py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white px-3 text-[12.5px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="hub-ai-server-save-btn"
                disabled={serverTesting}
                onClick={() => void handleSaveAndTestServer()}
                className="h-10 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all whitespace-nowrap"
              >
                {serverTesting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>পরীক্ষা হচ্ছে...</span>
                  </>
                ) : (
                  <span>সেভ ও পরীক্ষা করুন</span>
                )}
              </button>
              {(hubCfg.serverBaseUrl || serverUrlDraft) && (
                <button
                  type="button"
                  data-testid="hub-ai-server-clear-btn"
                  onClick={handleClearServerUrl}
                  className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11.5px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  মুছুন
                </button>
              )}
            </div>
          </div>

          {serverFeedback && (
            <div
              data-testid="hub-ai-server-feedback"
              className={`rounded-xl px-3 py-2 text-[11.5px] font-medium leading-snug ${
                serverFeedback.ok
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border border-amber-200 text-amber-900'
              }`}
            >
              {serverFeedback.message}
            </div>
          )}

          <p className="text-[11px] text-slate-500 leading-relaxed">
            {isLocalAndroidAssetHost()
              ? 'এখানে শুধু পাবলিশড সার্ভার URL দিন — কোনো API key দিতে হবে না। একবার সেভ করলে মূল অ্যাপ ও কিবোর্ড (IME) উভয় থেকেই ইন্টারনেটে AI কাজ করবে।'
              : 'ওয়েব অ্যাপে AI সরাসরি ফ্রি প্রোভাইডার (Gemini, Groq, OpenRouter) দিয়ে স্বয়ংক্রিয়ভাবে চলছে।'}
          </p>
        </div>
      </section>

      {/* Section 2: Offline Voice Typing (tinyASR) */}
      <section
        data-testid="tinyasr-offline-section"
        className="rounded-[26px] bg-gradient-to-br from-emerald-50/85 via-teal-50/55 to-white border border-emerald-200/90 p-4 sm:p-5 space-y-4 shadow-xs"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 px-1">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-[15px] bg-gradient-to-br from-emerald-500 to-green-600 text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_rgba(16,185,129,0.28)]">
              <WifiOff className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[16px] font-bold text-slate-900 leading-tight">
                  অফলাইন ভয়েস টাইপিং (tinyASR)
                </h2>
                <span
                  data-testid="tinyasr-status-badge"
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    tinyAsr.enabled && activePack
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : installedCount > 0
                      ? 'bg-sky-50 text-sky-700 border-sky-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {tinyAsr.enabled && activePack
                    ? `চালু · ${activePack.tier === 'full' ? 'Full' : 'Fast'}`
                    : installedCount > 0
                    ? `${installedCount}টি ভাষা প্রস্তুত`
                    : 'ডাউনলোড প্রয়োজন'}
                </span>
              </div>
              <p className="text-[12px] text-slate-600 mt-0.5 leading-snug">
                ভাষা ফাইল একবার ডাউনলোড করে ইন্টারনেট ছাড়াই ভয়েস টাইপিং ব্যবহার করুন
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-emerald-800 shrink-0">
            <HardDrive className="w-3.5 h-3.5 text-emerald-600" />
            <span data-testid="tinyasr-storage-total">
              {formatBytesCompact(totalInstalledBytes)}
            </span>
          </div>
        </div>

        {/* Controls Card */}
        <div className="bg-white rounded-[22px] border border-emerald-100 p-4 shadow-[0_6px_20px_rgba(15,23,42,0.04)] divide-y divide-slate-100">
          <div className="pb-3 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0">
                <Mic className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">
                  অফলাইন tinyASR ভয়েস টাইপিং চালু করুন
                </div>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  চালু থাকলে ডাউনলোড করা ভাষা ফাইল দিয়ে ডিভাইসেই ভয়েস রিকগনিশন চলবে
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              data-testid="tinyasr-enable-toggle"
              aria-checked={tinyAsr.enabled}
              aria-label="অফলাইন tinyASR ভয়েস টাইপিং চালু করুন"
              onClick={() => {
                if (!tinyAsr.enabled && installedCount === 0) {
                  setTinyAsrNotice({
                    ok: false,
                    message: 'আগে নিচে থেকে অন্তত একটি ভাষা ফাইল ডাউনলোড করুন।',
                  });
                  return;
                }
                const nextEnabled = !tinyAsr.enabled;
                const fallbackLang =
                  tinyAsr.installedPacks[tinyAsr.activeLanguage]
                    ? tinyAsr.activeLanguage
                    : (Object.keys(tinyAsr.installedPacks)[0] as TinyAsrLanguageId | undefined) ??
                      tinyAsr.activeLanguage;
                updateTinyAsr(
                  { enabled: nextEnabled, activeLanguage: fallbackLang },
                  { voiceEngine: nextEnabled ? 'tinyasr_offline' : 'google_system' }
                );
              }}
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 cursor-pointer ${
                tinyAsr.enabled ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
            </button>
          </div>

          <div className="pt-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900">
                ইন্টারনেট না থাকলে স্বয়ংক্রিয়ভাবে অফলাইন tinyASR ব্যবহার করুন
              </div>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                অফলাইন হলে স্বয়ংক্রিয়ভাবে ডাউনলোড করা ভাষা মডেলে সুইচ করবে
              </p>
            </div>
            <button
              type="button"
              role="switch"
              data-testid="tinyasr-autofallback-toggle"
              aria-checked={tinyAsr.autoFallbackOffline}
              aria-label="ইন্টারনেট না থাকলে স্বয়ংক্রিয়ভাবে অফলাইন tinyASR ব্যবহার করুন"
              onClick={() =>
                updateTinyAsr({ autoFallbackOffline: !tinyAsr.autoFallbackOffline })
              }
              className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 cursor-pointer ${
                tinyAsr.autoFallbackOffline
                  ? 'bg-teal-600 justify-end'
                  : 'bg-slate-300 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
            </button>
          </div>
        </div>

        {/* Active Progress Banner */}
        {downloadProgress && (
          <div
            data-testid="tinyasr-download-progress"
            className="bg-white rounded-2xl border border-emerald-300 p-3.5 space-y-2 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900">
              <span className="flex items-center gap-2 min-w-0 truncate">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
                <span className="truncate">
                  {downloadProgress.currentFile} ({downloadProgress.fileIndex}/
                  {downloadProgress.totalFiles})
                </span>
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-emerald-700">
                  {downloadProgress.percent}% · {formatBytesCompact(downloadProgress.bytesDownloaded)}
                </span>
                <button
                  type="button"
                  onClick={handleCancelDownload}
                  aria-label="Cancel download"
                  className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="h-2 rounded-full bg-emerald-100 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-200"
                style={{ width: `${Math.max(4, downloadProgress.percent)}%` }}
              />
            </div>
          </div>
        )}

        {/* Notice */}
        {tinyAsrNotice && (
          <div
            data-testid="tinyasr-notice"
            className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 ${
              tinyAsrNotice.ok
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border border-amber-200 text-amber-900'
            }`}
          >
            {tinyAsrNotice.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <WifiOff className="w-4 h-4 shrink-0 text-amber-600" />
            )}
            <span>{tinyAsrNotice.message}</span>
          </div>
        )}

        {/* Language Pack Download Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid="tinyasr-pack-grid">
          {TINY_ASR_LANGUAGE_PACKS.map((pack) => {
            const installed = tinyAsr.installedPacks[pack.id];
            const isSelected = tinyAsr.activeLanguage === pack.id && Boolean(installed);
            const isDownloadingThis = downloadingKey?.startsWith(`${pack.id}:`);

            return (
              <div
                key={pack.id}
                data-testid={`tinyasr-pack-${pack.id}`}
                className={`rounded-2xl bg-white border p-3.5 flex flex-col justify-between gap-3 transition-all ${
                  isSelected
                    ? 'border-emerald-500 ring-2 ring-emerald-500/15 shadow-sm'
                    : 'border-slate-200 hover:border-emerald-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl leading-none shrink-0">{pack.flag}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {pack.nativeName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{pack.name}</div>
                    </div>
                  </div>
                  {installed && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold shrink-0">
                      {installed.tier === 'full' ? 'Full' : 'Fast'} ·{' '}
                      {formatBytesCompact(installed.bytesDownloaded)}
                    </span>
                  )}
                </div>

                <div className="text-[10.5px] text-slate-500">
                  {pack.modelName} · Fast {pack.fastSizeLabel} / Full {pack.fullSizeLabel}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {installed ? (
                    <div className="w-full space-y-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-testid={`tinyasr-use-${pack.id}`}
                          onClick={() => {
                            updateTinyAsr(
                              { activeLanguage: pack.id, enabled: true },
                              { voiceEngine: 'tinyasr_offline' }
                            );
                          }}
                          className={`flex-1 py-1.5 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-emerald-600 text-white'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isSelected ? 'সক্রিয় ভাষা' : 'সক্রিয় করুন'}</span>
                        </button>
                        <button
                          type="button"
                          data-testid={`tinyasr-delete-${pack.id}`}
                          aria-label={`Delete ${pack.name} offline pack`}
                          onClick={() => void handleDeletePack(pack.id)}
                          className="p-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Fast / Full Tier Switcher */}
                      <div
                        data-testid={`tinyasr-tier-switch-${pack.id}`}
                        className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80"
                      >
                        {(['fast', 'full'] as const).map((tierOption) => {
                          const isCurrentTier = installed.tier === tierOption;
                          const isReady = isTierDownloaded(installed, tierOption);
                          const isDownloadingTier =
                            downloadingKey === `${pack.id}:${tierOption}`;
                          return (
                            <button
                              key={tierOption}
                              type="button"
                              data-testid={`tinyasr-switch-${tierOption}-${pack.id}`}
                              disabled={Boolean(downloadingKey)}
                              onClick={() => handleSwitchTier(pack.id, tierOption)}
                              className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-50 ${
                                isCurrentTier
                                  ? tierOption === 'full'
                                    ? 'bg-slate-900 text-white shadow-xs'
                                    : 'bg-emerald-600 text-white shadow-xs'
                                  : 'bg-white/70 hover:bg-white text-slate-700'
                              }`}
                            >
                              {isDownloadingTier ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : isCurrentTier ? (
                                <Check className="w-3 h-3" />
                              ) : !isReady ? (
                                <Download className="w-3 h-3 text-teal-600" />
                              ) : null}
                              <span>
                                {tierOption === 'fast'
                                  ? 'Fast'
                                  : isReady
                                  ? 'Full'
                                  : `Full (${pack.fullSizeLabel})`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        data-testid={`tinyasr-download-fast-${pack.id}`}
                        disabled={Boolean(downloadingKey)}
                        onClick={() => void handleDownloadPack(pack.id, 'fast')}
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        {isDownloadingThis && downloadingKey?.endsWith(':fast') ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>Fast ({pack.fastSizeLabel})</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`tinyasr-download-full-${pack.id}`}
                        disabled={Boolean(downloadingKey)}
                        onClick={() => void handleDownloadPack(pack.id, 'full')}
                        className="flex-1 py-1.5 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        {isDownloadingThis && downloadingKey?.endsWith(':full') ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>Full ({pack.fullSizeLabel})</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-600 leading-relaxed px-1">
          নোট: ফাইলগুলো আপনার ডিভাইসের নিরাপদ ব্রাউজার ক্যাশে (Cache API) সংরক্ষিত থাকে। Android
          APK-তে অফলাইন ভয়েস ইঞ্জিন থাকলে এটি সরাসরি ডিভাইসে অফলাইন ট্রান্সক্রিপশন চালাবে।
        </p>
      </section>
    </div>
  );
};
