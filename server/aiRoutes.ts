import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import type { IncomingMessage, ServerResponse } from 'http';
import {
  AI_CHAT_PROVIDERS,
  buildAiActionSystemInstruction,
  DEFAULT_FREE_GEMINI_MODEL,
  FREE_GEMINI_MODELS,
  getChatProviderMeta,
  sanitizeFreeGeminiModel,
  validateChatFileUpload,
  type AiActionKind,
  type AiChatProviderId,
  type AiReplyToneId,
} from '../src/shared/aiPrompts.ts';

let cachedGeminiClient: GoogleGenAI | null = null;
let cachedGeminiKey: string | undefined;
let geminiHeliumCooldownUntil = 0;

function isRateLimitError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err || '');
  return /RESOURCE_EXHAUSTED|Rate limit|quota|429/i.test(raw);
}

async function runFreeGeminiInteraction(opts: {
  ai: GoogleGenAI;
  preferredModel: string;
  input: unknown;
  systemInstruction: string;
}): Promise<{ output: string; model: string }> {
  const primaryModel =
    opts.preferredModel === 'gemini-helium' && Date.now() < geminiHeliumCooldownUntil
      ? 'gemini-3.5-flash-lite'
      : opts.preferredModel;

  const callModel = async (targetModel: string) =>
    retryOnceOnTransient(() =>
      opts.ai.interactions.create({
        model: targetModel,
        input: opts.input as never,
        system_instruction: opts.systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      })
    );

  try {
    const interaction = await callModel(primaryModel);
    return { output: (interaction.output_text ?? '').trim(), model: primaryModel };
  } catch (err) {
    if (primaryModel === 'gemini-helium' && isRateLimitError(err)) {
      geminiHeliumCooldownUntil = Date.now() + 30 * 60 * 1000;
      const fallback = await callModel('gemini-3.5-flash-lite');
      return { output: (fallback.output_text ?? '').trim(), model: 'gemini-3.5-flash-lite' };
    }
    throw err;
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedGeminiClient || cachedGeminiKey !== apiKey) {
    cachedGeminiKey = apiKey;
    cachedGeminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedGeminiClient;
}

function getProviderEnvVarName(provider: AiChatProviderId): string {
  switch (provider) {
    case 'gemini':
      return 'GEMINI_API_KEY';
    case 'groq':
      return 'GROQ_API_KEY';
    case 'openrouter':
      return 'OPENROUTER_API_KEY';
    case 'chatgpt':
      return 'OPENAI_API_KEY';
    case 'deepseek':
      return 'DEEPSEEK_API_KEY';
  }
}

function isProviderConfigured(provider: AiChatProviderId): boolean {
  const key = getProviderEnvVarName(provider);
  return Boolean(process.env[key]?.trim());
}

function formatFriendlyError(
  err: unknown,
  provider: AiChatProviderId = 'gemini'
): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err || 'Unknown AI error');
  const statusMatch = raw.match(/\b(400|401|402|403|404|429|500|502|503|504)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;
  const providerMeta = getChatProviderMeta(provider);

  if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(raw)) {
    return {
      status: status === 401 ? 401 : 403,
      message: `${providerMeta.name} API key সঠিক নয় বা অনুমতি নেই। Settings > Secrets প্যানেল থেকে ${getProviderEnvVarName(
        provider
      )} যাচাই করুন।`,
    };
  }
  if (/insufficient_quota|insufficient_balance|billing|\b402\b/i.test(raw)) {
    return {
      status: status === 402 ? 402 : 429,
      message: `${providerMeta.name} অ্যাকাউন্টে API ক্রেডিট/বিলিং ব্যালেন্স নেই। বিলিং যুক্ত করুন অথবা ফ্রি Gemini / Groq / OpenRouter ব্যবহার করুন।`,
    };
  }
  if (/RESOURCE_EXHAUSTED|quota|rate limit|429/i.test(raw)) {
    return {
      status: 429,
      message: `${providerMeta.name}-এর কোটা সীমা পূর্ণ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা অন্য প্রোভাইডার বেছে নিন।`,
    };
  }
  if (/NOT_FOUND|does not exist|decommissioned|404/i.test(raw)) {
    return {
      status: 404,
      message: `নির্বাচিত ${providerMeta.name} মডেলটি পাওয়া যায়নি। AI & Voice ট্যাবে "অনলাইন মডেল খুঁজুন" দিয়ে সক্রিয় মডেল বাছুন।`,
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: raw.length > 220 ? `${raw.slice(0, 220)}...` : raw,
  };
}

