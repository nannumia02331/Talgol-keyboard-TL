export interface ClipboardRetentionOption {
  hours: number;
  label: string;
}

export const CLIPBOARD_RETENTION_OPTIONS: ClipboardRetentionOption[] = [
  { hours: 1, label: '১ ঘণ্টা' },
  { hours: 6, label: '৬ ঘণ্টা' },
  { hours: 12, label: '১২ ঘণ্টা' },
  { hours: 24, label: '২৪ ঘণ্টা (১ দিন)' },
  { hours: 72, label: '৩ দিন (৭২ ঘণ্টা)' },
  { hours: 168, label: '৭ দিন (১ সপ্তাহ)' },
  { hours: 0, label: 'কখনো স্বয়ংক্রিয়ভাবে মুছবে না' },
];

export function getClipboardRetentionLabel(hours?: number): string {
  const target = typeof hours === 'number' && Number.isFinite(hours) ? hours : 24;
  return (
    CLIPBOARD_RETENTION_OPTIONS.find((opt) => opt.hours === target)?.label ??
    `${target} ঘণ্টা`
  );
}

/** Clamps haptic feedback strength percentage into [5, 100]. */
export function clampHapticStrength(value?: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 35;
  return Math.max(5, Math.min(100, Math.round(value)));
}

/** Converts haptic strength percentage (5-100%) to a realistic vibration duration in ms (5-60ms). */
export function hapticStrengthToMs(value?: number): number {
  const pct = clampHapticStrength(value);
  return Math.max(5, Math.round((pct / 100) * 60));
}

export function getHapticStrengthTierLabel(value?: number): string {
  const pct = clampHapticStrength(value);
  if (pct <= 33) return 'হালকা';
  if (pct <= 67) return 'মাঝারি';
  return 'তীব্র';
}

const URL_REGEX = /https?:\/\/[^\s<>'"]+/gi;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_OR_OTP_REGEX = /(?:\+?\d[\d\s-]{6,15}\d|\b\d{4,8}\b)/g;

/**
 * Extracts OTPs, numbers, phone numbers, URLs, and emails from copied text
 * as separate clipboard entries while keeping the original text first.
 */
export function extractSmartClipboardItems(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  const extras: string[] = [];
  const seen = new Set<string>([trimmed]);

  const pushUnique = (candidate: string) => {
    const clean = candidate.trim().replace(/[.,;:!?)]+$/, '');
    if (!clean || clean.length < 3 || seen.has(clean)) return;
    seen.add(clean);
    extras.push(clean);
  };

  for (const match of trimmed.match(URL_REGEX) ?? []) pushUnique(match);
  for (const match of trimmed.match(EMAIL_REGEX) ?? []) pushUnique(match);
  for (const match of trimmed.match(PHONE_OR_OTP_REGEX) ?? []) {
    const digitsOnly = match.replace(/\D/g, '');
    if (digitsOnly.length >= 4 && digitsOnly.length <= 15) {
      pushUnique(digitsOnly.length <= 8 && !match.includes('+') ? digitsOnly : match.trim());
    }
  }

  return extras.slice(0, 6);
}

