export type AiToolDialogId =
  | 'correction'
  | 'spelling'
  | 'rewrite'
  | 'translate'
  | 'summarize'
  | 'paraphrase';

export type AiReplyToneId =
  | 'Friendly'
  | 'Professional'
  | 'Formal'
  | 'Casual'
  | 'Funny'
  | 'Emotional'
  | 'Confident'
  | 'Polite';

export type AiChatProviderId = 'gemini' | 'groq' | 'openrouter' | 'chatgpt' | 'deepseek';

export type AiActionKind = AiToolDialogId | 'reply';

export interface AiToolDialogMeta {
  id: AiToolDialogId;
  buttonLabel: string;
  dialogTitle: string;
  subtitle: string;
  headerGradient: string;
  borderColor: string;
  ringColor: string;
  softBg: string;
  gogoGradient: string;
  placeholder: string;
}

export interface AiReplyToneMeta {
  id: AiReplyToneId;
  label: string;
  dialogTitle: string;
  headerGradient: string;
  borderColor: string;
  ringColor: string;
  softBg: string;
  gogoGradient: string;
  tileGradient: string;
  tileShadow: string;
}

export interface AiChatProviderMeta {
  id: AiChatProviderId;
  name: string;
  shortName: string;
  description: string;
  freeTier: boolean;
  defaultModel: string;
  availableModels: string[];
  accentColor: string;
  gradient: string;
}

export const FREE_GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-helium'] as const;
export type FreeGeminiModel = (typeof FREE_GEMINI_MODELS)[number];
export const DEFAULT_FREE_GEMINI_MODEL: FreeGeminiModel = 'gemini-3.5-flash-lite';

export const AI_TOOL_DIALOGS: AiToolDialogMeta[] = [
  {
    id: 'correction',
    buttonLabel: 'Correction',
    dialogTitle: 'Correction Ai',
    subtitle: 'ব্যাকরণ ও বাক্য শুদ্ধ করুন',
    headerGradient: 'from-emerald-600 via-teal-600 to-emerald-500',
    borderColor: 'border-emerald-400/80',
    ringColor: 'focus:ring-emerald-500/25 focus:border-emerald-600',
    softBg: 'from-emerald-50/45 to-white',
    gogoGradient: 'from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700',
    placeholder: 'যে লেখার grammar ঠিক করতে চান তা লিখুন...',
  },
  {
    id: 'spelling',
    buttonLabel: 'Spelling',
    dialogTitle: 'Spelling Ai',
    subtitle: 'বানান ভুল সংশোধন করুন',
    headerGradient: 'from-sky-600 via-cyan-600 to-sky-500',
    borderColor: 'border-sky-400/80',
    ringColor: 'focus:ring-sky-500/25 focus:border-sky-600',
    softBg: 'from-sky-50/45 to-white',
    gogoGradient: 'from-sky-600 to-cyan-600 hover:from-sky-700 hover:to-cyan-700',
    placeholder: 'যে লেখার spelling ঠিক করতে চান তা লিখুন...',
  },
  {
    id: 'rewrite',
    buttonLabel: 'Rewrite',
    dialogTitle: 'Rewrite Ai',
    subtitle: 'আরো সুন্দর ও মানসম্মত করুন',
    headerGradient: 'from-indigo-600 via-violet-600 to-indigo-500',
    borderColor: 'border-indigo-400/80',
    ringColor: 'focus:ring-indigo-500/25 focus:border-indigo-600',
    softBg: 'from-indigo-50/45 to-white',
    gogoGradient: 'from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700',
    placeholder: 'যে লেখাটি নতুন করে সাজিয়ে লিখতে চান...',
  },
  {
    id: 'translate',
    buttonLabel: 'Translate',
    dialogTitle: 'Translator Ai',
    subtitle: 'বাংলা ↔ English অনুবাদ করুন',
    headerGradient: 'from-blue-600 via-indigo-600 to-blue-500',
    borderColor: 'border-blue-400/80',
    ringColor: 'focus:ring-blue-500/25 focus:border-blue-600',
    softBg: 'from-blue-50/45 to-white',
    gogoGradient: 'from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700',
    placeholder: 'বাংলা বা English লেখা লিখুন...',
  },
  {
    id: 'summarize',
    buttonLabel: 'Summarize',
    dialogTitle: 'Summarize Ai',
    subtitle: 'মূল কথা সংক্ষেপে তৈরি করুন',
    headerGradient: 'from-amber-600 via-orange-500 to-amber-500',
    borderColor: 'border-amber-400/80',
    ringColor: 'focus:ring-amber-500/25 focus:border-amber-600',
    softBg: 'from-amber-50/45 to-white',
    gogoGradient: 'from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700',
    placeholder: 'সংক্ষিপ্ত করার জন্য লেখা লিখুন...',
  },
  {
    id: 'paraphrase',
    buttonLabel: 'Paraphrase',
    dialogTitle: 'Paraphrase Ai',
    subtitle: 'ভিন্নভাবে সুন্দর করে লিখুন',
    headerGradient: 'from-fuchsia-600 via-purple-600 to-fuchsia-500',
    borderColor: 'border-fuchsia-400/80',
    ringColor: 'focus:ring-fuchsia-500/25 focus:border-fuchsia-600',
    softBg: 'from-fuchsia-50/45 to-white',
    gogoGradient: 'from-fuchsia-600 to-purple-600 hover:from-fuchsia-700 hover:to-purple-700',
    placeholder: 'ভিন্নভাবে প্রকাশ করার জন্য লেখা লিখুন...',
  },
];