async function retryOnceOnTransient<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/(503|504|ECONNRESET|fetch failed|overloaded)/i.test(msg)) {
      await new Promise((r) => setTimeout(r, 600));
      return await fn();
    }
    throw err;
  }
}

async function callOpenAiCompatible(opts: {
  provider: 'chatgpt' | 'deepseek' | 'groq' | 'openrouter';
  model: string;
  systemInstruction: string;
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
}): Promise<string> {
  const endpointMap: Record<
    'chatgpt' | 'deepseek' | 'groq' | 'openrouter',
    { url: string; key: string | undefined; extraHeaders?: Record<string, string> }
  > = {
    chatgpt: {
      url: 'https://api.openai.com/v1/chat/completions',
      key: process.env.OPENAI_API_KEY?.trim(),
    },
    deepseek: {
      url: 'https://api.deepseek.com/v1/chat/completions',
      key: process.env.DEEPSEEK_API_KEY?.trim(),
    },
    groq: {
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: process.env.GROQ_API_KEY?.trim(),
    },
    openrouter: {
      url: 'https://openrouter.ai/api/v1/chat/completions',
      key: process.env.OPENROUTER_API_KEY?.trim(),
      extraHeaders: {
        'X-Title': 'TalGol Keyboard',
        ...(process.env.APP_URL?.trim() ? { 'HTTP-Referer': process.env.APP_URL.trim() } : {}),
      },
    },
  };

  const cfg = endpointMap[opts.provider];
  if (!cfg.key) {
    throw new Error(`PROVIDER_NOT_CONFIGURED:${opts.provider}`);
  }

  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.key}`,
      ...(cfg.extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model: opts.model,
      messages: [
        { role: 'system', content: opts.systemInstruction },
        ...opts.messages.map((m) => ({
          role: m.role,
          content: m.text,
        })),
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`${res.status} ${errText || res.statusText}`);
  }
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Empty response from AI provider.');
  return text;
}

function normalizeProvider(raw: unknown): AiChatProviderId {
  if (
    raw === 'gemini' ||
    raw === 'groq' ||
    raw === 'openrouter' ||
    raw === 'chatgpt' ||
    raw === 'deepseek'
  ) {
    return raw;
  }
  return 'gemini';
}

const LIVE_MODEL_CACHE_TTL_MS = 5 * 60 * 1000;
const liveModelCache: Partial<Record<AiChatProviderId, { models: string[]; fetchedAt: number }>> = {};

function isSafeModelId(value: string): boolean {
  return /^[a-zA-Z0-9._:/-]{2,100}$/.test(value);
}

async function fetchLiveProviderModels(
  provider: AiChatProviderId,
  forceRefresh = false
): Promise<string[]> {
  const meta = getChatProviderMeta(provider);
  if (provider === 'gemini') return [...FREE_GEMINI_MODELS];
  if (!isProviderConfigured(provider)) return [...meta.availableModels];

  const cached = liveModelCache[provider];
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < LIVE_MODEL_CACHE_TTL_MS) {
    return cached.models;
  }

  try {
    if (provider === 'groq') {
      const key = process.env.GROQ_API_KEY?.trim();
      if (!key) return [...meta.availableModels];
      const res = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { Authorization: `Bearer ${key}` },
      });
      if (!res.ok) return [...meta.availableModels];
      const json = (await res.json()) as { data?: Array<{ id?: string; active?: boolean }> };
      const filtered = (json.data ?? [])
        .filter((m) => m?.id && m.active !== false && isSafeModelId(m.id))
        .map((m) => m.id as string)
        .filter((id) => !/(whisper|orpheus|guard|safeguard|tts|playai|distil-whisper|embedding)/i.test(id));
      if (filtered.length === 0) return [...meta.availableModels];
      const priority = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/', 'llama-'];
      const sorted = Array.from(new Set(filtered)).sort((a, b) => {
        const rank = (s: string) => {
          const i = priority.findIndex((p) => (p.endsWith('/') || p.endsWith('-') ? s.startsWith(p) : s === p));
          return i === -1 ? 99 : i;
        };
        return rank(a) - rank(b) || a.localeCompare(b);
      });
      const result = sorted.slice(0, 12);
      liveModelCache[provider] = { models: result, fetchedAt: Date.now() };
      return result;
    }

    if (provider === 'openrouter') {
      const res = await fetch('https://openrouter.ai/api/v1/models', {
        headers: process.env.OPENROUTER_API_KEY?.trim()
          ? { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY.trim()}` }
          : undefined,
      });
      if (!res.ok) return [...meta.availableModels];
      const json = (await res.json()) as {
        data?: Array<{ id?: string; pricing?: { prompt?: string; completion?: string } }>;
      };
      const freeIds = (json.data ?? [])
        .filter((m) => {
          if (!m?.id || !isSafeModelId(m.id)) return false;
          if (/(lyria|whisper|tts|orpheus|embed|rerank|dall-e|flux|imagen|veo)/i.test(m.id)) return false;
          const p = m.pricing?.prompt;
          const c = m.pricing?.completion;
          return m.id.endsWith(':free') || (p === '0' && c === '0');
        })
        .map((m) => m.id as string)
        .slice(0, 10);
      const result = Array.from(new Set(['openrouter/free', 'openrouter/auto', ...freeIds])).slice(0, 12);
      liveModelCache[provider] = { models: result, fetchedAt: Date.now() };
      return result;
    }
  } catch {
    // Fall back to static defaults gracefully
  }

  return [...meta.availableModels];
}

