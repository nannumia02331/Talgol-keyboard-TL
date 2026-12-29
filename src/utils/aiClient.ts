import {
  type AiActionKind,
  type AiChatProviderId,
  type AiReplyToneId,
  validateChatFileUpload,
} from '../shared/aiPrompts';

export interface AiProviderAvailability {
  id: AiChatProviderId;
  name: string;
  available: boolean;
  freeTier: boolean;
  defaultModel: string;
  models: string[];
}

export interface AiServerStatus {
  ok: boolean;
  defaultProvider: AiChatProviderId;
  defaultModel: string;
  freeModels: string[];
  imageGeneration: {
    available: boolean;
    reason: string;
    message: string;
  };
  providers: Record<AiChatProviderId, AiProviderAvailability>;
}

export interface AiAttachmentPayload {
  name: string;
  mimeType: string;
  sizeBytes: number;
  dataBase64: string;
}

export interface AiChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AiApiResult {
  ok: boolean;
  output?: string;
  provider?: AiChatProviderId;
  model?: string;
  error?: string;
  code?: string;
}

export const AI_API_BASE_STORAGE_KEY = 'talgol_ai_api_base';
export const DEFAULT_AI_SERVER_BASE_URL = 'https://talgol-keyboard-nn.ai.studio/';

let inMemoryAiServerBaseUrl: string | null = null;

/**
 * Normalizes a user-supplied AI backend base URL.
 * Allows https:// origins (and http://localhost / 127.0.0.1 for local testing).
 * Strips trailing slashes and any accidental /api/ai/... path suffix.
 */
export function normalizeAiServerBaseUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  let trimmed = raw.trim();
  if (!trimmed) return null;
  // Auto-prepend https:// if user omitted scheme for a domain name
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
    if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(trimmed)) {
      trimmed = `http://${trimmed}`;
    } else if (/^[a-z0-9.-]+\.[a-z]{2,}(:\d+)?(\/|$)/i.test(trimmed)) {
      trimmed = `https://${trimmed}`;
    } else {
      return null;
    }
  }
  try {
    const parsed = new URL(trimmed);
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (parsed.protocol !== 'https:' && !isLocalHttp) {
      return null;
    }
    if (parsed.hostname === 'appassets.androidplatform.net') {
      return null;
    }
    const cleanPath = parsed.pathname
      .replace(/\/api\/ai(\/.*)?$/i, '')
      .replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return null;
  }
}

export function setActiveAiServerBaseUrl(raw: string | null | undefined, persist = false): string | null {
  const normalized = normalizeAiServerBaseUrl(raw);
  inMemoryAiServerBaseUrl = normalized;
  if (typeof window !== 'undefined') {
    (window as unknown as { __talgolAiApiBaseUrl?: string | null }).__talgolAiApiBaseUrl =
      normalized;
    if (persist) {
      try {
        if (normalized) {
          window.localStorage.setItem(AI_API_BASE_STORAGE_KEY, normalized);
        } else {
          window.localStorage.removeItem(AI_API_BASE_STORAGE_KEY);
        }
      } catch {
        // ignore storage errors
      }
    }
  }
  return normalized;
}

export function isLocalAndroidAssetHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = (window.location?.hostname || '').toLowerCase();
  const proto = (window.location?.protocol || '').toLowerCase();
  return host === 'appassets.androidplatform.net' || proto === 'file:';
}

export function getConfiguredAiServerBaseUrl(): string | null {
  if (inMemoryAiServerBaseUrl) return inMemoryAiServerBaseUrl;
  if (typeof window !== 'undefined') {
    const winVal = (window as unknown as { __talgolAiApiBaseUrl?: string | null })
      .__talgolAiApiBaseUrl;
    const normWin = normalizeAiServerBaseUrl(winVal);
    if (normWin) return normWin;
    try {
      const saved = window.localStorage.getItem(AI_API_BASE_STORAGE_KEY);
      const normSaved = normalizeAiServerBaseUrl(saved);
      if (normSaved) return normSaved;
    } catch {
      // ignore storage errors
    }
  }
  const envBase =
    typeof import.meta !== 'undefined' &&
    typeof (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_AI_API_BASE_URL === 'string'
      ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_AI_API_BASE_URL
      : '';
  const normalizedEnv = normalizeAiServerBaseUrl(envBase);
  if (normalizedEnv) return normalizedEnv;
  if (isLocalAndroidAssetHost()) {
    return normalizeAiServerBaseUrl(DEFAULT_AI_SERVER_BASE_URL);
  }
  return null;
}

export function resolveAiApiUrl(path: string, explicitBase?: string | null): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (explicitBase) {
    const normExplicit = normalizeAiServerBaseUrl(explicitBase);
    if (normExplicit) return `${normExplicit}${normalizedPath}`;
  }
  const configuredBase = getConfiguredAiServerBaseUrl();
  if (configuredBase) {
    // Prefer explicit remote server URL on Android APK or whenever user configured one.
    if (isLocalAndroidAssetHost() || configuredBase !== (typeof window !== 'undefined' ? window.location?.origin : '')) {
      return `${configuredBase}${normalizedPath}`;
    }
  }
  return normalizedPath;
}

