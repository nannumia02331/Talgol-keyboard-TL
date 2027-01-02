export type TinyAsrLanguageId = 'bn-BD' | 'en-US' | 'hi-IN' | 'ar-SA';
export type TinyAsrPackTier = 'fast' | 'full';

export interface TinyAsrLanguagePack {
  id: TinyAsrLanguageId;
  name: string;
  nativeName: string;
  flag: string;
  modelName: string;
  fastSizeLabel: string;
  fullSizeLabel: string;
  fastApproxBytes: number;
  fullApproxBytes: number;
  fastFiles: Array<{ key: string; url: string }>;
  fullFiles: Array<{ key: string; url: string }>;
}

export interface TinyAsrTierRecord {
  bytesDownloaded: number;
  fileCount: number;
  installedAt: number;
}

export interface TinyAsrInstalledPackMeta {
  langId: TinyAsrLanguageId;
  tier: TinyAsrPackTier;
  installedAt: number;
  bytesDownloaded: number;
  fileCount: number;
  modelName: string;
  installedTiers?: Partial<Record<TinyAsrPackTier, TinyAsrTierRecord>>;
}

export interface TinyAsrConfig {
  enabled: boolean;
  autoFallbackOffline: boolean;
  activeLanguage: TinyAsrLanguageId;
  installedPacks: Partial<Record<TinyAsrLanguageId, TinyAsrInstalledPackMeta>>;
}

export const TINY_ASR_CACHE_NAME = 'talgol-tinyasr-models-v1';

const WHISPER_TINY_MULTILINGUAL_BASE =
  'https://huggingface.co/Xenova/whisper-tiny/resolve/main';
const WHISPER_TINY_EN_BASE =
  'https://huggingface.co/Xenova/whisper-tiny.en/resolve/main';