function isModelNotFoundError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err || '');
  return /\b404\b|not_found|model_not_found|does not exist|decommissioned|no endpoints found/i.test(raw);
}

async function callOpenAiCompatibleWithFallback(opts: {
  provider: 'chatgpt' | 'deepseek' | 'groq' | 'openrouter';
  model: string;
  systemInstruction: string;
  messages: Array<{ role: 'user' | 'assistant'; text: string }>;
}): Promise<{ output: string; model: string }> {
  try {
    const output = await retryOnceOnTransient(() => callOpenAiCompatible(opts));
    return { output, model: opts.model };
  } catch (err) {
    if (
      (opts.provider === 'groq' || opts.provider === 'openrouter') &&
      isModelNotFoundError(err)
    ) {
      const liveModels = await fetchLiveProviderModels(opts.provider, true);
      const fallbackModel = liveModels.find((m) => m !== opts.model);
      if (fallbackModel) {
        const output = await retryOnceOnTransient(() =>
          callOpenAiCompatible({ ...opts, model: fallbackModel })
        );
        return { output, model: fallbackModel };
      }
    }
    throw err;
  }
}

function resolveProviderModel(provider: AiChatProviderId, rawModel: unknown): string {
  const providerMeta = getChatProviderMeta(provider);
  if (provider === 'gemini') {
    return sanitizeFreeGeminiModel(typeof rawModel === 'string' ? rawModel : undefined);
  }
  if (typeof rawModel === 'string') {
    const trimmed = rawModel.trim();
    if (isSafeModelId(trimmed)) {
      return trimmed;
    }
  }
  const cached = liveModelCache[provider]?.models;
  return cached && cached.length > 0 ? cached[0] : providerMeta.defaultModel;
}

const VALID_ACTIONS = new Set<AiActionKind>([
  'correction',
  'spelling',
  'rewrite',
  'translate',
  'summarize',
  'paraphrase',
  'reply',
]);

const VALID_TONES = new Set<AiReplyToneId>([
  'Friendly',
  'Professional',
  'Formal',
  'Casual',
  'Funny',
  'Emotional',
  'Confident',
  'Polite',
]);