const MISSING_APK_SERVER_MSG =
  'ইন্টারনেটে AI চালাতে AI & Voice → "AI সার্ভার সংযোগ"-এ আপনার পাবলিশড সার্ভার URL দিন।';

async function parseJsonSafe(res: Response): Promise<{ data: Record<string, unknown>; isNonJsonHtml: boolean }> {
  const contentType = (res.headers?.get('content-type') || '').toLowerCase();
  const text = await res.text();
  if (!text) return { data: {}, isNonJsonHtml: false };
  const looksHtml =
    contentType.includes('text/html') || /^\s*(?:<!doctype html|<html)/i.test(text);
  if (looksHtml) {
    return {
      isNonJsonHtml: true,
      data: {
        error: isLocalAndroidAssetHost()
          ? MISSING_APK_SERVER_MSG
          : 'AI সার্ভার API পাওয়া যায়নি (সার্ভারটি static/HTML পেজ রিটার্ন করেছে)। অনুগ্রহ করে সার্ভারসহ অ্যাপটি রান বা পাবলিশ করুন।',
      },
    };
  }
  try {
    return { data: JSON.parse(text) as Record<string, unknown>, isNonJsonHtml: false };
  } catch {
    return {
      isNonJsonHtml: false,
      data: { error: `সার্ভার থেকে অপ্রত্যাশিত রেসপন্স (${res.status})।` },
    };
  }
}

function buildFetchInit(url: string, init: RequestInit): RequestInit {
  const isCrossOrigin = /^https?:\/\//i.test(url);
  return isCrossOrigin ? { ...init, credentials: 'omit' } : init;
}

export async function fetchAiServerStatus(
  explicitBase?: string | null,
  includeLiveModels = false
): Promise<AiServerStatus | null> {
  try {
    const path = includeLiveModels ? '/api/ai/status?live=1' : '/api/ai/status';
    const url = resolveAiApiUrl(path, explicitBase);
    if (isLocalAndroidAssetHost() && url.startsWith('/')) {
      return null;
    }
    const res = await fetch(url, buildFetchInit(url, { method: 'GET' }));
    if (!res.ok) return null;
    const { data, isNonJsonHtml } = await parseJsonSafe(res);
    if (isNonJsonHtml || !data.ok) return null;
    return data as unknown as AiServerStatus;
  } catch {
    return null;
  }
}

export async function testAiServerConnection(rawBaseUrl: string): Promise<{
  ok: boolean;
  normalizedUrl?: string;
  status?: AiServerStatus;
  error?: string;
}> {
  const normalizedUrl = normalizeAiServerBaseUrl(rawBaseUrl);
  if (!normalizedUrl) {
    return {
      ok: false,
      error: 'সঠিক HTTPS সার্ভার URL দিন (যেমন: https://your-app.run.app)।',
    };
  }
  try {
    const url = `${normalizedUrl}/api/ai/status`;
    const res = await fetch(url, buildFetchInit(url, { method: 'GET' }));
    const { data, isNonJsonHtml } = await parseJsonSafe(res);
    if (res.status === 404) {
      return {
        ok: false,
        normalizedUrl,
        error: 'এই URL-এ /api/ai/status পাওয়া যায়নি (404)। অ্যাপটি আগে AI Studio থেকে Publish করুন।',
      };
    }
    if (isNonJsonHtml) {
      return {
        ok: false,
        normalizedUrl,
        error: 'এই URL-টি AI সার্ভারের বদলে HTML পেজ ফেরত দিচ্ছে। পূর্ণ-স্ট্যাক সার্ভারসহ পাবলিশড URL দিন।',
      };
    }
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        normalizedUrl,
        error:
          typeof data.error === 'string' && data.error
            ? data.error
            : `সার্ভার থেকে ত্রুটি পাওয়া গেছে (${res.status})।`,
      };
    }
    return {
      ok: true,
      normalizedUrl,
      status: data as unknown as AiServerStatus,
    };
  } catch {
    return {
      ok: false,
      normalizedUrl,
      error: 'ইন্টারনেট বা সার্ভারের সাথে সংযোগ করা যায়নি। URL ও ইন্টারনেট চেক করুন।',
    };
  }
}

