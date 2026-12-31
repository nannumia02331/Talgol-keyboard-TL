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

test('PANDORA_ANIMATED_PRESETS contains 30 unique, genuinely diverse living worlds', () => {
  assert.equal(PANDORA_ANIMATED_PRESETS.length, 30);
  const ids = new Set(PANDORA_ANIMATED_PRESETS.map((p) => p.id));
  assert.equal(ids.size, PANDORA_ANIMATED_PRESETS.length, 'Preset IDs must be unique');

  const removedDuplicates = [
    'electric_cyan_circuit',
    'kpop_holographic_stage',
    'nebula_prism_odyssey',
    'velvet_amethyst_royal',
    'lavender_starlight_mist',
    'golden_royal_wings',
    'crimson_phantom_flare',
    'emerald_jade_palace',
    'moonlight_lotus_pond',
    'monsoon_lightning_storm',
    'midnight_sapphire_diamond',
    'cotton_candy_clouds',
    'frost_crystal_prism',
    'mint_butterfly_meadow',
    'mint_candy_bubbles',
    'black_hole_singularity',
  ];
  for (const id of removedDuplicates) {
    assert.equal(ids.has(id), false, `Duplicate dark preset ${id} should be removed`);
  }

  const lightCount = PANDORA_ANIMATED_PRESETS.filter((p) => p.surfaceTone === 'light').length;
  const boldCount = PANDORA_ANIMATED_PRESETS.filter((p) => p.surfaceTone === 'bold').length;
  const variants = new Set(PANDORA_ANIMATED_PRESETS.map((p) => p.keyStyleVariant));
  assert.ok(lightCount >= 10, `Expected at least 10 light/pastel/paper themes, got ${lightCount}`);
  assert.ok(boldCount >= 4, `Expected at least 4 bold/graphic themes, got ${boldCount}`);
  assert.equal(variants.size, 6, 'Expected all 6 physical key style variants to be represented');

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

test('buildPandoraAnimatedTheme clears stale per-key overrides and applies style-specific visuals', () => {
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

  const swiss = PANDORA_ANIMATED_PRESETS.find((p) => p.id === 'swiss_mono_red')!;
  const builtSwiss = buildPandoraAnimatedTheme(swiss, baseTheme);
  assert.deepEqual(builtSwiss.perKeyStyles, {});
  assert.deepEqual(builtSwiss.perLayoutBackgrounds, {});
  assert.equal(builtSwiss.keyStyle.backgroundColor, '#FFFFFF');
  assert.equal(builtSwiss.keyStyle.textColor, '#09090B');
  assert.equal(builtSwiss.keyStyle.glossy, false);
  assert.equal(builtSwiss.keyStyle.cornerRadius, 6);
  assert.equal(builtSwiss.suggestionBar.textColor, '#0F172A');
  assert.equal(builtSwiss.specialKeyTextColor, getContrastTextColor(swiss.accentColor));

  const blueprint = PANDORA_ANIMATED_PRESETS.find((p) => p.id === 'architect_blueprint_wire')!;
  const builtBlueprint = buildPandoraAnimatedTheme(blueprint, baseTheme);
  assert.equal(builtBlueprint.keyStyle.keyDepth3dPx, 0);
  assert.equal(builtBlueprint.keyStyle.glossy, false);
});