async function buildStatusPayload(includeLiveModels = false) {
  const providers: Record<
    AiChatProviderId,
    {
      id: AiChatProviderId;
      name: string;
      available: boolean;
      freeTier: boolean;
      defaultModel: string;
      models: string[];
    }
  > = {} as never;

  const resolvedModels = await Promise.all(
    AI_CHAT_PROVIDERS.map(async (meta) => {
      if (meta.id === 'gemini') return [...FREE_GEMINI_MODELS];
      if (includeLiveModels && (meta.id === 'groq' || meta.id === 'openrouter')) {
        return fetchLiveProviderModels(meta.id, true);
      }
      const cached = liveModelCache[meta.id]?.models;
      return cached && cached.length > 0 ? cached : [...meta.availableModels];
    })
  );

  AI_CHAT_PROVIDERS.forEach((meta, idx) => {
    const models = resolvedModels[idx];
    providers[meta.id] = {
      id: meta.id,
      name: meta.name,
      available: isProviderConfigured(meta.id),
      freeTier: meta.freeTier,
      defaultModel: meta.id === 'gemini' ? DEFAULT_FREE_GEMINI_MODEL : models[0] || meta.defaultModel,
      models,
    };
  });

  return {
    ok: true,
    defaultProvider: 'gemini' as AiChatProviderId,
    defaultModel: DEFAULT_FREE_GEMINI_MODEL,
    freeModels: [...FREE_GEMINI_MODELS],
    imageGeneration: {
      available: false,
      reason: 'paid_key_required',
      message:
        'ছবি তৈরি (Image Generation) ফিচারটি চালু করতে পেইড Gemini API key প্রয়োজন। বর্তমানে ফ্রি টেক্সট ও ফাইল বিশ্লেষণ মডেল সক্রিয় আছে।',
    },
    providers,
  };
}

async function handleActionRequest(body: Record<string, unknown>): Promise<{ status: number; json: unknown }> {
  const action = String(body.action ?? '') as AiActionKind;
  if (!VALID_ACTIONS.has(action)) {
    return { status: 400, json: { ok: false, error: 'অবৈধ AI অ্যাকশন।' } };
  }

  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) {
    return { status: 400, json: { ok: false, error: 'অনুগ্রহ করে ইনপুট বক্সে কিছু লেখা দিন।' } };
  }
  if (text.length > 16000) {
    return { status: 400, json: { ok: false, error: 'লেখা অনেক বড় (সর্বোচ্চ ১৬,০০০ অক্ষর)।' } };
  }

  const toneRaw = String(body.tone ?? 'Friendly') as AiReplyToneId;
  const tone: AiReplyToneId = VALID_TONES.has(toneRaw) ? toneRaw : 'Friendly';
  const provider = normalizeProvider(body.provider);
  const providerMeta = getChatProviderMeta(provider);
  const model = resolveProviderModel(provider, body.model);

  const systemInstruction = buildAiActionSystemInstruction(action, tone);

  if (provider !== 'gemini' && !isProviderConfigured(provider)) {
    return {
      status: 503,
      json: {
        ok: false,
        error: `${providerMeta.name} সার্ভারে কনফিগার করা নেই (${getProviderEnvVarName(
          provider
        )})। Secrets-এ কী সেট করুন অথবা ফ্রি Google Gemini নির্বাচন করুন।`,
      },
    };
  }

  try {
    let output = '';
    let usedModel = model;
    if (provider === 'gemini') {
      const ai = getGeminiClient();
      if (!ai) {
        return {
          status: 503,
          json: {
            ok: false,
            error: 'Gemini API key সেট করা নেই। Settings > Secrets প্যানেল চেক করুন।',
          },
        };
      }
      const res = await runFreeGeminiInteraction({
        ai,
        preferredModel: model,
        input: text,
        systemInstruction,
      });
      output = res.output;
      usedModel = res.model;
    } else {
      const res = await callOpenAiCompatibleWithFallback({
        provider,
        model,
        systemInstruction,
        messages: [{ role: 'user', text }],
      });
      output = res.output;
      usedModel = res.model;
    }

    if (!output) {
      return {
        status: 502,
        json: { ok: false, error: 'AI থেকে কোনো টেক্সট পাওয়া যায়নি। আবার চেষ্টা করুন।' },
      };
    }

    return { status: 200, json: { ok: true, output, provider, model: usedModel } };
  } catch (err) {
    const friendly = formatFriendlyError(err, provider);
    return { status: friendly.status, json: { ok: false, error: friendly.message } };
  }
}

interface ChatAttachmentPayload {
  name?: string;
  mimeType?: string;
  dataBase64?: string;
}