export async function runRemoteAiAction(params: {
  action: AiActionKind;
  tone?: AiReplyToneId;
  text: string;
  provider?: AiChatProviderId;
  model?: string;
}): Promise<AiApiResult> {
  try {
    const url = resolveAiApiUrl('/api/ai/action');
    if (isLocalAndroidAssetHost() && url.startsWith('/')) {
      return {
        ok: false,
        error: MISSING_APK_SERVER_MSG,
      };
    }
    const res = await fetch(
      url,
      buildFetchInit(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      })
    );
    const { data, isNonJsonHtml } = await parseJsonSafe(res);
    if (isNonJsonHtml || !res.ok || !data.ok) {
      return {
        ok: false,
        error:
          typeof data.error === 'string' && data.error
            ? data.error
            : `AI রিকোয়েস্ট ব্যর্থ হয়েছে (${res.status})।`,
      };
    }
    return {
      ok: true,
      output: typeof data.output === 'string' ? data.output : '',
      provider: data.provider as AiChatProviderId | undefined,
      model: typeof data.model === 'string' ? data.model : undefined,
    };
  } catch {
    return {
      ok: false,
      error: 'নেটওয়ার্ক বা সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি। আবার চেষ্টা করুন।',
    };
  }
}

export async function runRemoteAiChat(params: {
  provider: AiChatProviderId;
  model?: string;
  messages: AiChatTurn[];
  attachment?: Omit<AiAttachmentPayload, 'sizeBytes'>;
  mode?: 'chat' | 'image';
}): Promise<AiApiResult> {
  try {
    const url = resolveAiApiUrl('/api/ai/chat');
    if (isLocalAndroidAssetHost() && url.startsWith('/')) {
      return {
        ok: false,
        error: MISSING_APK_SERVER_MSG,
      };
    }
    const res = await fetch(
      url,
      buildFetchInit(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      })
    );
    const { data, isNonJsonHtml } = await parseJsonSafe(res);
    if (isNonJsonHtml || !res.ok || !data.ok) {
      return {
        ok: false,
        code: typeof data.code === 'string' ? data.code : undefined,
        error:
          typeof data.error === 'string' && data.error
            ? data.error
            : `AI চ্যাট ব্যর্থ হয়েছে (${res.status})।`,
      };
    }
    return {
      ok: true,
      output: typeof data.output === 'string' ? data.output : '',
      provider: data.provider as AiChatProviderId | undefined,
      model: typeof data.model === 'string' ? data.model : undefined,
    };
  } catch {
    return {
      ok: false,
      error: 'নেটওয়ার্ক বা সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি। আবার চেষ্টা করুন।',
    };
  }
}

export function fileToBase64Attachment(
  file: File
): Promise<{ ok: true; attachment: AiAttachmentPayload } | { ok: false; error: string }> {
  const mimeType =
    file.type ||
    (file.name.endsWith('.txt')
      ? 'text/plain'
      : file.name.endsWith('.md')
      ? 'text/markdown'
      : file.name.endsWith('.csv')
      ? 'text/csv'
      : '');
  const validation = validateChatFileUpload(mimeType, file.size);
  if (!validation.ok) {
    return Promise.resolve({ ok: false, error: validation.error || 'অবৈধ ফাইল।' });
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve({ ok: false, error: 'ফাইলটি পড়া যায়নি।' });
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      if (!base64) {
        resolve({ ok: false, error: 'ফাইলের ডেটা খালি।' });
        return;
      }
      resolve({
        ok: true,
        attachment: {
          name: file.name,
          mimeType,
          sizeBytes: file.size,
          dataBase64: base64,
        },
      });
    };
    reader.readAsDataURL(file);
  });
}

export async function copyTextSafely(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    if (typeof document !== 'undefined') {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    }
  } catch {
    // Ignore
  }
  return false;
}
