import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPandoraAnimatedTheme,
  filterPandoraPresetsByMood,
  getContrastTextColor,
  PANDORA_ANIMATED_PRESETS,
  PANDORA_MOOD_CATEGORIES,
} from '../data/pandoraAnimatedPresets';
import type { KeyboardTheme } from '../types/keyboard';

test('PANDORA_ANIMATED_PRESETS contains 30 unique stylish living worlds', () => {
  assert.equal(PANDORA_ANIMATED_PRESETS.length, 30);
  const ids = new Set(PANDORA_ANIMATED_PRESETS.map((p) => p.id));
  assert.equal(ids.size, PANDORA_ANIMATED_PRESETS.length, 'Preset IDs must be unique');

  const newCount = PANDORA_ANIMATED_PRESETS.filter((p) => p.isNew).length;
  assert.equal(newCount, 18, 'Expected 18 brand-new Pandora animated presets');

  for (const preset of PANDORA_ANIMATED_PRESETS) {
    assert.ok(preset.bnName.trim().length > 0, `Missing Bengali name for ${preset.id}`);
    assert.ok(preset.name.trim().length > 0, `Missing English name for ${preset.id}`);
    assert.ok(/^#[0-9A-Fa-f]{6}$/.test(preset.gradientFrom), `Invalid gradientFrom for ${preset.id}`);
    assert.ok(/^#[0-9A-Fa-f]{6}$/.test(preset.gradientTo), `Invalid gradientTo for ${preset.id}`);
    assert.ok(/^#[0-9A-Fa-f]{6}$/.test(preset.accentColor), `Invalid accentColor for ${preset.id}`);
    assert.ok(preset.keyBg.length > 0 && preset.keyText.length > 0, `Missing key colors for ${preset.id}`);
  }
});

test('filterPandoraPresetsByMood partitions every preset cleanly across mood categories', () => {
  assert.equal(
    filterPandoraPresetsByMood(PANDORA_ANIMATED_PRESETS, 'all').length,
    PANDORA_ANIMATED_PRESETS.length
  );
  const specificMoods = PANDORA_MOOD_CATEGORIES.filter((c) => c.id !== 'all');
  let sum = 0;
  for (const mood of specificMoods) {
    const matched = filterPandoraPresetsByMood(PANDORA_ANIMATED_PRESETS, mood.id);
    assert.ok(matched.length >= 3, `Expected at least 3 presets in mood ${mood.id}, got ${matched.length}`);
    sum += matched.length;
  }
  assert.equal(sum, PANDORA_ANIMATED_PRESETS.length);
});

test('buildPandoraAnimatedTheme clears stale per-key overrides from baseTheme', () => {
  const baseTheme: KeyboardTheme = {
    id: 'base-theme',
    name: 'All_phola_theme',
    source: 'custom',
    isFavorite: false,
    defaultBackground: {
      type: 'solid',
      solidColor: '#DCE5DD',
      gradientFrom: '#DCE5DD',
      gradientTo: '#C9D6CB',
      gradientAngle: 180,
    },
    perLayoutBackgrounds: {
      l1: {
        type: 'solid',
        solidColor: '#000000',
        gradientFrom: '#000000',
        gradientTo: '#111111',
        gradientAngle: 180,
      },
    },
    perKeyStyles: { 'en-a': { backgroundColor: '#7C3AED', textColor: '#FFFFFF' } },
    keyStyle: {
      backgroundColor: '#1E293B',
      textColor: '#FFFFFF',
      cornerRadius: 10,
      fontSize: 20,
      shadowColor: '#8B9A8E',
      shadowRadius: 2,
      textShadowColor: '#FFFFFF',
      textShadowRadius: 0,
      glossy: false,
      useGradient: true,
      gradientFrom: '#7C3AED',
      gradientTo: '#EC4899',
      keyImageUrl: 'https://example.com/old.png',
      customCss: 'opacity: 0.5;',
    },
    specialKeyBgColor: '#DC2626',
    specialKeyTextColor: '#FFFFFF',
    accentColor: '#2D6A4F',
    suggestionBar: {
      backgroundColor: '#CEDBD0',
      textColor: '#191C1A',
      animation: 'none',
      iconStyle: 'minimal',
      mediaType: 'none',
    },
  };

  const preset = PANDORA_ANIMATED_PRESETS.find((p) => p.id === 'tokyo_neon_rain')!;
  const built = buildPandoraAnimatedTheme(preset, baseTheme);

  assert.deepEqual(built.perKeyStyles, {});
  assert.deepEqual(built.perLayoutBackgrounds, {});
  assert.equal(built.keyStyle.backgroundColor, preset.keyBg);
  assert.equal(built.keyStyle.textColor, preset.keyText);
  assert.equal(built.keyStyle.useGradient, false);
  assert.equal(built.keyStyle.keyImageUrl, undefined);
  assert.equal(built.keyStyle.customCss, '');
  assert.equal(built.specialKeyBgColor, preset.accentColor);
  assert.equal(built.specialKeyTextColor, getContrastTextColor(preset.accentColor));
});