async function handleChatRequest(body: Record<string, unknown>): Promise<{ status: number; json: unknown }> {
  const mode = body.mode === 'image' ? 'image' : 'chat';
  if (mode === 'image') {
    return {
      status: 402,
      json: {
        ok: false,
        code: 'PAID_MODEL_REQUIRED',
        error:
          'ছবি তৈরি (Image Generation) করতে পেইড Gemini API key প্রয়োজন। আপনি ফ্রি Gemini নির্বাচন করে সাধারণ চ্যাট, লেখা ও ফাইল বিশ্লেষণ করতে পারবেন।',
      },
    };
  }

  const provider = normalizeProvider(body.provider);
  const providerMeta = getChatProviderMeta(provider);
  const model = resolveProviderModel(provider, body.model);

  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const messages: Array<{ role: 'user' | 'assistant'; text: string }> = rawMessages
    .filter(
      (m): m is { role?: string; text?: string } =>
        Boolean(m) && typeof m === 'object' && typeof (m as { text?: unknown }).text === 'string'
    )
    .map((m): { role: 'user' | 'assistant'; text: string } => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      text: (m.text ?? '').trim(),
    }))
    .filter((m) => m.text.length > 0)
    .slice(-16);

  const attachment =
    body.attachment && typeof body.attachment === 'object'
      ? (body.attachment as ChatAttachmentPayload)
      : undefined;

  if (messages.length === 0 && !attachment?.dataBase64) {
    return { status: 400, json: { ok: false, error: 'একটি প্রশ্ন লিখুন অথবা ফাইল যুক্ত করুন।' } };
  }

  if (provider !== 'gemini' && !isProviderConfigured(provider)) {
    return {
      status: 503,
      json: {
        ok: false,
        error: `${providerMeta.name} সার্ভারে কনফিগার করা নেই (${getProviderEnvVarName(
          provider
        )})। Secrets-এ কী সেট করুন অথবা ফ্রি Google Gemini নির্বাচন করুন।`,
      },
    };
  }

  let validatedAttachment:
    | { name: string; mimeType: string; dataBase64: string; blockType: 'image' | 'document' | 'audio' | 'text' }
    | null = null;

  if (attachment?.dataBase64 && attachment.mimeType) {
    const cleanBase64 = attachment.dataBase64.replace(/^data:[^;]+;base64,/, '').trim();
    const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
    const validation = validateChatFileUpload(attachment.mimeType, estimatedBytes);
    if (!validation.ok || !validation.blockType) {
      return { status: 400, json: { ok: false, error: validation.error || 'অবৈধ ফাইল।' } };
    }
    validatedAttachment = {
      name: (attachment.name || 'attachment').slice(0, 120),
      mimeType: attachment.mimeType.trim(),
      dataBase64: cleanBase64,
      blockType: validation.blockType,
    };
  }

  const systemInstruction =
    'You are TalGol AI, a helpful, concise, bilingual assistant fluent in Bengali and English. Answer clearly in the same language the user writes in. If the user asks you to generate a raster image directly, politely mention that image generation requires a paid Gemini API key while you are currently running on the free text & file analysis model.';

  try {
    let output = '';
    let usedModel = model;
    if (provider === 'gemini') {
      const ai = getGeminiClient();
      if (!ai) {
        return {
          status: 503,
          json: {
            ok: false,
            error: 'Gemini API key সেট করা নেই। Settings > Secrets প্যানেল চেক করুন।',
          },
        };
      }

      const lastMsg = messages[messages.length - 1];
      const priorMsgs = messages.slice(0, -1);

      const contentBlocks: Array<Record<string, unknown>> = [];
      if (validatedAttachment) {
        if (validatedAttachment.blockType === 'text') {
          const decodedText = Buffer.from(validatedAttachment.dataBase64, 'base64')
            .toString('utf8')
            .slice(0, 30000);
          contentBlocks.push({
            type: 'text',
            text: `[Attached file: ${validatedAttachment.name}]\n${decodedText}`,
          });
        } else {
          contentBlocks.push({
            type: validatedAttachment.blockType,
            mime_type: validatedAttachment.mimeType,
            data: validatedAttachment.dataBase64,
          });
        }
      }
      contentBlocks.push({
        type: 'text',
        text: lastMsg?.text || `Analyze this attached file (${validatedAttachment?.name ?? 'file'}).`,
      });

      const interactionInput =
        priorMsgs.length === 0
          ? contentBlocks
          : [
              ...priorMsgs.map((m) => ({
                type: m.role === 'assistant' ? 'model_output' : 'user_input',
                content: [{ type: 'text', text: m.text }],
              })),
              {
                type: 'user_input',
                content: contentBlocks,
              },
            ];

      const res = await runFreeGeminiInteraction({
        ai,
        preferredModel: model,
        input: interactionInput,
        systemInstruction,
      });
      output = res.output;
      usedModel = res.model;
    } else {
      const nonGeminiMsgs = [...messages];
      if (validatedAttachment) {
        if (validatedAttachment.blockType === 'text') {
          const decoded = Buffer.from(validatedAttachment.dataBase64, 'base64')
            .toString('utf8')
            .slice(0, 20000);
          const idx = Math.max(0, nonGeminiMsgs.length - 1);
          const base = nonGeminiMsgs[idx]?.text ?? 'Analyze this file.';
          nonGeminiMsgs[idx] = {
            role: 'user',
            text: `[Attached file: ${validatedAttachment.name}]\n${decoded}\n\n${base}`,
          };
        } else {
          return {
            status: 400,
            json: {
              ok: false,
              error: 'ছবি/PDF/অডিও ফাইল বিশ্লেষণ করতে ফ্রি Gemini নির্বাচন করুন।',
            },
          };
        }
      }
      const res = await callOpenAiCompatibleWithFallback({
        provider,
        model,
        systemInstruction,
        messages: nonGeminiMsgs,
      });
      output = res.output;
      usedModel = res.model;
    }

    if (!output) {
      return { status: 502, json: { ok: false, error: 'AI থেকে কোনো উত্তর পাওয়া যায়নি।' } };
    }

    return { status: 200, json: { ok: true, output, provider, model: usedModel } };
  } catch (err) {
    const friendly = formatFriendlyError(err, provider);
    return { status: friendly.status, json: { ok: false, error: friendly.message } };
  }
}

