import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  clampHapticStrength,
  computePunctuationEdit,
  extractSmartClipboardItems,
  getClipboardRetentionLabel,
  getHapticStrengthTierLabel,
  hapticStrengthToMs,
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
});