export const AI_REPLY_TONES: AiReplyToneMeta[] = [
  {
    id: 'Friendly',
    label: 'Friendly',
    dialogTitle: 'Friendly Reply Ai',
    headerGradient: 'from-emerald-500 via-teal-500 to-cyan-500',
    borderColor: 'border-emerald-400/80',
    ringColor: 'focus:ring-emerald-500/25 focus:border-emerald-600',
    softBg: 'from-emerald-50/45 to-white',
    gogoGradient: 'from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700',
    tileGradient: 'from-emerald-500 to-teal-600',
    tileShadow: 'shadow-emerald-500/25',
  },
  {
    id: 'Professional',
    label: 'Professional',
    dialogTitle: 'Professional Reply Ai',
    headerGradient: 'from-slate-700 via-blue-700 to-slate-600',
    borderColor: 'border-blue-400/80',
    ringColor: 'focus:ring-blue-500/25 focus:border-blue-600',
    softBg: 'from-slate-50/80 to-white',
    gogoGradient: 'from-slate-800 to-blue-700 hover:from-slate-900 hover:to-blue-800',
    tileGradient: 'from-slate-700 to-blue-700',
    tileShadow: 'shadow-blue-600/25',
  },
  {
    id: 'Formal',
    label: 'Formal',
    dialogTitle: 'Formal Reply Ai',
    headerGradient: 'from-indigo-700 via-indigo-600 to-violet-600',
    borderColor: 'border-indigo-400/80',
    ringColor: 'focus:ring-indigo-500/25 focus:border-indigo-600',
    softBg: 'from-indigo-50/45 to-white',
    gogoGradient: 'from-indigo-700 to-violet-600 hover:from-indigo-800 hover:to-violet-700',
    tileGradient: 'from-indigo-600 to-violet-700',
    tileShadow: 'shadow-indigo-500/25',
  },
  {
    id: 'Casual',
    label: 'Casual',
    dialogTitle: 'Casual Reply Ai',
    headerGradient: 'from-sky-500 via-cyan-500 to-teal-500',
    borderColor: 'border-sky-400/80',
    ringColor: 'focus:ring-sky-500/25 focus:border-sky-600',
    softBg: 'from-sky-50/45 to-white',
    gogoGradient: 'from-sky-600 to-cyan-600 hover:from-sky-700 hover:to-cyan-700',
    tileGradient: 'from-sky-500 to-cyan-600',
    tileShadow: 'shadow-sky-500/25',
  },
  {
    id: 'Funny',
    label: 'Funny',
    dialogTitle: 'Funny Reply Ai',
    headerGradient: 'from-amber-500 via-orange-500 to-yellow-500',
    borderColor: 'border-amber-400/80',
    ringColor: 'focus:ring-amber-500/25 focus:border-amber-600',
    softBg: 'from-amber-50/45 to-white',
    gogoGradient: 'from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700',
    tileGradient: 'from-amber-500 to-orange-500',
    tileShadow: 'shadow-amber-500/25',
  },
  {
    id: 'Emotional',
    label: 'Emotional',
    dialogTitle: 'Emotional Reply Ai',
    headerGradient: 'from-rose-500 via-pink-500 to-rose-600',
    borderColor: 'border-rose-400/80',
    ringColor: 'focus:ring-rose-500/25 focus:border-rose-600',
    softBg: 'from-rose-50/45 to-white',
    gogoGradient: 'from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700',
    tileGradient: 'from-rose-500 to-pink-600',
    tileShadow: 'shadow-rose-500/25',
  },
  {
    id: 'Confident',
    label: 'Confident',
    dialogTitle: 'Confident Reply Ai',
    headerGradient: 'from-purple-600 via-fuchsia-600 to-indigo-600',
    borderColor: 'border-purple-400/80',
    ringColor: 'focus:ring-purple-500/25 focus:border-purple-600',
    softBg: 'from-purple-50/45 to-white',
    gogoGradient: 'from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700',
    tileGradient: 'from-purple-600 to-fuchsia-600',
    tileShadow: 'shadow-purple-500/25',
  },
  {
    id: 'Polite',
    label: 'Polite',
    dialogTitle: 'Polite Reply Ai',
    headerGradient: 'from-teal-600 via-emerald-600 to-cyan-600',
    borderColor: 'border-teal-400/80',
    ringColor: 'focus:ring-teal-500/25 focus:border-teal-600',
    softBg: 'from-teal-50/45 to-white',
    gogoGradient: 'from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700',
    tileGradient: 'from-teal-500 to-emerald-600',
    tileShadow: 'shadow-teal-500/25',
  },
];

