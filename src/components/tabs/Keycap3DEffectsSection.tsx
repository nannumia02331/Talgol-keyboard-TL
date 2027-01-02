import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Maximize2 } from 'lucide-react';
import { Effect3DType, PerLayoutEffectConfig, TalGolState } from '../../types/keyboard';

interface Keycap3DEffectsSectionProps {
  state: TalGolState;
  onUpdateState: (updater: (prev: TalGolState) => TalGolState) => void;
}

const EFFECT_3D_ITEMS: Array<{ id: Effect3DType; title: string; desc: string }> = [
  { id: 'none', title: 'Flat 2D', desc: 'Clean planar keys' },
  { id: 'tactile_keycap', title: '3D Tactile Keycap', desc: 'Physical raised bottom lip' },
  { id: 'tilt_perspective', title: '3D Perspective Tilt', desc: 'Tilted keyboard plane' },
  { id: 'floating_elevate', title: '3D Floating Lift', desc: 'Keys rise & cast deep shadow' },
  { id: 'isometric_block', title: 'Isometric 3D Block', desc: 'Sculpted side-wall extrusion' },
  { id: 'flip_card', title: '3D Card Flip', desc: 'Rotational depth snap' },
  { id: 'convex_cushion', title: '3D Convex Cushion', desc: 'Puffed glossy pillow keycap' },
  { id: 'concave_dish', title: '3D Sculpted Dish', desc: 'Ergonomic inward dish keycap' },
  { id: 'neon_bevel_3d', title: '3D Neon Bevel', desc: 'Luminous 3D accent bevel' },
  { id: 'layered_deck_3d', title: '3D Layered Deck', desc: 'Multi-step pedestal shadow' },
  { id: 'tilted_stadium_3d', title: '3D Stadium Curve', desc: 'Deep angled amphitheater plane' },
  { id: 'arcade_plunger_3d', title: '3D Arcade Plunger', desc: 'Extra-tall chunky push cap' },
];

export const Keycap3DEffectsSection: React.FC<Keycap3DEffectsSectionProps> = ({
  state,
  onUpdateState,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const effect3d = state.effect.effect3d ?? 'tactile_keycap';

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
        <div className="p-3.5 sm:p-4 border-t border-amber-100 bg-white/80 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {EFFECT_3D_ITEMS.map((item) => {
              const active = effect3d === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`effect-3d-option-${item.id}`}
                  onClick={() => updateEffect({ effect3d: item.id })}
                  className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'border-amber-600 bg-amber-50/75 shadow-xs ring-1 ring-amber-500'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{item.title}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">{item.desc}</div>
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
