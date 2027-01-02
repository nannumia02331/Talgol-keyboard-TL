import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Maximize2 } from 'lucide-react';
import { Effect3DType, PerLayoutEffectConfig, TalGolState } from '../../types/keyboard';
import {
  type Effect3DCategory,
  getBoard3DTransform,
  getKeycap3DVisualPatch,
  KEYCAP_3D_EFFECTS,
} from '../../utils/keycap3DEffects';

interface Keycap3DEffectsSectionProps {
  state: TalGolState;
  onUpdateState: (updater: (prev: TalGolState) => TalGolState) => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | Effect3DCategory; label: string }> = [
  { id: 'all', label: `All (${KEYCAP_3D_EFFECTS.length})` },
  { id: 'keycap', label: 'Keycap' },
  { id: 'perspective', label: 'Perspective' },
  { id: 'lighting', label: 'Lighting' },
];

const MiniKeyPreview: React.FC<{ id: Effect3DType; active: boolean }> = ({ id, active }) => {
  const boardTransform = getBoard3DTransform(id);
  const visual = getKeycap3DVisualPatch({
    effect3d: id,
    depth3d: 3,
    depthColor: active ? '#b45309' : '#64748b',
    accentColor: '#06b6d4',
    isPressed: false,
    keyRatio: 0.35,
  });

  const combinedTransform = [boardTransform ? 'scale(0.92)' : '', visual.transform3d ?? '']
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className="w-8 h-7 flex items-center justify-center shrink-0"
      style={{ perspective: '160px' }}
    >
      <div
        className={`w-6 h-5 rounded-md text-[10px] font-extrabold flex items-center justify-center border transition-transform ${
          active
            ? 'bg-gradient-to-b from-amber-100 to-amber-200 border-amber-500 text-amber-950'
            : 'bg-gradient-to-b from-white to-slate-100 border-slate-300 text-slate-700'
        }`}
        style={{
          transform:
            boardTransform && id !== 'tilt_perspective'
              ? `${boardTransform} ${combinedTransform}`.trim()
              : combinedTransform || (boardTransform ? 'rotateX(14deg)' : undefined),
          boxShadow: visual.extraShadows.length > 0 ? visual.extraShadows.join(', ') : undefined,
          backgroundImage: visual.extraBgOverlay,
        }}
      >
        ক
      </div>
    </div>
  );
};

export const Keycap3DEffectsSection: React.FC<Keycap3DEffectsSectionProps> = ({
  state,
  onUpdateState,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [category, setCategory] = useState<'all' | Effect3DCategory>('all');
  const effect3d = state.effect.effect3d ?? 'tactile_keycap';

  const visibleEffects = useMemo(
    () =>
      category === 'all'
        ? KEYCAP_3D_EFFECTS
        : KEYCAP_3D_EFFECTS.filter((item) => item.category === category),
    [category]
  );

  const updateEffect = (patch: Partial<PerLayoutEffectConfig>) => {
    onUpdateState((prev) => ({
      ...prev,
      effect: {
        ...prev.effect,
        ...patch,
      },
    }));
  };

  return (
    <div
      data-testid="theme-studio-3d-keycap-section"
      className="bg-amber-50/55 border border-amber-200 rounded-2xl shadow-xs overflow-hidden transition-all"
    >
      <button
        type="button"
        data-testid="toggle-3d-keycap-section-btn"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left bg-gradient-to-r from-amber-50/90 to-white hover:bg-amber-50 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Maximize2 className="w-3.5 h-3.5" />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="text-xs sm:text-sm font-bold text-slate-900">
              3D Keycap &amp; Perspective Effects
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 text-[10px] font-bold">
              {effect3d}
            </span>
          </div>
        </div>
        <span className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-amber-200 text-amber-800 text-[11px] font-semibold shrink-0">
          {isOpen ? 'Hide' : 'Show'}
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {isOpen && (
        <div className="p-3.5 sm:p-4 border-t border-amber-100 bg-white/85 space-y-3.5">
          {/* Category Filter Chips */}
          <div
            data-testid="effect-3d-category-tabs"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
          >
            {CATEGORY_TABS.map((tab) => {
              const selected = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`effect-3d-tab-${tab.id}`}
                  onClick={() => setCategory(tab.id)}
                  className={`shrink-0 whitespace-nowrap px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                    selected
                      ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white border-amber-600 shadow-xs'
                      : 'bg-white text-slate-700 border-amber-200 hover:bg-amber-50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* 32 Effect Cards Grid with mini live keycap preview */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[380px] overflow-y-auto pr-0.5">
            {visibleEffects.map((item) => {
              const active = effect3d === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`effect-3d-option-${item.id}`}
                  onClick={() => updateEffect({ effect3d: item.id })}
                  className={`text-left p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-2 ${
                    active
                      ? 'border-amber-600 bg-amber-50/85 shadow-xs ring-1 ring-amber-500'
                      : 'border-slate-200 hover:border-amber-300 bg-white'
                  }`}
                >
                  <MiniKeyPreview id={item.id} active={active} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] font-bold text-slate-900 leading-tight truncate">
                      {item.title}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 leading-snug line-clamp-2">
                      {item.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1">
              <div className="flex justify-between text-xs font-semibold text-slate-800">
                <span>3D Keycap Depth</span>
                <span className="font-mono-tabular text-amber-700">
                  {state.effect.depth3dPx ?? 4} px
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                value={state.effect.depth3dPx ?? 4}
                onChange={(e) => updateEffect({ depth3dPx: Number(e.target.value) })}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </label>

            <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1">
              <div className="flex justify-between text-xs font-semibold text-slate-800">
                <span>3D Perspective Distance</span>
                <span className="font-mono-tabular text-amber-700">
                  {state.effect.perspective3dPx ?? 750} px
                </span>
              </div>
              <input
                type="range"
                min={350}
                max={1400}
                step={50}
                value={state.effect.perspective3dPx ?? 750}
                onChange={(e) => updateEffect({ perspective3dPx: Number(e.target.value) })}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
};
