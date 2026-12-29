import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  clampHapticStrength,
  computePunctuationEdit,
  extractSmartClipboardItems,
  getClipboardRetentionLabel,
  getHapticStrengthTierLabel,
  hasEnglishKeyLabelsInBengaliLayout,
  hapticStrengthToMs,
  isSuggestionChipHighlighted,
  loadClipboardTimestamps,
  mergeEnhancedSuggestions,
  pruneExpiredClipboardItems,
  shouldPushSmartUndoSnapshot,
} from './typingPreferences';

describe('typingPreferences helpers', () => {
  it('clamps haptic strength and scales smoothly to milliseconds', () => {
    assert.equal(clampHapticStrength(undefined), 35);
    assert.equal(clampHapticStrength(0), 5);
    assert.equal(clampHapticStrength(180), 100);
    assert.equal(hapticStrengthToMs(5), 5);
    assert.equal(hapticStrengthToMs(50), 30);
    assert.equal(hapticStrengthToMs(100), 60);
    assert.equal(getHapticStrengthTierLabel(20), 'হালকা');
    assert.equal(getHapticStrengthTierLabel(50), 'মাঝারি');
    assert.equal(getHapticStrengthTierLabel(90), 'তীব্র');
  });

  it('returns localized clipboard retention labels', () => {
    assert.equal(getClipboardRetentionLabel(24), '২৪ ঘণ্টা (১ দিন)');
    assert.equal(getClipboardRetentionLabel(0), 'কখনো স্বয়ংক্রিয়ভাবে মুছবে না');
    assert.equal(getClipboardRetentionLabel(undefined), '২৪ ঘণ্টা (১ দিন)');
  });

  it('extracts OTPs, phone numbers, URLs, and emails separately', () => {
    const sample =
      'Your OTP is 482910. Visit https://talgol.app/help or email hi@talgol.app, call +880 1712-345678';
    const extras = extractSmartClipboardItems(sample);
    assert.equal(extras.includes('482910'), true);
    assert.equal(extras.includes('https://talgol.app/help'), true);
    assert.equal(extras.includes('hi@talgol.app'), true);
    assert.equal(extras.some((x) => x.includes('1712-345678')), true);
  });

  it('strips space before punctuation and adds space after punctuation while skipping URLs', () => {
    assert.deepEqual(
      computePunctuationEdit('hello ', ',', { stripSpaceBefore: true, autoSpaceAfter: true }),
      { removeBeforeCount: 1, insertText: ', ' }
    );
    assert.deepEqual(
      computePunctuationEdit('বাংলা ', '।', { stripSpaceBefore: true, autoSpaceAfter: true }),
      { removeBeforeCount: 1, insertText: '। ' }
    );
    assert.deepEqual(
      computePunctuationEdit('https://example.com ', '.', {
        stripSpaceBefore: true,
        autoSpaceAfter: false,
      }),
      { removeBeforeCount: 0, insertText: '.' }
    );
  });

  it('prunes expired clipboard entries according to retention hours', () => {
    const now = 100 * 3600 * 1000;
    const timestamps = loadClipboardTimestamps(
      JSON.stringify({
        oldClip: now - 25 * 3600 * 1000,
        freshClip: now - 2 * 3600 * 1000,
      })
    );
    const pruned = pruneExpiredClipboardItems(['freshClip', 'oldClip', 'newClip'], timestamps, 24, now);
    assert.deepEqual(pruned.items, ['freshClip', 'newClip']);
    assert.equal(pruned.removedCount, 1);

    const neverPruned = pruneExpiredClipboardItems(['freshClip', 'oldClip'], timestamps, 0, now);
    assert.deepEqual(neverPruned.items, ['freshClip', 'oldClip']);
    assert.equal(neverPruned.removedCount, 0);
  });

  it('groups word typing for smart undo snapshots and splits at boundaries', () => {
    assert.equal(shouldPushSmartUndoSnapshot('', 'h'), true);
    assert.equal(shouldPushSmartUndoSnapshot('he', 'hel'), false);
    assert.equal(shouldPushSmartUndoSnapshot('hello', 'hello '), true);
    assert.equal(shouldPushSmartUndoSnapshot('hello ', 'hello w'), true);
    assert.equal(shouldPushSmartUndoSnapshot('hello ', 'hello'), true);
    assert.equal(shouldPushSmartUndoSnapshot('hello', 'hell'), false);
    assert.equal(shouldPushSmartUndoSnapshot('hi', 'hi,'), true);
  });

  it('detects Bengali layouts using English key labels and merges preview chips cleanly', () => {
    assert.equal(
      hasEnglishKeyLabelsInBengaliLayout({
        languageTag: 'bn',
        rows: [
          {
            keys: [
              { label: 'a', singlePress: 'া' },
              { label: 'k', singlePress: 'ক' },
              { label: 'm', singlePress: 'ম' },
              { label: 'l', singlePress: 'ল' },
              { label: 'n', singlePress: 'ন' },
            ],
          },
        ],
      }),
      true
    );
    assert.deepEqual(
      mergeEnhancedSuggestions({
        baseSuggestions: ['ami', 'amar', 'তুমি'],
        shortcutExpansions: ['আসসালামু আলাইকুম'],
        banglaPreviewChip: 'আমি',
      }),
      ['আসসালামু আলাইকুম', 'আমি', 'ami', 'amar', 'তুমি']
    );
  });

  it('highlights only the primary suggestion chip when Suggestion Highlight is on', () => {
    assert.equal(isSuggestionChipHighlighted(0, undefined), true);
    assert.equal(isSuggestionChipHighlighted(0, true), true);
    assert.equal(isSuggestionChipHighlighted(1, true), false);
    assert.equal(isSuggestionChipHighlighted(0, false), false);
    assert.equal(isSuggestionChipHighlighted(1, false), false);
  });
});
