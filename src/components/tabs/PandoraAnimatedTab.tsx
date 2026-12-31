import React, { useState } from 'react';
import { Check, Pause, Play, Sparkles, Wand2, Zap } from 'lucide-react';
import {
  DEFAULT_PANDORA_ANIMATED_CONFIG,
  DEFAULT_SUGGESTION_BAR_CONFIG,
  DEFAULT_TOOLBAR_OUTLINE_CONFIG,
} from '../../data/defaultData';
import {
  PandoraAnimatedConfig,
  PandoraParticleEffect,
  TalGolState,
} from '../../types/keyboard';
import { PandoraAnimatedOverlay } from '../PandoraAnimatedOverlay';
import {
  buildPandoraAnimatedTheme,
  filterPandoraPresetsByMood,
  getContrastTextColor,
  getKeyStyleVisualMeta,
  PANDORA_ANIMATED_PRESETS,
  PANDORA_KEY_STYLE_LABELS,
  PANDORA_MOOD_CATEGORIES,
  type PandoraMoodCategory,
  type PandoraWorldPreset,
} from '../../data/pandoraAnimatedPresets';

export { PANDORA_ANIMATED_PRESETS, buildPandoraAnimatedTheme, type PandoraWorldPreset };

interface PandoraAnimatedTabProps {
  state: TalGolState;
  onUpdateState: (updater: (prev: TalGolState) => TalGolState) => void;
  onPreviewPreset?: (preset: PandoraWorldPreset) => void;
}

const PARTICLE_OPTIONS: Array<{ id: PandoraParticleEffect; label: string }> = [
  { id: 'none', label: 'None (বন্ধ)' },
  { id: 'falling_sakura', label: 'Sakura Petals 🌸' },
  { id: 'floating_hearts', label: 'Floating Hearts 💖' },
  { id: 'firefly_orbs', label: 'Firefly Orbs ✨' },
  { id: 'snowfall', label: 'Soft Snowfall ❄️' },
  { id: 'meteor_streaks', label: 'Meteor Streaks ☄️' },
  { id: 'bubble_rise', label: 'Floating Bubbles 🫧' },
  { id: 'aurora_ribbon', label: 'Aurora Ribbons 🌌' },
  { id: 'music_visualizer', label: 'Music Equalizer 🎵' },
  { id: 'butterfly_garden', label: 'Butterflies 🦋' },
  { id: 'matrix_glyphs', label: 'Bangla Matrix ⚡' },
  { id: 'diamond_sparkles', label: 'Diamond Sparkles ✦' },
  { id: 'confetti_rain', label: 'Confetti Party 🎉' },
  { id: 'rain_streaks', label: 'Neon Rain Streaks 🌧️' },
  { id: 'ember_sparks', label: 'Ember Sparks 🔥' },
  { id: 'prism_rings', label: 'Prism Pulse Rings ◎' },
  { id: 'autumn_leaves', label: 'Autumn Maple Leaves 🍁' },
];