export const TINY_ASR_LANGUAGE_PACKS: TinyAsrLanguagePack[] = [
  {
    id: 'bn-BD',
    name: 'Bengali (Bangladesh)',
    nativeName: 'বাংলা',
    flag: '🇧🇩',
    modelName: 'tinyASR / Whisper-Tiny Multilingual (q4)',
    fastSizeLabel: '~2.5 MB',
    fullSizeLabel: '~41 MB',
    fastApproxBytes: 2_600_000,
    fullApproxBytes: 42_500_000,
    fastFiles: [
      { key: 'config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/config.json` },
      { key: 'generation_config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/generation_config.json` },
      { key: 'tokenizer_config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/tokenizer_config.json` },
    ],
    fullFiles: [
      { key: 'config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/config.json` },
      { key: 'tokenizer.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/tokenizer.json` },
      {
        key: 'encoder_model_quantized.onnx',
        url: `${WHISPER_TINY_MULTILINGUAL_BASE}/onnx/encoder_model_quantized.onnx`,
      },
      {
        key: 'decoder_model_merged_quantized.onnx',
        url: `${WHISPER_TINY_MULTILINGUAL_BASE}/onnx/decoder_model_merged_quantized.onnx`,
      },
    ],
  },
  {
    id: 'en-US',
    name: 'English (US)',
    nativeName: 'English',
    flag: '🇺🇸',
    modelName: 'tinyASR / Whisper-Tiny.en (q4)',
    fastSizeLabel: '~2.2 MB',
    fullSizeLabel: '~39 MB',
    fastApproxBytes: 2_300_000,
    fullApproxBytes: 40_500_000,
    fastFiles: [
      { key: 'config.json', url: `${WHISPER_TINY_EN_BASE}/config.json` },
      { key: 'generation_config.json', url: `${WHISPER_TINY_EN_BASE}/generation_config.json` },
      { key: 'tokenizer_config.json', url: `${WHISPER_TINY_EN_BASE}/tokenizer_config.json` },
    ],
    fullFiles: [
      { key: 'config.json', url: `${WHISPER_TINY_EN_BASE}/config.json` },
      { key: 'tokenizer.json', url: `${WHISPER_TINY_EN_BASE}/tokenizer.json` },
      {
        key: 'encoder_model_quantized.onnx',
        url: `${WHISPER_TINY_EN_BASE}/onnx/encoder_model_quantized.onnx`,
      },
      {
        key: 'decoder_model_merged_quantized.onnx',
        url: `${WHISPER_TINY_EN_BASE}/onnx/decoder_model_merged_quantized.onnx`,
      },
    ],
  },
  {
    id: 'hi-IN',
    name: 'Hindi (India)',
    nativeName: 'हिन्दी',
    flag: '🇮🇳',
    modelName: 'tinyASR / Whisper-Tiny Multilingual (q4)',
    fastSizeLabel: '~2.5 MB',
    fullSizeLabel: '~41 MB',
    fastApproxBytes: 2_600_000,
    fullApproxBytes: 42_500_000,
    fastFiles: [
      { key: 'config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/config.json` },
      { key: 'generation_config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/generation_config.json` },
      { key: 'tokenizer_config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/tokenizer_config.json` },
    ],
    fullFiles: [
      { key: 'config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/config.json` },
      { key: 'tokenizer.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/tokenizer.json` },
      {
        key: 'encoder_model_quantized.onnx',
        url: `${WHISPER_TINY_MULTILINGUAL_BASE}/onnx/encoder_model_quantized.onnx`,
      },
      {
        key: 'decoder_model_merged_quantized.onnx',
        url: `${WHISPER_TINY_MULTILINGUAL_BASE}/onnx/decoder_model_merged_quantized.onnx`,
      },
    ],
  },
  {
    id: 'ar-SA',
    name: 'Arabic',
    nativeName: 'العربية',
    flag: '🇸🇦',
    modelName: 'tinyASR / Whisper-Tiny Multilingual (q4)',
    fastSizeLabel: '~2.5 MB',
    fullSizeLabel: '~41 MB',
    fastApproxBytes: 2_600_000,
    fullApproxBytes: 42_500_000,
    fastFiles: [
      { key: 'config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/config.json` },
      { key: 'generation_config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/generation_config.json` },
      { key: 'tokenizer_config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/tokenizer_config.json` },
    ],
    fullFiles: [
      { key: 'config.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/config.json` },
      { key: 'tokenizer.json', url: `${WHISPER_TINY_MULTILINGUAL_BASE}/tokenizer.json` },
      {
        key: 'encoder_model_quantized.onnx',
        url: `${WHISPER_TINY_MULTILINGUAL_BASE}/onnx/encoder_model_quantized.onnx`,
      },
      {
        key: 'decoder_model_merged_quantized.onnx',
        url: `${WHISPER_TINY_MULTILINGUAL_BASE}/onnx/decoder_model_merged_quantized.onnx`,
      },
    ],
  },
];

export const DEFAULT_TINY_ASR_CONFIG: TinyAsrConfig = {
  enabled: false,
  autoFallbackOffline: true,
  activeLanguage: 'bn-BD',
  installedPacks: {},
};

export function mergeTinyAsrConfig(partial?: Partial<TinyAsrConfig>): TinyAsrConfig {
  if (!partial) return { ...DEFAULT_TINY_ASR_CONFIG, installedPacks: {} };
  const normalizedPacks: Partial<Record<TinyAsrLanguageId, TinyAsrInstalledPackMeta>> = {};
  for (const [k, v] of Object.entries(partial.installedPacks ?? {})) {
    if (!v) continue;
    const langId = k as TinyAsrLanguageId;
    const baseTiers: Partial<Record<TinyAsrPackTier, TinyAsrTierRecord>> = {
      ...(v.installedTiers ?? {}),
    };
    if (!baseTiers[v.tier]) {
      baseTiers[v.tier] = {
        bytesDownloaded: v.bytesDownloaded,
        fileCount: v.fileCount,
        installedAt: v.installedAt,
      };
    }
    normalizedPacks[langId] = {
      ...v,
      langId: v.langId ?? langId,
      installedTiers: baseTiers,
    };
  }
  return {
    enabled: Boolean(partial.enabled),
    autoFallbackOffline: partial.autoFallbackOffline !== false,
    activeLanguage: partial.activeLanguage ?? 'bn-BD',
    installedPacks: normalizedPacks,
  };
}

export function isTierDownloaded(
  meta: TinyAsrInstalledPackMeta | undefined,
  tier: TinyAsrPackTier
): boolean {
  if (!meta) return false;
  if (meta.tier === tier) return true;
  if (meta.installedTiers?.[tier]) return true;
  // A downloaded Full pack already includes model configs needed for Fast mode switching.
  if (tier === 'fast' && (meta.tier === 'full' || Boolean(meta.installedTiers?.full))) {
    return true;
  }
  return false;
}

export function recordInstalledPackTier(
  prevMeta: TinyAsrInstalledPackMeta | undefined,
  newMeta: TinyAsrInstalledPackMeta
): TinyAsrInstalledPackMeta {
  const prevTiers: Partial<Record<TinyAsrPackTier, TinyAsrTierRecord>> = {
    ...(prevMeta?.installedTiers ?? {}),
  };
  if (prevMeta && !prevTiers[prevMeta.tier]) {
    prevTiers[prevMeta.tier] = {
      bytesDownloaded: prevMeta.bytesDownloaded,
      fileCount: prevMeta.fileCount,
      installedAt: prevMeta.installedAt,
    };
  }
  prevTiers[newMeta.tier] = {
    bytesDownloaded: newMeta.bytesDownloaded,
    fileCount: newMeta.fileCount,
    installedAt: newMeta.installedAt,
  };
  return {
    ...newMeta,
    installedTiers: prevTiers,
  };
}

export function switchInstalledPackTier(
  meta: TinyAsrInstalledPackMeta,
  nextTier: TinyAsrPackTier
): TinyAsrInstalledPackMeta {
  const nextTiers: Partial<Record<TinyAsrPackTier, TinyAsrTierRecord>> = {
    ...(meta.installedTiers ?? {}),
  };
  if (!nextTiers[meta.tier]) {
    nextTiers[meta.tier] = {
      bytesDownloaded: meta.bytesDownloaded,
      fileCount: meta.fileCount,
      installedAt: meta.installedAt,
    };
  }
  return {
    ...meta,
    tier: nextTier,
    installedTiers: nextTiers,
  };
}

export function getTinyAsrPack(langId: TinyAsrLanguageId): TinyAsrLanguagePack {
  return (
    TINY_ASR_LANGUAGE_PACKS.find((p) => p.id === langId) ?? TINY_ASR_LANGUAGE_PACKS[0]
  );
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getTotalTinyAsrBytes(
  installedPacks: Partial<Record<TinyAsrLanguageId, TinyAsrInstalledPackMeta>>
): number {
  return Object.values(installedPacks).reduce(
    (sum, item) => sum + (item?.bytesDownloaded ?? 0),
    0
  );
}

export function buildTinyAsrCacheKey(langId: TinyAsrLanguageId, fileKey: string): string {
  return `https://talgol.local/tinyasr/${encodeURIComponent(langId)}/${encodeURIComponent(fileKey)}`;
}

export interface TinyAsrDownloadProgress {
  langId: TinyAsrLanguageId;
  tier: TinyAsrPackTier;
  fileIndex: number;
  totalFiles: number;
  currentFile: string;
  bytesDownloaded: number;
  percent: number;
}

export interface TinyAsrDownloadResult {
  ok: boolean;
  meta?: TinyAsrInstalledPackMeta;
  error?: string;
  aborted?: boolean;
}

export async function downloadTinyAsrLanguagePack(
  langId: TinyAsrLanguageId,
  tier: TinyAsrPackTier,
  onProgress?: (progress: TinyAsrDownloadProgress) => void,
  signal?: AbortSignal
): Promise<TinyAsrDownloadResult> {
  const pack = getTinyAsrPack(langId);
  const files = tier === 'full' ? pack.fullFiles : pack.fastFiles;
  const approxTotal = tier === 'full' ? pack.fullApproxBytes : pack.fastApproxBytes;
  let totalBytes = 0;

  if (typeof fetch !== 'function') {
    return { ok: false, error: 'এই ব্রাউজারে ফাইল ডাউনলোড সাপোর্ট নেই।' };
  }

  let cache: Cache | null = null;
  if (typeof caches !== 'undefined' && typeof caches.open === 'function') {
    try {
      cache = await caches.open(TINY_ASR_CACHE_NAME);
    } catch {
      cache = null;
    }
  }

  try {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (signal?.aborted) {
        return { ok: false, aborted: true, error: 'ডাউনলোড বাতিল করা হয়েছে।' };
      }
      onProgress?.({
        langId,
        tier,
        fileIndex: i + 1,
        totalFiles: files.length,
        currentFile: file.key,
        bytesDownloaded: totalBytes,
        percent: Math.min(99, Math.round((i / files.length) * 100)),
      });

      const res = await fetch(file.url, { signal });
      if (!res.ok) {
        return {
          ok: false,
          error: `${file.key} ডাউনলোড করা যায়নি (HTTP ${res.status})। ইন্টারনেট সংযোগ পরীক্ষা করুন।`,
        };
      }

      let fileBytes = 0;
      const chunks: BlobPart[] = [];
      if (res.body && typeof res.body.getReader === 'function') {
        const reader = res.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            fileBytes += value.byteLength;
            const liveBytes = totalBytes + fileBytes;
            const pct = Math.min(
              99,
              Math.max(
                Math.round((i / files.length) * 100),
                Math.round((liveBytes / Math.max(1, approxTotal)) * 100)
              )
            );
            onProgress?.({
              langId,
              tier,
              fileIndex: i + 1,
              totalFiles: files.length,
              currentFile: file.key,
              bytesDownloaded: liveBytes,
              percent: pct,
            });
          }
        }
      } else {
        const buf = await res.arrayBuffer();
        chunks.push(new Uint8Array(buf));
        fileBytes = buf.byteLength;
      }

      totalBytes += fileBytes;
      if (cache) {
        const contentType = res.headers.get('content-type') || 'application/octet-stream';
        const stored = new Response(new Blob(chunks, { type: contentType }), {
          headers: {
            'Content-Type': contentType,
            'X-TalGol-TinyASR-Lang': langId,
            'X-TalGol-TinyASR-Tier': tier,
          },
        });
        await cache.put(buildTinyAsrCacheKey(langId, file.key), stored);
      }
    }

    onProgress?.({
      langId,
      tier,
      fileIndex: files.length,
      totalFiles: files.length,
      currentFile: 'সম্পন্ন',
      bytesDownloaded: totalBytes,
      percent: 100,
    });

    const meta: TinyAsrInstalledPackMeta = {
      langId,
      tier,
      installedAt: Date.now(),
      bytesDownloaded: totalBytes,
      fileCount: files.length,
      modelName: pack.modelName,
    };
    return { ok: true, meta };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return { ok: false, aborted: true, error: 'ডাউনলোড বাতিল করা হয়েছে।' };
    }
    return {
      ok: false,
      error:
        'ভাষা ফাইল ডাউনলোড করা যায়নি। ইন্টারনেট সংযোগ বা CORS/সার্ভার সীমাবদ্ধতা থাকতে পারে।',
    };
  }
}

export async function deleteTinyAsrLanguagePack(
  langId: TinyAsrLanguageId,
  installedMeta?: TinyAsrInstalledPackMeta
): Promise<void> {
  if (typeof caches === 'undefined' || typeof caches.open !== 'function') return;
  try {
    const cache = await caches.open(TINY_ASR_CACHE_NAME);
    const pack = getTinyAsrPack(langId);
    const allFiles = Array.from(
      new Set([...pack.fastFiles.map((f) => f.key), ...pack.fullFiles.map((f) => f.key)])
    );
    for (const key of allFiles) {
      await cache.delete(buildTinyAsrCacheKey(langId, key));
    }
    if (installedMeta?.fileCount === 0) return;
  } catch {
    // Ignore storage cleanup errors
  }
}

export function shouldUseTinyAsrOffline(
  config: TinyAsrConfig | undefined,
  requestedLang: string,
  isOnline: boolean
): boolean {
  if (!config?.enabled) return false;
  const pack =
    config.installedPacks[config.activeLanguage] ??
    config.installedPacks[requestedLang as TinyAsrLanguageId];
  if (!pack) return false;
  if (!isOnline && config.autoFallbackOffline) return true;
  return config.enabled;
}

export type VoiceStartMode =
  | 'native_offline'
  | 'native_online'
  | 'web_speech'
  | 'offline_no_native'
  | 'offline_no_pack';

export interface VoiceStartPlan {
  mode: VoiceStartMode;
  targetLang: string;
  tier?: TinyAsrPackTier;
  preferOffline: boolean;
}

export function resolveVoiceStartPlan(params: {
  tinyAsrConfig: TinyAsrConfig | undefined;
  requestedLang: string;
  isOnline: boolean;
  isAndroidApk: boolean;
}): VoiceStartPlan {
  const { tinyAsrConfig, requestedLang, isOnline, isAndroidApk } = params;
  const activePack =
    tinyAsrConfig?.installedPacks?.[tinyAsrConfig.activeLanguage] ??
    tinyAsrConfig?.installedPacks?.[requestedLang as TinyAsrLanguageId];
  const useTinyAsr = shouldUseTinyAsrOffline(tinyAsrConfig, requestedLang, isOnline);
  const targetLang =
    useTinyAsr && activePack
      ? tinyAsrConfig?.activeLanguage ?? requestedLang
      : requestedLang;

  // Inside the Android APK, always route through NativeVoiceRecognizer so
  // offline mode uses API 31+ on-device recognizer / EXTRA_PREFER_OFFLINE.
  if (isAndroidApk) {
    if (!isOnline || (useTinyAsr && Boolean(activePack))) {
      return {
        mode: 'native_offline',
        targetLang,
        tier: activePack?.tier ?? 'fast',
        preferOffline: true,
      };
    }
    return {
      mode: 'native_online',
      targetLang: requestedLang,
      preferOffline: false,
    };
  }

  // Standard web browsers cannot run Android native SpeechRecognizer offline.
  if (!isOnline) {
    return {
      mode: activePack ? 'offline_no_native' : 'offline_no_pack',
      targetLang,
      tier: activePack?.tier,
      preferOffline: true,
    };
  }

  return {
    mode: 'web_speech',
    targetLang: requestedLang,
    preferOffline: false,
  };
}