export const AI_CHAT_PROVIDERS: AiChatProviderMeta[] = [
  {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    description: 'ফ্রি-টিয়ার Google Gemini (টেক্সট, বাংলা/English, ফাইল বিশ্লেষণ)',
    freeTier: true,
    defaultModel: 'gemini-3.5-flash-lite',
    availableModels: ['gemini-3.5-flash-lite', 'gemini-helium'],
    accentColor: '#2563EB',
    gradient: 'from-blue-600 via-indigo-500 to-cyan-500',
  },
  {
    id: 'groq',
    name: 'Groq Cloud',
    shortName: 'Groq',
    description: 'Groq অতি দ্রুত LLM (সার্ভারে GROQ_API_KEY সেট থাকলে সক্রিয়)',
    freeTier: true,
    defaultModel: 'openai/gpt-oss-120b',
    availableModels: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'],
    accentColor: '#EA580C',
    gradient: 'from-orange-500 to-red-600',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    shortName: 'Router',
    description: 'OpenRouter মাল্টি-মডেল রাউটার (সার্ভারে OPENROUTER_API_KEY সেট থাকলে সক্রিয়)',
    freeTier: true,
    defaultModel: 'openrouter/free',
    availableModels: [
      'openrouter/free',
      'openrouter/auto',
      'nvidia/nemotron-3.5-lightning:free',
    ],
    accentColor: '#0F766E',
    gradient: 'from-teal-600 to-cyan-700',
  },
  {
    id: 'chatgpt',
    name: 'OpenAI (ChatGPT)',
    shortName: 'ChatGPT',
    description: 'OpenAI GPT মডেল (সার্ভারে OPENAI_API_KEY সেট থাকলে সক্রিয়)',
    freeTier: false,
    defaultModel: 'gpt-4o-mini',
    availableModels: ['gpt-4o-mini', 'gpt-4.1-mini'],
    accentColor: '#10A37F',
    gradient: 'from-emerald-600 to-teal-600',
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    shortName: 'DeepSeek',
    description: 'DeepSeek Chat ও Reasoner (সার্ভারে DEEPSEEK_API_KEY সেট থাকলে সক্রিয়)',
    freeTier: false,
    defaultModel: 'deepseek-chat',
    availableModels: ['deepseek-chat', 'deepseek-reasoner'],
    accentColor: '#4F46E5',
    gradient: 'from-indigo-600 to-blue-700',
  },
];

export function getToolDialogMeta(id: AiToolDialogId): AiToolDialogMeta {
  return AI_TOOL_DIALOGS.find((item) => item.id === id) ?? AI_TOOL_DIALOGS[0];
}