export function attachAiRoutes(app: express.Express): void {
  app.use('/api/ai', (_req: Request, res: Response, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
    res.setHeader('Access-Control-Max-Age', '86400');
    if (_req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
  app.use('/api/ai', express.json({ limit: '12mb' }));

  app.get('/api/ai/status', async (req: Request, res: Response) => {
    const live = req.query?.live === '1' || req.query?.live === 'true';
    res.json(await buildStatusPayload(live));
  });

  app.post('/api/ai/action', async (req: Request, res: Response) => {
    const result = await handleActionRequest((req.body ?? {}) as Record<string, unknown>);
    res.status(result.status).json(result.json);
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const result = await handleChatRequest((req.body ?? {}) as Record<string, unknown>);
    res.status(result.status).json(result.json);
  });
}

function readJsonBody(req: IncomingMessage, maxBytes = 12 * 1024 * 1024): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
  res.setHeader('Access-Control-Max-Age', '86400');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function createAiViteMiddleware() {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const urlPath = (req.url || '').split('?')[0];
    if (!urlPath.startsWith('/api/ai/')) {
      next();
      return;
    }

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
      res.setHeader('Access-Control-Max-Age', '86400');
      res.end();
      return;
    }

    try {
      if (req.method === 'GET' && urlPath === '/api/ai/status') {
        const query = (req.url || '').split('?')[1] || '';
        const live = /(?:^|&)live=(?:1|true)(?:&|$)/.test(query);
        sendJson(res, 200, await buildStatusPayload(live));
        return;
      }
      if (req.method === 'POST' && urlPath === '/api/ai/action') {
        const body = await readJsonBody(req);
        const result = await handleActionRequest(body);
        sendJson(res, result.status, result.json);
        return;
      }
      if (req.method === 'POST' && urlPath === '/api/ai/chat') {
        const body = await readJsonBody(req);
        const result = await handleChatRequest(body);
        sendJson(res, result.status, result.json);
        return;
      }
      sendJson(res, 404, { ok: false, error: 'AI API route not found.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Server error';
      sendJson(res, 400, { ok: false, error: message });
    }
  };
}