export const PandoraAnimatedTab: React.FC<PandoraAnimatedTabProps> = ({
  state,
  onUpdateState,
  onPreviewPreset,
}) => {
  const cfg: PandoraAnimatedConfig = {
    ...DEFAULT_PANDORA_ANIMATED_CONFIG,
    ...(state.effect.pandoraAnimated ?? {}),
  };

  const [notice, setNotice] = useState<string | null>(null);
  const [selectedMood, setSelectedMood] = useState<PandoraMoodCategory>('all');
  const filteredPresets = filterPandoraPresetsByMood(PANDORA_ANIMATED_PRESETS, selectedMood);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((c) => (c === msg ? null : c)), 2400);
  };

  const updateCfg = (patch: Partial<PandoraAnimatedConfig>) => {
    onUpdateState((prev) => ({
      ...prev,
      effect: {
        ...prev.effect,
        pandoraAnimated: {
          ...DEFAULT_PANDORA_ANIMATED_CONFIG,
          ...(prev.effect.pandoraAnimated ?? {}),
          ...patch,
        },
      },
    }));
  };

  const applyAnimatedPreset = (preset: PandoraWorldPreset) => {
    onUpdateState((prev) => {
      const animatedThemeId = `theme-pandora-anim-${preset.id}`;
      const baseTheme = prev.themes.find((t) => t.id === prev.activeThemeId) ?? prev.themes[0];
      const existingAnimTheme = prev.themes.find((t) => t.id === animatedThemeId);

      const builtTheme = buildPandoraAnimatedTheme(preset, baseTheme, animatedThemeId);

      const nextThemes = existingAnimTheme
        ? prev.themes.map((t) => (t.id === animatedThemeId ? builtTheme : t))
        : [builtTheme, ...prev.themes];

      return {
        ...prev,
        themes: nextThemes,
        activeThemeId: animatedThemeId,
        settings: {
          ...prev.settings,
          layoutThemeMap: {},
        },
        effect: {
          ...prev.effect,
          pressEffectEnabled: true,
          pressEffect: preset.pressEffect,
          toolbarOutline: {
            ...DEFAULT_TOOLBAR_OUTLINE_CONFIG,
            ...(prev.effect.toolbarOutline ?? {}),
            enabled: true,
            style: preset.outlineStyle,
          },
          suggestionBarConfig: {
            ...DEFAULT_SUGGESTION_BAR_CONFIG,
            ...(prev.effect.suggestionBarConfig ?? {}),
            themeId: preset.sugThemeId,
          },
          pandoraAnimated: {
            ...DEFAULT_PANDORA_ANIMATED_CONFIG,
            ...(prev.effect.pandoraAnimated ?? {}),
            enabled: true,
            presetId: preset.id,
            particleOverlay: preset.particleOverlay,
          },
        },
      };
    });
    flash(`Applied "${preset.bnName}" Living World!`);
  };

  // Auto-cycle is handled continuously in LiveKeyboardEmulator (both Studio and IME modes)

  return (
    <div className="space-y-6">
      {/* Hero Engine Header */}
      <div className="bg-fuchsia-50/45 border border-fuchsia-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-fuchsia-700">
              <Wand2 className="w-3.5 h-3.5" />
              <span>Pandora Animated Engine</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-1 text-balance">
              Living Keyboard Worlds
            </h1>
          </div>

          <button
            type="button"
            onClick={() => updateCfg({ enabled: !cfg.enabled })}
            className={`px-2 py-1 rounded-xl text-xs font-semibold flex items-center gap-2 min-h-[28px] transition-colors ${
              cfg.enabled
                ? 'bg-fuchsia-600 hover:bg-fuchsia-700 text-white'
                : 'bg-slate-900 hover:bg-slate-800 text-white'
            }`}
          >
            {cfg.enabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {cfg.enabled ? 'Pandora Animated: ON' : 'Enable Pandora Animated'}
          </button>
        </div>

        {notice && (
          <div className="text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-xl px-3.5 py-2 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>{notice}</span>
          </div>
        )}

        {/* Sliders & Live Overlay Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
          <label>
            <span className="text-xs font-semibold text-slate-700 block mb-1">
              Particle Overlay (ভাসমান ইফেক্ট)
            </span>
            <select
              value={cfg.particleOverlay}
              onChange={(e) =>
                updateCfg({
                  enabled: e.target.value !== 'none' ? true : cfg.enabled,
                  particleOverlay: e.target.value as PandoraParticleEffect,
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium"
            >
              {PARTICLE_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 block">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700">Effect Intensity</span>
              <span className="font-mono-tabular font-bold text-fuchsia-700">{cfg.intensity}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={cfg.intensity}
              onChange={(e) => updateCfg({ intensity: Number(e.target.value) })}
              className="w-full accent-fuchsia-600"
            />
          </label>

          <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 block">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700">Animation Speed</span>
              <span className="font-mono-tabular font-bold text-fuchsia-700">{cfg.speed.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.5}
              step={0.1}
              value={cfg.speed}
              onChange={(e) => updateCfg({ speed: Number(e.target.value) })}
              className="w-full accent-fuchsia-600"
            />
          </label>

          <button
            type="button"
            onClick={() => updateCfg({ reactiveBoost: !cfg.reactiveBoost })}
            className={`px-2 py-1 rounded-xl border text-xs font-semibold flex items-center justify-between ${
              cfg.reactiveBoost
                ? 'border-fuchsia-600 bg-fuchsia-50 text-fuchsia-900'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              Typing Velocity Boost
            </span>
            <span>{cfg.reactiveBoost ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => updateCfg({ keyShimmerWave: !cfg.keyShimmerWave })}
            className={`px-2 py-1 rounded-xl border text-xs font-semibold flex items-center justify-between ${
              cfg.keyShimmerWave
                ? 'border-fuchsia-600 bg-fuchsia-50 text-fuchsia-900'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <span>Shimmer Light Sweep</span>
            <span>{cfg.keyShimmerWave ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => updateCfg({ autoCycleEnabled: !cfg.autoCycleEnabled })}
            className={`px-2 py-1 rounded-xl border text-xs font-semibold flex items-center justify-between ${
              cfg.autoCycleEnabled
                ? 'border-teal-600 bg-teal-50 text-teal-900'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <span>Auto-Cycle Worlds ({cfg.autoCycleSeconds}s)</span>
            <span>{cfg.autoCycleEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>
      </div>

      {/* Mood Filter Bar */}
      <div
        data-testid="pandora-mood-filter"
        className="flex flex-wrap items-center gap-2"
      >
        {PANDORA_MOOD_CATEGORIES.map((cat) => {
          const count = filterPandoraPresetsByMood(PANDORA_ANIMATED_PRESETS, cat.id).length;
          const active = selectedMood === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              data-testid={`pandora-mood-${cat.id}`}
              onClick={() => setSelectedMood(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-fuchsia-300 hover:bg-fuchsia-50/50'
              }`}
            >
              <span>{cat.emoji}</span>
              <span>{cat.label}</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 30 Living Animated Pandora Worlds */}
      <div
        data-testid="pandora-animated-grid"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {filteredPresets.map((preset) => {
          const isActive = cfg.enabled && cfg.presetId === preset.id;
          const angle = preset.gradientAngle ?? 135;
          const secondary = preset.secondaryAccent ?? preset.accentColor;
          const visual = getKeyStyleVisualMeta(preset);
          const isLightSurface = preset.surfaceTone === 'light';
          const isWire = preset.keyStyleVariant === 'outlined_wire';
          const isMatte = preset.keyStyleVariant === 'solid_matte';
          const enterText = getContrastTextColor(preset.accentColor);
          const spaceBg =
            isLightSurface && preset.keyBg !== 'rgba(255, 255, 255, 0.72)'
              ? preset.keyBg
              : isWire
              ? preset.keyBg
              : `linear-gradient(90deg, ${preset.accentColor}38, ${secondary}38)`;
          const spaceText =
            isLightSurface || preset.keyStyleVariant === 'retro_typewriter'
              ? preset.keyText
              : preset.keyText;
          const miniRadius = Math.min(11, Math.max(4, Math.round(visual.borderRadiusPx * 0.65)));
          return (
            <div
              key={preset.id}
              data-testid={`pandora-preset-card-${preset.id}`}
              className={`bg-white rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all shadow-xs hover:shadow-md ${
                isActive
                  ? 'border-fuchsia-600 ring-2 ring-fuchsia-500/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h2 className="text-sm font-bold text-slate-900 leading-snug">
                        {preset.bnName}
                      </h2>
                      {preset.isNew && (
                        <span className="px-1.5 py-0.5 rounded-md bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white text-[9px] font-extrabold tracking-wide uppercase">
                          New
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <p className="text-[11px] text-slate-500 truncate">{preset.name}</p>
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                        {PANDORA_KEY_STYLE_LABELS[preset.keyStyleVariant]}
                      </span>
                    </div>
                  </div>
                  {isActive && (
                    <span className="px-2 py-0.5 rounded-md bg-fuchsia-50 border border-fuchsia-200 text-[10px] font-bold text-fuchsia-700 shrink-0">
                      Live
                    </span>
                  )}
                </div>

                {/* Animated Live Thumbnail */}
                <div
                  className="relative h-28 rounded-xl overflow-hidden border p-2 flex flex-col justify-between animate-talgol-pandora-bg"
                  style={{
                    borderColor: isLightSurface
                      ? 'rgba(148, 163, 184, 0.45)'
                      : `${preset.accentColor}66`,
                    backgroundImage: `linear-gradient(${angle}deg, ${preset.gradientFrom}, ${preset.gradientTo}, ${preset.gradientFrom})`,
                    boxShadow: isLightSurface
                      ? 'inset 0 0 18px rgba(255,255,255,0.6)'
                      : `inset 0 0 22px ${secondary}28`,
                  }}
                >
                  {/* Blueprint subtle drafting grid for wireframe style */}
                  {isWire && (
                    <div
                      className="pointer-events-none absolute inset-0 opacity-20"
                      style={{
                        backgroundImage: `linear-gradient(${preset.accentColor}66 1px, transparent 1px), linear-gradient(90deg, ${preset.accentColor}66 1px, transparent 1px)`,
                        backgroundSize: '14px 14px',
                      }}
                    />
                  )}

                  {/* Top glowing suggestion/toolbar rim preview */}
                  <div
                    className="relative z-10 h-1.5 rounded-full opacity-90"
                    style={{
                      background: `linear-gradient(90deg, ${preset.accentColor}, ${secondary}, ${preset.accentColor})`,
                      boxShadow: isMatte || isLightSurface
                        ? 'none'
                        : `0 0 10px ${preset.accentColor}CC`,
                    }}
                  />

                  <PandoraAnimatedOverlay
                    config={{
                      ...cfg,
                      enabled: true,
                      particleOverlay: preset.particleOverlay,
                      intensity: isLightSurface ? 62 : 78,
                    }}
                  />

                  {/* Two-row mini Bangla keycap preview matching preset's physical key style */}
                  <div className="relative z-10 space-y-1 opacity-98">
                    <div className="grid grid-cols-7 gap-1">
                      {['ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', '⌫'].map((k) => (
                        <div
                          key={k}
                          style={{
                            backgroundColor: preset.keyBg,
                            color: preset.keyText,
                            borderColor: visual.borderColor,
                            borderWidth: visual.borderWidth,
                            borderRadius: `${miniRadius}px`,
                            boxShadow: visual.thumbnailShadow,
                          }}
                          className={`h-6 text-[10px] font-semibold flex items-center justify-center ${
                            preset.keyStyleVariant === 'glass' ? 'backdrop-blur-[2px]' : ''
                          }`}
                        >
                          {k}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      <div
                        style={{
                          backgroundColor: isLightSurface
                            ? preset.keyBg
                            : isWire
                            ? preset.keyBg
                            : `${preset.accentColor}38`,
                          color: isLightSurface ? preset.keyText : preset.keyText,
                          borderColor: visual.borderColor,
                          borderWidth: visual.borderWidth,
                          borderRadius: `${miniRadius}px`,
                          boxShadow: visual.thumbnailShadow,
                        }}
                        className="h-5 text-[9px] font-bold flex items-center justify-center col-span-2"
                      >
                        ১২৩
                      </div>
                      <div
                        style={{
                          background: spaceBg,
                          color: spaceText,
                          borderColor: visual.borderColor,
                          borderWidth: visual.borderWidth,
                          borderRadius: `${miniRadius}px`,
                          boxShadow: visual.thumbnailShadow,
                        }}
                        className="h-5 text-[9px] font-bold flex items-center justify-center col-span-4"
                      >
                        বাংলা
                      </div>
                      <div
                        style={{
                          backgroundColor: preset.accentColor,
                          color: enterText,
                          borderRadius: `${miniRadius}px`,
                        }}
                        className="h-5 text-[10px] font-extrabold flex items-center justify-center"
                      >
                        ↵
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {onPreviewPreset && (
                  <button
                    type="button"
                    onClick={() => onPreviewPreset(preset)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[30px] shrink-0 transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Preview
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => applyAnimatedPreset(preset)}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[30px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-fuchsia-600 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isActive ? 'Active World Applied' : 'Apply'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