export function getReplyToneMeta(tone: AiReplyToneId): AiReplyToneMeta {
  return AI_REPLY_TONES.find((item) => item.id === tone) ?? AI_REPLY_TONES[0];
}

export function getChatProviderMeta(id: AiChatProviderId): AiChatProviderMeta {
  return AI_CHAT_PROVIDERS.find((p) => p.id === id) ?? AI_CHAT_PROVIDERS[0];
}

export function isFreeGeminiModel(model?: string): model is FreeGeminiModel {
  return model === 'gemini-helium' || model === 'gemini-3.5-flash-lite';
}

export function sanitizeFreeGeminiModel(model?: string): FreeGeminiModel {
  return isFreeGeminiModel(model) ? model : DEFAULT_FREE_GEMINI_MODEL;
}

export function hasBengaliScript(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

export function buildAiActionSystemInstruction(
  action: AiActionKind,
  tone: AiReplyToneId = 'Friendly'
): string {
  const outputRule =
    'Return ONLY the final text result itself. Do not add quotes, prefixes, labels, explanations, or markdown formatting.';

  switch (action) {
    case 'correction':
      return `You are an expert grammar editor for both Bengali and English. Fix all grammar, verb tense, word order, punctuation, and sentence structure errors while preserving the exact original meaning and language. ${outputRule}`;
    case 'spelling':
      return `You are an expert spelling proofreader for both Bengali and English. Correct only spelling errors, typos, missing/wrong Bengali kar/juktoborno/matra, and broken words while preserving the exact original wording, meaning, and language. ${outputRule}`;
    case 'rewrite':
      return `You are a master editor for Bengali and English. Rewrite the input text so it reads much clearer, smoother, more polished, and higher quality while keeping the original intent and language intact. ${outputRule}`;
    case 'translate':
      return `You are a bilingual Bengali-English translator. If the input text is predominantly in Bengali, translate it naturally into English. If the input text is predominantly in English (or Banglish/Latin script), translate it naturally into fluent Bengali. ${outputRule}`;
    case 'summarize':
      return `You are a concise summarization assistant for Bengali and English. Summarize the input text into a clear, accurate, brief summary in the same language as the input. ${outputRule}`;
    case 'paraphrase':
      return `You are a creative paraphrasing assistant for Bengali and English. Express the exact same meaning using noticeably different wording and sentence structure in the same language as the input. ${outputRule}`;
    case 'reply':
      return `You are a smart reply assistant for Bengali and English. Given the user's message/draft, craft or rewrite a natural, ready-to-send reply in a ${tone} tone. Match the language of the input (Bengali if Bengali, English if English). ${outputRule}`;
  }
}

export type GeminiAttachmentBlockType = 'image' | 'document' | 'audio' | 'text';

export interface AttachmentValidationResult {
  ok: boolean;
  blockType?: GeminiAttachmentBlockType;
  error?: string;
}

export const MAX_CHAT_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

export function validateChatFileUpload(
  mimeType: string,
  sizeBytes: number
): AttachmentValidationResult {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return { ok: false, error: 'ফাইলটি ফাঁকা বা পড়া যায়নি।' };
  }
  if (sizeBytes > MAX_CHAT_UPLOAD_BYTES) {
    return { ok: false, error: 'সর্বোচ্চ 8 MB সাইজের ফাইল আপলোড করা যাবে।' };
  }
  const mt = (mimeType || '').toLowerCase().trim();
  if (mt.startsWith('image/')) {
    return { ok: true, blockType: 'image' };
  }
  if (mt === 'application/pdf') {
    return { ok: true, blockType: 'document' };
  }
  if (mt.startsWith('audio/')) {
    return { ok: true, blockType: 'audio' };
  }
  if (
    mt.startsWith('text/') ||
    mt === 'application/json' ||
    mt === 'application/xml' ||
    mt === 'application/javascript'
  ) {
    return { ok: true, blockType: 'text' };
  }
  return {
    ok: false,
    error: 'এই ফাইল ফরম্যাটটি সাপোর্টেড নয়। ছবি, PDF, অডিও অথবা টেক্সট ফাইল দিন।',
  };
}
