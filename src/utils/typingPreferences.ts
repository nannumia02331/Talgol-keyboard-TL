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
