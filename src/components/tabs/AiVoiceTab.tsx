import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  KeyRound,
  Loader2,
  Play,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AI_CHAT_PROVIDERS,
  type AiChatProviderId,
  DEFAULT_FREE_GEMINI_MODEL,
  getChatProviderMeta,
} from '../../shared/aiPrompts';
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
import { TalGolState } from '../../types/keyboard';

interface AiVoiceTabProps {
  state: TalGolState;
  onUpdateState: (updater: (prev: TalGolState) => TalGolState) => void;
}

const PROVIDER_DISPLAY_META: Record<
  AiChatProviderId,
  { dropdownLabel: string; envVarName: string; portalName: string; portalSteps: string }
> = {
  gemini: {
    dropdownLabel: 'Google Gemini (ফ্রি)',
    envVarName: 'GEMINI_API_KEY',
    portalName: 'Google AI Studio',
    portalSteps:
      'Google AI Studio থেকে ফ্রি API Key তৈরি করে আপনার সার্ভারের Secrets / Environment Variables-এ GEMINI_API_KEY নামে সেভ করুন।',
  },
  groq: {
    dropdownLabel: 'Groq Cloud (ফ্রি)',
    envVarName: 'GROQ_API_KEY',
    portalName: 'Groq Console',
    portalSteps:
      'Groq Console থেকে ফ্রি API Key নিয়ে আপনার সার্ভারের Secrets / Environment Variables-এ GROQ_API_KEY নামে সেভ করুন।',
  },
  openrouter: {
    dropdownLabel: 'OpenRouter (ফ্রি)',
    envVarName: 'OPENROUTER_API_KEY',
    portalName: 'OpenRouter.ai',
    portalSteps:
      'OpenRouter.ai থেকে API Key তৈরি করে আপনার সার্ভারের Secrets / Environment Variables-এ OPENROUTER_API_KEY নামে সেভ করুন। এখানে ফ্রি ও পেইড উভয় মডেলই পাওয়া যায়।',
  },
  chatgpt: {
    dropdownLabel: 'OpenAI (ChatGPT) · বিলিং প্রয়োজন',
    envVarName: 'OPENAI_API_KEY',
    portalName: 'OpenAI Platform',
    portalSteps:
      'OpenAI Platform থেকে API Key নিয়ে আপনার সার্ভারের Secrets / Environment Variables-এ OPENAI_API_KEY নামে সেভ করুন। API ব্যবহারে বিলিং/ক্রেডিট ব্যালেন্স প্রয়োজন।',
  },
  deepseek: {
    dropdownLabel: 'DeepSeek · বিলিং প্রয়োজন',
    envVarName: 'DEEPSEEK_API_KEY',
    portalName: 'DeepSeek Platform',
    portalSteps:
      'DeepSeek Platform থেকে API Key তৈরি করে আপনার সার্ভারের Secrets / Environment Variables-এ DEEPSEEK_API_KEY নামে সেভ করুন। API ব্যবহারে বিলিং/ক্রেডিট ব্যালেন্স প্রয়োজন।',
  },
};