const PUNCTUATION_STRIP_SET = new Set([',', '.', '!', '?', ';', ':', '।']);
const URL_OR_CODE_TAIL_REGEX = /(?:https?:\/\/|www\.|[a-zA-Z0-9_]+\.[a-zA-Z]{2,}|[{};=<>`\\])$/;

/**
 * Computes replacement text when typing a punctuation character, honoring:
 * - stripSpaceBeforePunctuation (skips URL/code-like tokens)
 * - autoSpaceAfterPunctuation
 */
export function computePunctuationEdit(
  beforeCursor: string,
  punctChar: string,
  options: { stripSpaceBefore?: boolean; autoSpaceAfter?: boolean }
): { removeBeforeCount: number; insertText: string } {
  const isPunct = PUNCTUATION_STRIP_SET.has(punctChar);
  if (!isPunct) return { removeBeforeCount: 0, insertText: punctChar };

  let removeBeforeCount = 0;
  if (options.stripSpaceBefore && beforeCursor.endsWith(' ')) {
    const trimmedTail = beforeCursor.trimEnd();
    if (trimmedTail.length > 0 && !URL_OR_CODE_TAIL_REGEX.test(trimmedTail)) {
      let idx = beforeCursor.length - 1;
      while (idx >= 0 && beforeCursor[idx] === ' ') {
        removeBeforeCount += 1;
        idx -= 1;
      }
    }
  }

  const insertText = options.autoSpaceAfter ? `${punctChar} ` : punctChar;
  return { removeBeforeCount, insertText };
}

export const CLIPBOARD_TIMESTAMPS_STORAGE_KEY = 'talgol_clipboard_timestamps_v1';

export function loadClipboardTimestamps(raw: string | null | undefined): Record<string, number> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

/**
 * Prunes clipboard items older than `retentionHours`.
 * `retentionHours <= 0` disables auto-expiration completely.
 * Items without a recorded timestamp are assigned `nowMs` so existing clips
 * aren't wiped abruptly on upgrade.
 */
export function pruneExpiredClipboardItems(
  items: string[],
  timestamps: Record<string, number>,
  retentionHours?: number,
  nowMs: number = Date.now()
): { items: string[]; timestamps: Record<string, number>; removedCount: number } {
  const hours =
    typeof retentionHours === 'number' && Number.isFinite(retentionHours)
      ? retentionHours
      : 24;
  const nextTimestamps: Record<string, number> = {};
  if (hours <= 0) {
    for (const item of items) {
      nextTimestamps[item] = timestamps[item] ?? nowMs;
    }
    return { items, timestamps: nextTimestamps, removedCount: 0 };
  }

  const maxAgeMs = hours * 3600 * 1000;
  const nextItems: string[] = [];
  let removedCount = 0;

  for (const item of items) {
    const savedAt = timestamps[item];
    if (typeof savedAt === 'number' && nowMs - savedAt > maxAgeMs) {
      removedCount += 1;
      continue;
    }
    nextItems.push(item);
    nextTimestamps[item] = savedAt ?? nowMs;
  }

  return { items: nextItems, timestamps: nextTimestamps, removedCount };
}

const SMART_UNDO_BOUNDARY_RE = /[\s\n.,!?;:()[\]{}"'।]/;

/**
 * Determines whether a text transition should create a new undo snapshot
 * when Smart Undo/Redo is enabled. Groups consecutive word characters so Undo
 * steps back by word/space/punctuation rather than one character at a time.
 */
export function shouldPushSmartUndoSnapshot(prevText: string, nextText: string): boolean {
  if (prevText === nextText) return false;
  if (!prevText || !nextText) return true;
  const diff = nextText.length - prevText.length;
  if (Math.abs(diff) !== 1) return true;

  if (diff === 1) {
    // Check inserted char
    const prevLast = prevText[prevText.length - 1] ?? '';
    let i = 0;
    while (i < prevText.length && prevText[i] === nextText[i]) i += 1;
    const inserted = nextText[i] ?? '';
    if (SMART_UNDO_BOUNDARY_RE.test(inserted)) return true;
    if (SMART_UNDO_BOUNDARY_RE.test(prevLast) && i === prevText.length) return true;
    return false;
  }

  // diff === -1 (single char delete)
  let i = 0;
  while (i < nextText.length && prevText[i] === nextText[i]) i += 1;
  const deleted = prevText[i] ?? '';
  return SMART_UNDO_BOUNDARY_RE.test(deleted);
}

/**
 * Detects whether a Bengali layout uses English ASCII letter labels on its keys
 * (such as phonetic/Bangla-on-QWERTY layouts) so the English preview chip applies.
 */
export function hasEnglishKeyLabelsInBengaliLayout(layout: {
  languageTag?: string;
  name?: string;
  rows: Array<{ keys: Array<{ label?: string; singlePress?: string }> }>;
}): boolean {
  const isBn =
    layout.languageTag === 'bn' ||
    layout.rows.some((r) =>
      r.keys.some((k) => /[\u0980-\u09FF]/.test(k.singlePress || ''))
    );
  if (!isBn) return false;
  let asciiLabelCount = 0;
  for (const r of layout.rows) {
    for (const k of r.keys) {
      if (k.label && /^[a-zA-Z]$/.test(k.label.trim())) {
        asciiLabelCount += 1;
      }
    }
  }
  return asciiLabelCount >= 5;
}

/**
 * Merges optional English / Bangla preview chips and matching text-shortcut
 * expansions into the live suggestion list without duplicating entries.
 */
export function mergeEnhancedSuggestions(params: {
  baseSuggestions: string[];
  shortcutExpansions?: string[];
  englishPreviewChip?: string | null;
  banglaPreviewChip?: string | null;
  maxItems?: number;
}): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const push = (val: string | null | undefined) => {
    const clean = val?.trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    out.push(clean);
  };

  for (const exp of params.shortcutExpansions ?? []) push(exp);
  push(params.englishPreviewChip);
  push(params.banglaPreviewChip);
  for (const sug of params.baseSuggestions) push(sug);

  return out.slice(0, params.maxItems ?? 14);
}

/**
 * Returns whether the suggestion chip at the given index should display the
 * primary highlight style. Highlighting is enabled by default when unset.
 */
export function isSuggestionChipHighlighted(
  index: number,
  suggestionHighlightEnabled?: boolean
): boolean {
  return index === 0 && suggestionHighlightEnabled !== false;
}