export const AiVoiceTab: React.FC<AiVoiceTabProps> = ({ state, onUpdateState }) => {
  const hubCfg: ResolvedAiVoiceHubConfig = useMemo(
    () => mergeAiVoiceHubConfig(state.settings.aiVoiceHub),
    [state.settings.aiVoiceHub]
  );

  // Server connection state (moved from Desk Buddy → AiVoiceHubPanel)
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

  // Collapsible provider/model/server-key panel (HIDDEN by default per user request)
  const [showProviderSection, setShowProviderSection] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<AiChatProviderId>(
    hubCfg.defaultChatProvider
  );
  const [selectedModel, setSelectedModel] = useState<string>(
    hubCfg.defaultChatModel || getChatProviderMeta(hubCfg.defaultChatProvider).defaultModel
  );
  const [showKeyGuide, setShowKeyGuide] = useState(false);
  const [discoveringModels, setDiscoveringModels] = useState(false);
  const [discoveredModelsMap, setDiscoveredModelsMap] = useState<
    Partial<Record<AiChatProviderId, string[]>>
  >({});
  const [modelNotice, setModelNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const [testingProvider, setTestingProvider] = useState(false);
  const [providerTestResult, setProviderTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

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

  useEffect(() => {
    setSelectedProvider(hubCfg.defaultChatProvider);
    setSelectedModel(
      hubCfg.defaultChatModel || getChatProviderMeta(hubCfg.defaultChatProvider).defaultModel
    );
  }, [hubCfg.defaultChatProvider, hubCfg.defaultChatModel]);

  useEffect(() => {
    setActiveAiServerBaseUrl(hubCfg.serverBaseUrl, false);
    void fetchAiServerStatus(hubCfg.serverBaseUrl).then((st) => {
      if (st) {
        setServerStatus(st);
        const liveMap: Partial<Record<AiChatProviderId, string[]>> = {};
        for (const p of AI_CHAT_PROVIDERS) {
          const models = st.providers?.[p.id]?.models;
          if (Array.isArray(models) && models.length > 0) {
            liveMap[p.id] = models;
          }
        }
        setDiscoveredModelsMap(liveMap);
      }
    });
  }, [hubCfg.serverBaseUrl]);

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

  const providerMeta = getChatProviderMeta(selectedProvider);
  const displayMeta = PROVIDER_DISPLAY_META[selectedProvider];
  const providerAvailability = serverStatus?.providers?.[selectedProvider];
  const isProviderConfiguredOnServer = Boolean(providerAvailability?.available);

  const chipModels = useMemo(() => {
    const fromServer = discoveredModelsMap[selectedProvider];
    const base = fromServer && fromServer.length > 0 ? fromServer : providerMeta.availableModels;
    return Array.from(new Set(base)).slice(0, 6);
  }, [discoveredModelsMap, providerMeta.availableModels, selectedProvider]);

  const handleProviderChange = (nextProvider: AiChatProviderId) => {
    setSelectedProvider(nextProvider);
    const serverModels = discoveredModelsMap[nextProvider];
    const meta = getChatProviderMeta(nextProvider);
    const nextModel =
      serverModels && serverModels.length > 0 ? serverModels[0] : meta.defaultModel;
    setSelectedModel(nextModel);
    setProviderTestResult(null);
    setModelNotice(null);
    setSaveFeedback(null);
  };

  const handleDiscoverOnlineModels = async () => {
    setDiscoveringModels(true);
    setModelNotice(null);
    const baseToUse = serverUrlDraft.trim() || hubCfg.serverBaseUrl || null;
    const status = await fetchAiServerStatus(baseToUse, true);
    setDiscoveringModels(false);
    if (!status) {
      setModelNotice({
        ok: false,
        message: 'সার্ভার থেকে মডেল তালিকা আনা যায়নি। সার্ভার সংযোগ পরীক্ষা করুন।',
      });
      return;
    }
    setServerStatus(status);
    const nextMap: Partial<Record<AiChatProviderId, string[]>> = {};
    for (const p of AI_CHAT_PROVIDERS) {
      const models = status.providers?.[p.id]?.models;
      if (Array.isArray(models) && models.length > 0) {
        nextMap[p.id] = models;
      }
    }
    setDiscoveredModelsMap(nextMap);
    const found = nextMap[selectedProvider] ?? getChatProviderMeta(selectedProvider).availableModels;
    if (found.length > 0 && !found.includes(selectedModel)) {
      setSelectedModel(found[0]);
    }
    setModelNotice({
      ok: true,
      message: `${displayMeta.dropdownLabel}-এর জন্য ${found.length}টি মডেল পাওয়া গেছে।`,
    });
  };

  const handleTestProviderConnection = async () => {
    setTestingProvider(true);
    setProviderTestResult(null);
    setSaveFeedback(null);

    const candidateUrl = serverUrlDraft.trim() || hubCfg.serverBaseUrl || '';
    let status: AiServerStatus | null = null;

    if (candidateUrl) {
      const tested = await testAiServerConnection(candidateUrl);
      if (!tested.ok || !tested.status) {
        setTestingProvider(false);
        setProviderTestResult({
          ok: false,
          message: tested.error || 'AI সার্ভারের সাথে সংযোগ করা যায়নি।',
        });
        return;
      }
      status = tested.status;
    } else {
      status = await fetchAiServerStatus(null);
    }

    setTestingProvider(false);
    if (!status) {
      setProviderTestResult({
        ok: false,
        message: isLocalAndroidAssetHost()
          ? 'আগে উপরে "AI সার্ভার সংযোগ"-এ পাবলিশড HTTPS সার্ভার URL সেভ করুন।'
          : 'AI সার্ভারের স্ট্যাটাস পাওয়া যায়নি। ইন্টারনেট ও সার্ভার চালু আছে কিনা দেখুন।',
      });
      return;
    }

    setServerStatus(status);
    const pStatus = status.providers?.[selectedProvider];
    if (pStatus?.available) {
      setProviderTestResult({
        ok: true,
        message: `${displayMeta.dropdownLabel} সংযুক্ত ও প্রস্তুত! সক্রিয় মডেল: ${
          selectedModel.trim() || pStatus.defaultModel
        }`,
      });
    } else {
      setProviderTestResult({
        ok: false,
        message: `${displayMeta.dropdownLabel}-এর API key (${displayMeta.envVarName}) সার্ভারে এখনো সেট করা নেই।`,
      });
    }
  };

  const handleSaveProviderSettings = () => {
    const cleanModel = selectedModel.trim() || providerMeta.defaultModel;
    const nextEnabled = hubCfg.enabledChatProviders.includes(selectedProvider)
      ? hubCfg.enabledChatProviders
      : [...hubCfg.enabledChatProviders, selectedProvider];

    updateHub({
      defaultChatProvider: selectedProvider,
      defaultChatModel: cleanModel,
      enabledChatProviders: nextEnabled,
    });
    setSelectedModel(cleanModel);
    setSaveFeedback(
      `${displayMeta.dropdownLabel} (${cleanModel}) ডিফল্ট হিসেবে সংরক্ষিত হয়েছে।`
    );
    window.setTimeout(() => setSaveFeedback(null), 3500);
  };

  return (
    <div data-testid="ai-voice-tab" className="space-y-5">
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
              ইন্টারনেট AI সার্ভার সংযোগ এবং ডিফল্ট প্রোভাইডার ও মডেল পরিচালনা করুন
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: AI সার্ভার সংযোগ (APK / ইন্টারনেট) — moved from Desk Buddy */}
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
              : 'ওয়েব অ্যাপে AI সরাসরি কাজ করছে। আপনার Android APK-তে এই ওয়েব অ্যাপটি Publish করে পাওয়া HTTPS URL-টি এখানে বসালেই ইন্টারনেটের মাধ্যমে সব AI ফিচার চলবে।'}
          </p>
        </div>
      </section>

      {/* Section 2: Collapsible Provider, Server API Key Status & Model Setup (Hidden by Default) */}
      <section className="scroll-mt-16 rounded-[26px] bg-[#EDF3F8] border border-slate-200/85 overflow-hidden shadow-xs">
        <button
          type="button"
          data-testid="ai-provider-section-toggle"
          aria-expanded={showProviderSection}
          onClick={() => setShowProviderSection((v) => !v)}
          className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-white/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-[15px] bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_rgba(37,99,235,0.25)]">
              <KeyRound className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[14px] sm:text-[15.5px] font-bold text-slate-900 leading-tight">
                প্রোভাইডার, API কি ও মডেল সেটিংস
              </h2>
              <p className="text-[12px] text-slate-500 mt-0.5 truncate">
                ডিফল্ট: {PROVIDER_DISPLAY_META[hubCfg.defaultChatProvider].dropdownLabel} ·{' '}
                {hubCfg.defaultChatModel}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-blue-200 text-blue-700 text-[12px] font-bold shrink-0 shadow-2xs">
            <span>{showProviderSection ? 'লুকান' : 'দেখুন'}</span>
            {showProviderSection ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        {showProviderSection && (
          <div
            data-testid="ai-provider-collapsible-body"
            className="px-3.5 sm:px-5 pb-5 pt-1 space-y-3.5"
          >
            {/* Card 1: প্রোভাইডার নির্বাচন করুন */}
            <div className="bg-white rounded-[22px] p-4 shadow-[0_6px_20px_rgba(15,23,42,0.05)] border border-white/95 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <Cloud className="w-5 h-5" />
                </div>
                <h3 className="text-[15.5px] font-bold text-slate-900">
                  প্রোভাইডার নির্বাচন করুন
                </h3>
              </div>

              <div className="relative">
                <select
                  data-testid="ai-voice-provider-select"
                  value={selectedProvider}
                  onChange={(e) => handleProviderChange(e.target.value as AiChatProviderId)}
                  className="w-full appearance-none rounded-2xl border-2 border-blue-200 bg-slate-50/70 hover:border-blue-300 focus:border-blue-500 focus:bg-white px-4 py-3 pr-10 text-[15px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-colors cursor-pointer"
                >
                  {AI_CHAT_PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {PROVIDER_DISPLAY_META[p.id].dropdownLabel}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-5 h-5 text-blue-600 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Card 2: এপিআই কি (API Key) — Secure Server Status Only (No raw key input!) */}
            <div className="bg-white rounded-[22px] p-4 shadow-[0_6px_20px_rgba(15,23,42,0.05)] border border-white/95 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <h3 className="text-[15.5px] font-bold text-slate-900 truncate">
                    এপিআই কি (API Key)
                  </h3>
                </div>

                <button
                  type="button"
                  data-testid="ai-voice-key-guide-btn"
                  onClick={() => setShowKeyGuide((v) => !v)}
                  className="px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 border border-blue-200/80 text-blue-600 text-[12px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  কি কীভাবে পাবেন?
                </button>
              </div>

              {/* Secure Server Key Status Box (NO raw API key input field for security) */}
              <div
                data-testid="ai-voice-key-status-box"
                className={`rounded-2xl border p-3.5 flex items-start gap-3 ${
                  isProviderConfiguredOnServer
                    ? 'bg-emerald-50/75 border-emerald-200'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <ShieldCheck
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    isProviderConfiguredOnServer ? 'text-emerald-600' : 'text-slate-500'
                  }`}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-bold text-slate-900">
                      {isProviderConfiguredOnServer
                        ? 'সার্ভারে API Key সেট করা আছে'
                        : 'সার্ভারে API Key এখনো সেট করা নেই'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10.5px] font-mono font-bold text-slate-700">
                      {displayMeta.envVarName}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-slate-600 leading-relaxed">
                    নিরাপত্তার জন্য অ্যাপ বা APK-এর ভেতরে সরাসরি API Key পেস্ট/সংরক্ষণ করা হয় না। কী
                    সর্বদা নিরাপদ সার্ভার Environment-এ থাকে।
                  </p>
                  {!providerMeta.freeTier && (
                    <p
                      data-testid="ai-voice-billing-note"
                      className="text-[11.5px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5 leading-snug"
                    >
                      এই প্রোভাইডারটি ব্যবহারে ক্রেডিট/বিলিং ব্যালেন্স প্রয়োজন। বিলিং ছাড়া ফ্রি ব্যবহার
                      করতে Google Gemini, Groq Cloud বা OpenRouter নির্বাচন করুন।
                    </p>
                  )}
                </div>
              </div>

              {showKeyGuide && (
                <div
                  data-testid="ai-voice-key-guide-panel"
                  className="rounded-2xl bg-blue-50/80 border border-blue-200 p-3.5 text-[12px] text-slate-800 space-y-1.5 leading-relaxed"
                >
                  <div className="font-bold text-blue-900">
                    {displayMeta.dropdownLabel} ({displayMeta.portalName})
                  </div>
                  <p>{displayMeta.portalSteps}</p>
                  <p className="text-[11px] text-blue-800/85">
                    সার্ভারে সেট করার পর নিচের “কানেকশন টেস্ট করুন” বাটনে ক্লিক করে যাচাই করে নিন।
                  </p>
                </div>
              )}
            </div>

            {/* Card 3: মডেল নির্বাচন */}
            <div className="bg-white rounded-[22px] p-4 shadow-[0_6px_20px_rgba(15,23,42,0.05)] border border-white/95 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-5 h-5" />
                  </div>
                  <h3 className="text-[15.5px] font-bold text-slate-900 truncate">
                    মডেল নির্বাচন
                  </h3>
                </div>

                <button
                  type="button"
                  data-testid="ai-voice-find-models-btn"
                  disabled={discoveringModels}
                  onClick={() => void handleDiscoverOnlineModels()}
                  className="px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 disabled:opacity-60 border border-blue-200/80 text-blue-600 text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${discoveringModels ? 'animate-spin' : ''}`}
                  />
                  <span>অনলাইন মডেল খুঁজুন</span>
                </button>
              </div>

              {/* Quick-select model chips matching screenshot style */}
              <div className="flex flex-wrap items-center gap-2">
                {chipModels.map((modelName) => {
                  const active = selectedModel === modelName;
                  return (
                    <button
                      key={modelName}
                      type="button"
                      data-testid={`ai-voice-model-chip-${modelName}`}
                      onClick={() => {
                        setSelectedModel(modelName);
                        setSaveFeedback(null);
                      }}
                      className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white shadow-[0_3px_10px_rgba(37,99,235,0.28)]'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      {modelName}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                data-testid="ai-voice-model-input"
                value={selectedModel}
                onChange={(e) => {
                  setSelectedModel(e.target.value);
                  setSaveFeedback(null);
                }}
                placeholder={providerMeta.defaultModel}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 focus:bg-white px-4 py-3 text-[14.5px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
              />

              {modelNotice && (
                <div
                  data-testid="ai-voice-model-notice"
                  className={`rounded-xl px-3 py-2 text-[11.5px] font-medium ${
                    modelNotice.ok
                      ? 'bg-blue-50 border border-blue-200 text-blue-800'
                      : 'bg-amber-50 border border-amber-200 text-amber-900'
                  }`}
                >
                  {modelNotice.message}
                </div>
              )}
            </div>

            {/* Card 4: কানেকশন টেস্ট করুন */}
            <div className="bg-white rounded-[22px] p-4 shadow-[0_6px_20px_rgba(15,23,42,0.05)] border border-white/95 space-y-2.5">
              <button
                type="button"
                data-testid="ai-voice-test-connection-btn"
                disabled={testingProvider}
                onClick={() => void handleTestProviderConnection()}
                className="w-full h-12 rounded-full bg-slate-200/80 hover:bg-slate-200 active:scale-[0.99] disabled:opacity-60 text-slate-700 font-bold text-[14.5px] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {testingProvider ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                    <span>কানেকশন পরীক্ষা হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>কানেকশন টেস্ট করুন</span>
                  </>
                )}
              </button>

              {providerTestResult && (
                <div
                  data-testid="ai-voice-test-result"
                  className={`rounded-xl px-3.5 py-2.5 text-[12px] font-medium leading-snug ${
                    providerTestResult.ok
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border border-amber-200 text-amber-900'
                  }`}
                >
                  {providerTestResult.message}
                </div>
              )}
            </div>

            {/* Bottom Green Save CTA matching screenshot */}
            <div className="pt-1 space-y-2">
              <button
                type="button"
                data-testid="ai-voice-save-btn"
                onClick={handleSaveProviderSettings}
                className="w-full h-13 rounded-full bg-[#10A352] hover:bg-[#0D8F47] active:scale-[0.99] text-white font-bold text-[15.5px] shadow-[0_8px_20px_rgba(16,163,82,0.28)] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Save className="w-4.5 h-4.5" />
                <span>সংরক্ষণ করুন</span>
              </button>

              {saveFeedback && (
                <div
                  data-testid="ai-voice-save-feedback"
                  className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-[12px] font-semibold text-emerald-800 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>{saveFeedback}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
