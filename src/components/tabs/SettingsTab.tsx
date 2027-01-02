import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clipboard,
  Clock,
  Eye,
  EyeOff,
  Globe,
  History,
  Info,
  Keyboard,
  Languages,
  LayoutGrid,
  Music,
  Palette,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Vibrate,
  Volume2,
  VolumeX,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { KeyboardLayout, TalGolState } from '../../types/keyboard';
import {
  applyDefaultLayoutAssignment,
  DefaultLayoutTypeId,
  deleteExistingLayout,
  ICON_STYLE_DEFAULT_LAYOUT_ORDER,
  IconStyleLayoutFilterGroup,
  resolveAssignedDefaultLayout,
  resolveLayoutTypeOption,
} from '../../utils/layoutStudioLogic';
import { ExtraRowsSettingsSection } from './ExtraRowsSettingsSection';
import { ShortcutsSettingsSection } from './ShortcutsSettingsSection';
import { KeyboardGestureSection } from './KeyboardGestureSection';
import { KeyboardSwipeSection } from './KeyboardSwipeSection';
import { SuggestionBarOrderAndEmojiSection } from './SuggestionBarOrderAndEmojiSection';
import { TransitionSettingsSection } from './TransitionSettingsSection';
import { ThematicLongPressActionPicker } from '../ui/ThematicLongPressActionPicker';
import {
  isBengaliIndicatorLayout,
  isOtherSpacebarSwipeMode,
  LAYOUT_INDICATOR_COLOR_PALETTE,
  resolveLayoutIndicatorColor,
  spacebarActionToLongPressAction,
} from '../../utils/languageLayoutSwitch';
import {
  clampUltraBackspaceIntervalMs,
  intervalMsToSpeedSlider,
  speedSliderToIntervalMs,
} from '../../utils/ultraBackspace';
import {
  CLIPBOARD_RETENTION_OPTIONS,
  clampHapticStrength,
  getClipboardRetentionLabel,
  getHapticStrengthTierLabel,
  hapticStrengthToMs,
} from '../../utils/typingPreferences';
import { BUILT_IN_KEY_FONT_OPTIONS } from '../../utils/fontManager';

interface SettingsTabProps {
  state: TalGolState;
  activePreviewLayoutId?: string;
  onUpdateState: (updater: (prev: TalGolState) => TalGolState) => void;
  onOpenIntroWizard: () => void;
  onResetAll: () => void;
  shortcutsFocusNonce?: number;
}

type SettingsSectionId =
  | 'icon_style_default_layout'
  | 'default_theme'
  | 'default_font'
  | 'cat_suggestion_extra'
  | 'cat_key_action_feedback'
  | 'cat_smart_typing_shortcuts'
  | 'more_options'
  | 'reset_studio';

interface CompactToggleProps {
  checked: boolean;
  label: string;
  testId?: string;
  activeClass?: string;
  onChange: (next: boolean) => void;
}

const CompactToggle: React.FC<CompactToggleProps> = ({
  checked,
  label,
  testId,
  activeClass = 'bg-teal-600',
  onChange,
}) => (
  <button
    type="button"
    role="switch"
    data-testid={testId}
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 cursor-pointer ${
      checked ? `${activeClass} justify-end` : 'bg-slate-300 justify-start'
    }`}
  >
    <span className="w-5 h-5 rounded-full bg-white shadow-sm block transition-transform" />
  </button>
);

interface SettingToggleRowProps {
  title: string;
  subtext: string;
  showSubtexts: boolean;
  checked: boolean;
  onChange: (next: boolean) => void;
  icon?: React.ReactNode;
  iconClass?: string;
  toggleActiveClass?: string;
  testId?: string;
}

const SettingToggleRow: React.FC<SettingToggleRowProps> = ({
  title,
  subtext,
  showSubtexts,
  checked,
  onChange,
  icon,
  iconClass = 'bg-gradient-to-br from-slate-500 to-slate-700',
  toggleActiveClass = 'bg-teal-600',
  testId,
}) => (
  <div className="py-3 flex items-center justify-between gap-3.5">
    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
      {icon && (
        <div
          className={`w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5 sm:mt-0 ${iconClass}`}
        >
          {icon}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold text-slate-900 leading-snug">{title}</div>
        {showSubtexts && (
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{subtext}</p>
        )}
      </div>
    </div>
    <CompactToggle
      checked={checked}
      label={title}
      testId={testId}
      activeClass={toggleActiveClass}
      onChange={onChange}
    />
  </div>
);

const IconStyleSquircleGlyph: React.FC<{ typeId: DefaultLayoutTypeId }> = ({ typeId }) => {
  switch (typeId) {
    case 'bengali':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-[19px] font-black tracking-tight -mb-0.5">ক</span>
          <svg viewBox="0 0 28 14" className="w-6 h-3 fill-white/95">
            <rect x="1" y="2" width="26" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <rect x="4" y="4.5" width="3" height="2" rx="0.6" />
            <rect x="8.5" y="4.5" width="3" height="2" rx="0.6" />
            <rect x="13" y="4.5" width="3" height="2" rx="0.6" />
            <rect x="17.5" y="4.5" width="3" height="2" rx="0.6" />
            <rect x="21.5" y="4.5" width="2.5" height="2" rx="0.6" />
            <rect x="7" y="8" width="14" height="2" rx="0.8" />
          </svg>
        </div>
      );
    case 'english':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-[15px] font-black tracking-tight mb-0.5">Aa</span>
          <svg viewBox="0 0 28 14" className="w-6 h-3 fill-white/95">
            <rect x="1" y="2" width="26" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <rect x="4" y="4.5" width="3" height="2" rx="0.6" />
            <rect x="8.5" y="4.5" width="3" height="2" rx="0.6" />
            <rect x="13" y="4.5" width="3" height="2" rx="0.6" />
            <rect x="17.5" y="4.5" width="3" height="2" rx="0.6" />
            <rect x="21.5" y="4.5" width="2.5" height="2" rx="0.6" />
            <rect x="7" y="8" width="14" height="2" rx="0.8" />
          </svg>
        </div>
      );
    case 'numpad':
      return (
        <div className="flex flex-col items-center justify-center gap-0.5 leading-none">
          <div className="flex gap-1">
            <span className="w-4 h-4 rounded bg-white text-orange-600 text-[10px] font-black flex items-center justify-center shadow-xs">1</span>
            <span className="w-4 h-4 rounded bg-white text-orange-600 text-[10px] font-black flex items-center justify-center shadow-xs">2</span>
          </div>
          <span className="w-4 h-4 rounded bg-white text-orange-600 text-[10px] font-black flex items-center justify-center shadow-xs">3</span>
        </div>
      );
    case 'numpad2':
      return (
        <div className="flex flex-col items-center justify-center gap-0.5 leading-none">
          <div className="flex gap-1">
            <span className="w-4 h-4 rounded bg-white text-rose-600 text-[10px] font-black flex items-center justify-center shadow-xs">7</span>
            <span className="w-4 h-4 rounded bg-white text-rose-600 text-[10px] font-black flex items-center justify-center shadow-xs">8</span>
          </div>
          <span className="w-4 h-4 rounded bg-white text-rose-600 text-[10px] font-black flex items-center justify-center shadow-xs">9</span>
        </div>
      );
    case 'symbol':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-[11px] font-black tracking-tight mb-0.5">@#$</span>
          <svg viewBox="0 0 28 14" className="w-6 h-3 fill-white/95">
            <rect x="1" y="2" width="26" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <rect x="5" y="5" width="3" height="2" rx="0.5" />
            <rect x="10" y="5" width="3" height="2" rx="0.5" />
            <rect x="15" y="5" width="3" height="2" rx="0.5" />
            <rect x="20" y="5" width="3" height="2" rx="0.5" />
            <rect x="8" y="8.2" width="12" height="1.8" rx="0.8" />
          </svg>
        </div>
      );
    case 'symbol2':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-[11px] font-black tracking-tight mb-0.5">&amp;*%</span>
          <svg viewBox="0 0 28 14" className="w-6 h-3 fill-white/95">
            <rect x="1" y="2" width="26" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <rect x="5" y="5" width="3" height="2" rx="0.5" />
            <rect x="10" y="5" width="3" height="2" rx="0.5" />
            <rect x="15" y="5" width="3" height="2" rx="0.5" />
            <rect x="20" y="5" width="3" height="2" rx="0.5" />
            <rect x="8" y="8.2" width="12" height="1.8" rx="0.8" />
          </svg>
        </div>
      );
    case 'edit':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7 stroke-white fill-none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v18M3 12h18" />
          <path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
        </svg>
      );
    case 'edit2':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7 stroke-white fill-none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="6" y="4" width="10" height="14" rx="2" />
          <path d="M9 4h4v2H9z" />
          <rect x="12" y="11" width="7" height="8" rx="1.5" strokeDasharray="2 2" fill="rgba(255,255,255,0.2)" />
        </svg>
      );
    case 'calculator':
      return (
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[14px] font-black leading-none">
          <span>÷</span>
          <span>×</span>
          <span>+</span>
          <span>=</span>
        </div>
      );
    case 'phone':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
          <path d="M6.6 10.8a15.3 15.3 0 006.6 6.6l2.2-2.2a1 1 0 011-.24c1.1.36 2.3.56 3.6.56a1 1 0 011 1V20a1 1 0 01-1 1C10.6 21 3 13.4 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.3.2 2.5.56 3.6a1 1 0 01-.25 1l-2.2 2.2z" />
          <circle cx="15.5" cy="5.5" r="1" />
          <circle cx="18.5" cy="5.5" r="1" />
          <circle cx="18.5" cy="8.5" r="1" />
        </svg>
      );
    case 'macro':
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7 fill-white">
          <path d="M11 3L5 13h5l-1 8 7-11h-5l0-7z" />
          <rect x="15.5" y="13" width="5.5" height="2" rx="1" />
          <rect x="14.5" y="16.5" width="6.5" height="2" rx="1" />
          <rect x="16.5" y="20" width="4.5" height="2" rx="1" />
        </svg>
      );
    case 'layout_switcher':
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-7 h-7 stroke-white fill-none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 9h14l-3.5-3.5" />
          <path d="M20 15H6l3.5 3.5" />
        </svg>
      );
  }
};

const EnglishPreviewIconSvg = () => (
  <svg viewBox="0 0 24 24" className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 16L8.2 6.5 11.9 16" />
    <path d="M5.7 13h5" />
    <path d="M12.5 14.2l2.3 2.5 4.7-5.2" />
  </svg>
);

const TtIconSvg = () => (
  <svg viewBox="0 0 24 24" className="w-4.5 h-4.5" fill="currentColor">
    <path d="M4 6.5h10v2.2h-3.8V18H7.8V8.7H4V6.5zm9.5 4h7v1.9h-2.4V18h-2.2v-5.6h-2.4v-1.9z" />
  </svg>
);

const SpaceBarIconSvg = () => (
  <svg viewBox="0 0 24 24" className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 10.5v3.5h14v-3.5" />
  </svg>
);

export const SettingsTab: React.FC<SettingsTabProps> = ({
  state,
  activePreviewLayoutId,
  onUpdateState,
  onOpenIntroWizard,
  onResetAll,
  shortcutsFocusNonce,
}) => {
  const { settings, ruleSettings, sound } = state;
  const showSubtexts = Boolean(settings.showOptionSubtexts);
  const customFonts = state.customFonts ?? [];
  const retentionHours = settings.clipboardRetentionHours ?? 24;

  const [openSections, setOpenSections] = useState<Record<SettingsSectionId, boolean>>({
    icon_style_default_layout: false,
    default_theme: false,
    default_font: false,
    cat_suggestion_extra: true,
    cat_key_action_feedback: true,
    cat_smart_typing_shortcuts: true,
    more_options: false,
    reset_studio: false,
  });

  const toggleSection = (id: SettingsSectionId) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const [iconStyleFilter, setIconStyleFilter] = useState<IconStyleLayoutFilterGroup>('all');
  const [activeIconStyleTypeId, setActiveIconStyleTypeId] =
    useState<DefaultLayoutTypeId | null>(null);
  const [retentionModalOpen, setRetentionModalOpen] = useState(false);
  const [pendingDeleteLayout, setPendingDeleteLayout] = useState<KeyboardLayout | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 3000);
  };

  const updateSettings = (patch: Partial<typeof settings>) => {
    onUpdateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const updateRuleSettings = (patch: Partial<typeof ruleSettings>) => {
    onUpdateState((prev) => ({
      ...prev,
      ruleSettings: { ...prev.ruleSettings, ...patch },
    }));
  };

  const updateSound = (patch: Partial<typeof sound>) => {
    onUpdateState((prev) => ({
      ...prev,
      sound: { ...prev.sound, ...patch },
    }));
  };

  const handleSetLayoutDefaultTheme = (layoutId: string, themeId: string) => {
    onUpdateState((prev) => {
      const nextMap = { ...(prev.settings.layoutThemeMap ?? {}) };
      if (!themeId) {
        delete nextMap[layoutId];
      } else {
        nextMap[layoutId] = themeId;
      }
      return {
        ...prev,
        settings: {
          ...prev.settings,
          layoutThemeMap: nextMap,
        },
      };
    });
  };

  const handleSetLayoutDefaultFont = (layoutId: string, fontToken: string) => {
    onUpdateState((prev) => ({
      ...prev,
      layouts: prev.layouts.map((lay) => {
        if (lay.id !== layoutId) return lay;
        if (!fontToken) {
          return {
            ...lay,
            fontFamily: undefined,
            customFontId: undefined,
            customFontName: undefined,
          };
        }
        if (fontToken.startsWith('custom:')) {
          const customId = fontToken.slice('custom:'.length);
          const custom = (prev.customFonts ?? []).find((f) => f.id === customId);
          return {
            ...lay,
            fontFamily: undefined,
            customFontId: customId,
            customFontName: custom?.name,
          };
        }
        return {
          ...lay,
          fontFamily: fontToken,
          customFontId: undefined,
          customFontName: undefined,
        };
      }),
    }));
  };

  const handleConfirmDeleteLayout = (target: KeyboardLayout) => {
    const result = deleteExistingLayout(
      state.layouts,
      settings.defaultLayouts,
      target.id,
      activePreviewLayoutId || state.layouts[0]?.id || ''
    );
    if (!result.deleted) {
      setPendingDeleteLayout(null);
      showNotice('err', 'কমপক্ষে একটি লেআউট থাকতে হবে, শেষ লেআউট ডিলিট করা যাবে না');
      return;
    }
    onUpdateState((prev) => ({
      ...prev,
      layouts: result.layouts,
      settings: {
        ...prev.settings,
        defaultLayouts: result.nextDefaults,
        deletedLayoutIds: Array.from(
          new Set([...(prev.settings.deletedLayoutIds ?? []), target.id])
        ),
      },
    }));
    setPendingDeleteLayout(null);
    showNotice('ok', `"${target.name}" লেআউট ডিলিট করা হয়েছে`);
  };

  const hapticPct = clampHapticStrength(settings.hapticStrength);
  const hapticMs = hapticStrengthToMs(hapticPct);
  const ultraIntervalMs = clampUltraBackspaceIntervalMs(ruleSettings.ultraBackspaceSpeedMs);
  const ultraSpeedSliderValue = intervalMsToSpeedSlider(ultraIntervalMs);
  const shortSwipeEnabled = settings.spacebarSwipeEnabled ?? settings.spacebarCursorSwipe !== false;
  const longSwipeEnabled = settings.spacebarLongPressSwipeEnabled !== false;
  const soundEnabled = sound.enabled !== false;
  const soundVolume = Math.max(0, Math.min(100, Math.round(sound.volume ?? 70)));

  return (
    <div className="space-y-4 pb-12" data-testid="settings-tab-root">
      {/* 1. IME Setup & Active Keyboard (Direct click opens IME setup wizard) */}
      <button
        type="button"
        data-testid="ime-setup-direct-card"
        onClick={onOpenIntroWizard}
        className="w-full p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-teal-50/95 via-emerald-50/60 to-white hover:from-teal-100/80 border border-teal-200 shadow-xs flex items-center justify-between gap-3 text-left transition-all cursor-pointer active:scale-[0.995]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                IME Setup &amp; Active Keyboard
              </h2>
              <span className="px-2 py-0.5 rounded-lg bg-teal-100 text-teal-800 text-[10px] font-bold">
                {settings.imeEnabledInAndroid && settings.imeSelectedAsActive
                  ? 'Active'
                  : settings.imeEnabledInAndroid
                  ? 'Enabled'
                  : 'Setup Needed'}
              </span>
            </div>
            {showSubtexts && (
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                এখানে ক্লিক করে সরাসরি IME Setup পেজে যান এবং কিবোর্ড সক্রিয় করুন
              </p>
            )}
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-teal-700 shrink-0" />
      </button>

      {/* 2. Default layouts */}
      <div className="bg-purple-50/45 border border-purple-200 rounded-2xl shadow-xs overflow-hidden transition-all">
        <button
          type="button"
          onClick={() => toggleSection('icon_style_default_layout')}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left bg-gradient-to-r from-purple-50/90 to-white hover:bg-purple-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Default layouts
              </h2>
              {showSubtexts && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  বাংলা, ইংরেজি, নামপ্যাড, সিম্বল ও প্রতিটি স্লটের ডিফল্ট লেআউট নির্ধারণ করুন
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 border border-purple-200/80 text-purple-800 text-[11px] font-semibold shrink-0">
            <span>{openSections.icon_style_default_layout ? 'Hide' : 'Show'}</span>
            {openSections.icon_style_default_layout ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {openSections.icon_style_default_layout && (
          <div className="p-4 sm:p-6 border-t border-purple-100 bg-white/75 space-y-3.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                [
                  { id: 'all', label: `All (${ICON_STYLE_DEFAULT_LAYOUT_ORDER.length})` },
                  { id: 'main', label: 'Main' },
                  { id: 'numeric', label: 'Numeric' },
                  { id: 'symbolic', label: 'Symbolic' },
                  { id: 'utility', label: 'Utility' },
                ] as const
              ).map((tab) => {
                const selected = iconStyleFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setIconStyleFilter(tab.id)}
                    className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-xl text-xs font-bold transition-all border ${
                      selected
                        ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white border-indigo-400/60 shadow-[0_3px_10px_rgba(79,70,229,0.28)]'
                        : 'bg-white text-slate-700 border-indigo-200/75 hover:bg-indigo-50/70 shadow-xs'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5" data-testid="icon-style-default-layout-list">
              {ICON_STYLE_DEFAULT_LAYOUT_ORDER.filter(
                (meta) => iconStyleFilter === 'all' || meta.filterGroup === iconStyleFilter
              ).map((meta) => {
                const { option, layout } = resolveAssignedDefaultLayout(
                  state.layouts,
                  settings.defaultLayouts,
                  meta.typeId
                );
                const isPreviewActive = Boolean(layout && layout.id === activePreviewLayoutId);
                return (
                  <button
                    key={meta.typeId}
                    type="button"
                    data-testid={`icon-style-card-${meta.typeId}`}
                    onClick={() => setActiveIconStyleTypeId(meta.typeId)}
                    className={`w-full text-left rounded-xl border p-1.5 sm:p-3 flex items-center justify-between gap-3 transition-all shadow-[0_3px_12px_rgba(15,23,42,0.05)] hover:shadow-md active:scale-[0.995] ${meta.rowSurfaceClass}`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div
                        className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br ${meta.gradientClass} text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_rgba(30,41,59,0.22),inset_0_1.5px_2px_rgba(255,255,255,0.65)]`}
                      >
                        <IconStyleSquircleGlyph typeId={meta.typeId} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                          {option.label}
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-indigo-800/90 truncate mt-0.5">
                          {layout?.name || 'Not assigned'}
                        </div>
                      </div>
                    </div>

                    {isPreviewActive ? (
                      <span className="w-7 h-7 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Check className="w-4 h-4 stroke-[2.75]" />
                      </span>
                    ) : (
                      <ChevronRight className="w-5 h-5 text-indigo-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. Default theme (per layout) */}
      <div
        data-testid="default-theme-section"
        className="bg-pink-50/45 border border-pink-200 rounded-2xl shadow-xs overflow-hidden transition-all"
      >
        <button
          type="button"
          data-testid="default-theme-toggle-btn"
          onClick={() => toggleSection('default_theme')}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left bg-gradient-to-r from-pink-50/90 via-rose-50/55 to-white hover:bg-pink-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Palette className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Default theme
              </h2>
              {showSubtexts && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  প্রতিটি লেআউটের জন্য আলাদা ডিফল্ট থিম সেট করুন
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 border border-pink-200/80 text-pink-800 text-[11px] font-semibold shrink-0">
            <span>{openSections.default_theme ? 'Hide' : 'Show'}</span>
            {openSections.default_theme ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {openSections.default_theme && (
          <div className="p-4 sm:p-5 border-t border-pink-100 bg-white/80 space-y-2.5">
            {state.layouts.map((lay) => {
              const typeOpt = resolveLayoutTypeOption(lay);
              const assignedThemeId = settings.layoutThemeMap?.[lay.id] ?? '';
              return (
                <div
                  key={lay.id}
                  data-testid={`default-theme-row-${lay.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-pink-200/75 bg-pink-50/40 px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {lay.name}
                    </div>
                    {showSubtexts && (
                      <div className="text-[11px] text-slate-500">
                        {typeOpt.label} · {lay.languageTag === 'bn' ? 'বাংলা' : 'English'}
                      </div>
                    )}
                  </div>
                  <select
                    aria-label={`${lay.name} default theme`}
                    data-testid={`default-theme-select-${lay.id}`}
                    value={assignedThemeId}
                    onChange={(e) => handleSetLayoutDefaultTheme(lay.id, e.target.value)}
                    className="w-full sm:w-56 px-2.5 py-1.5 rounded-xl border border-pink-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-pink-500"
                  >
                    <option value="">গ্লোবাল অ্যাক্টিভ থিম</option>
                    {state.themes.map((theme) => (
                      <option key={theme.id} value={theme.id}>
                        {theme.name}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Default font (per layout) */}
      <div
        data-testid="default-font-section"
        className="bg-indigo-50/45 border border-indigo-200 rounded-2xl shadow-xs overflow-hidden transition-all"
      >
        <button
          type="button"
          data-testid="default-font-toggle-btn"
          onClick={() => toggleSection('default_font')}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left bg-gradient-to-r from-indigo-50/90 via-sky-50/55 to-white hover:bg-indigo-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Type className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Default font
              </h2>
              {showSubtexts && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  প্রতিটি লেআউটের জন্য আলাদা ডিফল্ট ফন্ট নির্ধারণ করুন
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 border border-indigo-200/80 text-indigo-800 text-[11px] font-semibold shrink-0">
            <span>{openSections.default_font ? 'Hide' : 'Show'}</span>
            {openSections.default_font ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {openSections.default_font && (
          <div className="p-4 sm:p-5 border-t border-indigo-100 bg-white/80 space-y-2.5">
            {state.layouts.map((lay) => {
              const typeOpt = resolveLayoutTypeOption(lay);
              const currentValue = lay.customFontId
                ? `custom:${lay.customFontId}`
                : lay.fontFamily ?? '';
              return (
                <div
                  key={lay.id}
                  data-testid={`default-font-row-${lay.id}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-indigo-200/75 bg-indigo-50/40 px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {lay.name}
                    </div>
                    {showSubtexts && (
                      <div className="text-[11px] text-slate-500">
                        {typeOpt.label} · {lay.languageTag === 'bn' ? 'বাংলা' : 'English'}
                      </div>
                    )}
                  </div>
                  <select
                    aria-label={`${lay.name} default font`}
                    data-testid={`default-font-select-${lay.id}`}
                    value={currentValue}
                    onChange={(e) => handleSetLayoutDefaultFont(lay.id, e.target.value)}
                    className="w-full sm:w-56 px-2.5 py-1.5 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    {BUILT_IN_KEY_FONT_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                    {customFonts.length > 0 && (
                      <optgroup label="Custom Fonts">
                        {customFonts.map((cf) => (
                          <option key={cf.id} value={`custom:${cf.id}`}>
                            {cf.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Option Subtext ON/OFF Toggle */}
      <div
        data-testid="option-subtext-toggle-card"
        className="rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-50 via-white to-sky-50/60 px-4 py-3.5 shadow-xs flex items-center justify-between gap-3.5"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Info className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 leading-snug">
              Option Subtext
            </div>
            {showSubtexts && (
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                চালু করলে প্রতিটি সেটিংস অপশনের নিচে সংক্ষিপ্ত বিবরণ দেখা যাবে
              </p>
            )}
          </div>
        </div>
        <CompactToggle
          checked={showSubtexts}
          label="Option Subtext"
          testId="setting-toggle-option-subtexts"
          activeClass="bg-sky-600"
          onChange={(v) => updateSettings({ showOptionSubtexts: v })}
        />
      </div>

      {/* Category 1: Suggestion bar & Extra rows */}
      <div
        data-testid="settings-category-suggestion-extra"
        className="bg-cyan-50/45 border border-cyan-200 rounded-2xl shadow-xs overflow-hidden transition-all"
      >
        <button
          type="button"
          onClick={() => toggleSection('cat_suggestion_extra')}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left bg-gradient-to-r from-cyan-50/90 via-sky-50/60 to-white hover:from-cyan-100/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Suggestion bar &amp; Extra rows
              </h2>
              {showSubtexts && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  সাজেশন বার, হাইলাইট, প্রিভিউ চিপ, আইকন ক্রম ও অতিরিক্ত রো সেটিংস
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/85 border border-cyan-200/80 text-cyan-800 text-[11px] font-semibold shrink-0">
            <span>{openSections.cat_suggestion_extra ? 'Hide' : 'Show'}</span>
            {openSections.cat_suggestion_extra ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {openSections.cat_suggestion_extra && (
          <div className="p-4 sm:p-5 border-t border-cyan-100 bg-white/80 space-y-3">
            <div className="divide-y divide-slate-100">
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-cyan-500 to-blue-600"
                toggleActiveClass="bg-cyan-600"
                icon={<Eye className="w-4.5 h-4.5" />}
                title="Show Suggestion Bar"
                subtext="কিবোর্ডের উপরে শব্দের সাজেশন ও টুল বার দেখাবে"
                showSubtexts={showSubtexts}
                checked={settings.showSuggestionBar}
                testId="setting-toggle-show-suggestion-bar"
                onChange={(v) => updateSettings({ showSuggestionBar: v })}
              />

              <SettingToggleRow
                iconClass="bg-gradient-to-br from-teal-500 to-emerald-600"
                toggleActiveClass="bg-teal-600"
                icon={<Sparkles className="w-4.5 h-4.5" />}
                title="Suggestion Highlight"
                subtext="সাজেশন বারের প্রধান বা নির্বাচিত শব্দটি আলাদা রঙে হাইলাইট করবে"
                showSubtexts={showSubtexts}
                checked={settings.suggestionHighlightEnabled !== false}
                testId="setting-toggle-suggestion-highlight"
                onChange={(v) => updateSettings({ suggestionHighlightEnabled: v })}
              />

              <SettingToggleRow
                iconClass="bg-gradient-to-br from-sky-500 to-indigo-600"
                toggleActiveClass="bg-sky-600"
                icon={<EyeOff className="w-4.5 h-4.5" />}
                title="Auto-Hide Suggestion Tools While Typing"
                subtext="টাইপ করার সময় টুল আইকনগুলো লুকিয়ে সাজেশনের জন্য বেশি জায়গা রাখবে"
                showSubtexts={showSubtexts}
                checked={settings.hideToolsWhileTyping}
                testId="setting-toggle-auto-hide-tools"
                onChange={(v) => updateSettings({ hideToolsWhileTyping: v })}
              />

              <SettingToggleRow
                iconClass="bg-gradient-to-br from-sky-500 to-blue-600"
                toggleActiveClass="bg-sky-600"
                icon={<EnglishPreviewIconSvg />}
                title="English preview chip"
                subtext="key label হিসেবে ইংরেজি বর্ণ ব্যবহার করা Bengali layout গুলো দিয়ে টাইপ করার সময় টাইপ করা key label গুলোর সমন্বয়ে গঠিত english word টিও suggestion bar দেখাবে"
                showSubtexts={showSubtexts}
                checked={settings.englishPreviewChipEnabled !== false}
                testId="setting-toggle-english-preview-chip"
                onChange={(v) => updateSettings({ englishPreviewChipEnabled: v })}
              />

              <SettingToggleRow
                iconClass="bg-gradient-to-br from-violet-500 to-indigo-600"
                toggleActiveClass="bg-violet-600"
                icon={<Languages className="w-4.5 h-4.5" />}
                title="বাংলা প্রিভিউ চিপ"
                subtext="ইংরেজি কিবোর্ডে ami, tumi, kemon, valo ইত্যাদি রোমানাইজড বাংলা শব্দ সাজেস্ট করবে"
                showSubtexts={showSubtexts}
                checked={settings.banglaPreviewChipEnabled !== false}
                testId="setting-toggle-bangla-preview-chip"
                onChange={(v) => updateSettings({ banglaPreviewChipEnabled: v })}
              />
            </div>

            <div className="space-y-3 pt-1">
              <SuggestionBarOrderAndEmojiSection
                state={state}
                onUpdateState={onUpdateState}
                onlyPart="order"
                showSubtexts={showSubtexts}
              />
              <ExtraRowsSettingsSection
                state={state}
                onUpdateState={onUpdateState}
                showSubtexts={showSubtexts}
              />
            </div>
          </div>
        )}
      </div>

      {/* Category 2: Key action & feedback */}
      <div
        data-testid="settings-category-key-action-feedback"
        className="bg-sky-50/45 border border-sky-200 rounded-2xl shadow-xs overflow-hidden transition-all"
      >
        <button
          type="button"
          onClick={() => toggleSection('cat_key_action_feedback')}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left bg-gradient-to-r from-sky-50/90 via-indigo-50/55 to-white hover:from-sky-100/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Key action &amp; feedback
              </h2>
              {showSubtexts && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  ব্যাকস্পেস, স্পেসবার সোয়াইপ, পপআপ, ভাইব্রেশন, সাউন্ড ও ভলিউম কার্সর সেটিংস
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/85 border border-sky-200/80 text-sky-800 text-[11px] font-semibold shrink-0">
            <span>{openSections.cat_key_action_feedback ? 'Hide' : 'Show'}</span>
            {openSections.cat_key_action_feedback ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {openSections.cat_key_action_feedback && (
          <div className="p-4 sm:p-5 border-t border-sky-100 bg-white/80 divide-y divide-slate-100">
            {/* Ultra Backspace */}
            <div className="py-1">
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-teal-500 to-cyan-600"
                toggleActiveClass="bg-teal-600"
                icon={<Zap className="w-4.5 h-4.5" />}
                title="Ultra Backspace"
                subtext="ব্যাকস্পেস চেপে ধরে বামে সোয়াইপ করে দ্রুত লেখা সিলেক্ট ও মুছুন"
                showSubtexts={showSubtexts}
                checked={Boolean(ruleSettings.ultraBackspace)}
                testId="setting-toggle-ultra-backspace"
                onChange={(v) => updateRuleSettings({ ultraBackspace: v })}
              />
              {Boolean(ruleSettings.ultraBackspace) && (
                <div
                  className="mb-2.5 rounded-xl border border-teal-200 bg-teal-50/70 p-3 space-y-1.5"
                  data-testid="ultra-backspace-speed-control"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">Selection Speed</span>
                    <span className="font-mono-tabular font-bold text-teal-700">
                      {ultraSpeedSliderValue}% · {ultraIntervalMs} ms/char
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Ultra Backspace Selection Speed"
                    min={0}
                    max={100}
                    step={1}
                    value={ultraSpeedSliderValue}
                    onChange={(e) =>
                      updateRuleSettings({
                        ultraBackspaceSpeedMs: speedSliderToIntervalMs(Number(e.target.value)),
                      })
                    }
                    className="w-full cursor-pointer accent-teal-600"
                  />
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                    <span>Slow (200 ms)</span>
                    <span>Fast (5 ms)</span>
                  </div>
                </div>
              )}
            </div>

            {/* Repeat Backspace */}
            <SettingToggleRow
              iconClass="bg-gradient-to-br from-rose-500 to-red-500"
              toggleActiveClass="bg-rose-600"
              icon={<RotateCcw className="w-4.5 h-4.5" />}
              title="Repeat Backspace"
              subtext="ব্যাকস্পেস কী চেপে ধরে রাখলে একটানা অক্ষর মুছতে থাকবে"
              showSubtexts={showSubtexts}
              checked={ruleSettings.repeatBackspaceHold}
              testId="setting-toggle-repeat-backspace"
              onChange={(v) => updateRuleSettings({ repeatBackspaceHold: v })}
            />

            {/* Spacebar short Press Swipe */}
            <div className="py-3 space-y-2.5" data-testid="spacebar-short-swipe-settings">
              <div className="flex items-center justify-between gap-3.5">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5 sm:mt-0">
                    <SpaceBarIconSvg />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900 leading-snug">
                      Spacebar short Press Swipe
                    </div>
                    {showSubtexts && (
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        স্পেসবারে হালকা সোয়াইপ করে কার্সর সরান বা অন্য অ্যাকশন চালান
                      </p>
                    )}
                  </div>
                </div>
                <CompactToggle
                  checked={shortSwipeEnabled}
                  label="Spacebar short Press Swipe"
                  activeClass="bg-teal-600"
                  onChange={(next) =>
                    updateSettings({ spacebarSwipeEnabled: next, spacebarCursorSwipe: next })
                  }
                />
              </div>
              {shortSwipeEnabled && (() => {
                const shortIsOther = isOtherSpacebarSwipeMode(settings.spacebarSwipeAction ?? 'cursor');
                const shortLeftLp = spacebarActionToLongPressAction(settings.spacebarSwipeLeftAction);
                const shortRightLp = spacebarActionToLongPressAction(settings.spacebarSwipeRightAction);
                return (
                  <div className="space-y-2.5 pl-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">Function</span>
                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            { id: 'cursor', label: 'Cursor Swipe' },
                            { id: 'other', label: 'Other Action' },
                          ] as const
                        ).map((opt) => {
                          const active = opt.id === 'other' ? shortIsOther : !shortIsOther;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`spacebar-short-mode-${opt.id}`}
                              onClick={() => {
                                if (opt.id === 'cursor') {
                                  updateSettings({
                                    spacebarSwipeAction: 'cursor',
                                    spacebarSwipeLeftAction: 'cursor',
                                    spacebarSwipeRightAction: 'cursor',
                                  });
                                } else {
                                  updateSettings({
                                    spacebarSwipeAction: 'other',
                                    spacebarSwipeLeftAction:
                                      shortLeftLp === 'None' ? 'SWITCH_NEXT_LANG' : shortLeftLp,
                                    spacebarSwipeRightAction:
                                      shortRightLp === 'None' ? 'SWITCH_NEXT_LANG' : shortRightLp,
                                  });
                                }
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                                active
                                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {shortIsOther && (
                      <div
                        data-testid="spacebar-short-directions"
                        className="space-y-2 pl-2.5 border-l-2 border-teal-200"
                      >
                        {[
                          {
                            dir: 'left' as const,
                            label: '← Left Swipe',
                            value: shortLeftLp,
                            onChange: (act: typeof shortLeftLp) =>
                              updateSettings({ spacebarSwipeLeftAction: act }),
                          },
                          {
                            dir: 'right' as const,
                            label: 'Right Swipe →',
                            value: shortRightLp,
                            onChange: (act: typeof shortRightLp) =>
                              updateSettings({ spacebarSwipeRightAction: act }),
                          },
                        ].map((row) => (
                          <div key={row.dir} className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2">
                            <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                              {row.label}
                            </span>
                            <ThematicLongPressActionPicker
                              value={row.value}
                              compact
                              testId={`spacebar-short-${row.dir}-picker`}
                              listTestId={`spacebar-short-${row.dir}-list`}
                              title={`Short Press ${row.dir === 'left' ? 'Left' : 'Right'} Swipe Action`}
                              layoutSwitchConfig={{
                                layouts: state.layouts,
                                selectedIds: settings.layoutSwitchSelectedIds ?? [],
                                onChangeSelectedIds: (nextIds) =>
                                  updateSettings({ layoutSwitchSelectedIds: nextIds }),
                              }}
                              onChange={row.onChange}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Spacebar Long Press Swipe */}
            <div className="py-3 space-y-2.5" data-testid="spacebar-long-swipe-settings">
              <div className="flex items-center justify-between gap-3.5">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5 sm:mt-0">
                    <SpaceBarIconSvg />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900 leading-snug">
                      Spacebar Long Press Swipe
                    </div>
                    {showSubtexts && (
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        স্পেসবার চেপে ধরে বামে বা ডানে সোয়াইপ করে ভাষা বদল বা অ্যাকশন চালান
                      </p>
                    )}
                  </div>
                </div>
                <CompactToggle
                  checked={longSwipeEnabled}
                  label="Spacebar Long Press Swipe"
                  activeClass="bg-indigo-600"
                  onChange={(next) => updateSettings({ spacebarLongPressSwipeEnabled: next })}
                />
              </div>
              {longSwipeEnabled && (() => {
                const longIsOther = isOtherSpacebarSwipeMode(
                  settings.spacebarLongPressSwipeAction ?? 'other'
                );
                const longLeftLp = spacebarActionToLongPressAction(
                  settings.spacebarLongPressSwipeLeftAction
                );
                const longRightLp = spacebarActionToLongPressAction(
                  settings.spacebarLongPressSwipeRightAction
                );
                return (
                  <div className="space-y-2.5 pl-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">Function</span>
                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            { id: 'cursor', label: 'Cursor Swipe' },
                            { id: 'other', label: 'Other Action' },
                          ] as const
                        ).map((opt) => {
                          const active = opt.id === 'other' ? longIsOther : !longIsOther;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`spacebar-long-mode-${opt.id}`}
                              onClick={() => {
                                if (opt.id === 'cursor') {
                                  updateSettings({
                                    spacebarLongPressSwipeAction: 'cursor',
                                    spacebarLongPressSwipeLeftAction: 'cursor',
                                    spacebarLongPressSwipeRightAction: 'cursor',
                                  });
                                } else {
                                  updateSettings({
                                    spacebarLongPressSwipeAction: 'other',
                                    spacebarLongPressSwipeLeftAction:
                                      longLeftLp === 'None' ? 'SWITCH_NEXT_LANG' : longLeftLp,
                                    spacebarLongPressSwipeRightAction:
                                      longRightLp === 'None' ? 'SWITCH_NEXT_LANG' : longRightLp,
                                  });
                                }
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                                active
                                  ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {longIsOther && (
                      <div
                        data-testid="spacebar-long-directions"
                        className="space-y-2 pl-2.5 border-l-2 border-indigo-200"
                      >
                        {[
                          {
                            dir: 'left' as const,
                            label: '← Left Swipe',
                            value: longLeftLp,
                            onChange: (act: typeof longLeftLp) =>
                              updateSettings({ spacebarLongPressSwipeLeftAction: act }),
                          },
                          {
                            dir: 'right' as const,
                            label: 'Right Swipe →',
                            value: longRightLp,
                            onChange: (act: typeof longRightLp) =>
                              updateSettings({ spacebarLongPressSwipeRightAction: act }),
                          },
                        ].map((row) => (
                          <div key={row.dir} className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2">
                            <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                              {row.label}
                            </span>
                            <ThematicLongPressActionPicker
                              value={row.value}
                              compact
                              testId={`spacebar-long-${row.dir}-picker`}
                              listTestId={`spacebar-long-${row.dir}-list`}
                              title={`Long Press ${row.dir === 'left' ? 'Left' : 'Right'} Swipe Action`}
                              layoutSwitchConfig={{
                                layouts: state.layouts,
                                selectedIds: settings.layoutSwitchSelectedIds ?? [],
                                onChangeSelectedIds: (nextIds) =>
                                  updateSettings({ layoutSwitchSelectedIds: nextIds }),
                              }}
                              onChange={row.onChange}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Language & Layout Indicator */}
            <div className="py-3 space-y-3" data-testid="language-layout-indicator-section">
              <div className="flex items-center justify-between gap-3.5">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5 sm:mt-0">
                    <span
                      className="w-3.5 h-3.5 rounded-full ring-2 ring-white shadow-sm"
                      style={{
                        backgroundColor:
                          settings.showLayoutIndicator !== false ? '#fde047' : 'rgba(255,255,255,0.4)',
                      }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900 leading-snug">
                      Language &amp; Layout Indicator
                    </div>
                    {showSubtexts && (
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        স্পেসবারে রঙিন ডট দিয়ে বর্তমান বাংলা লেআউট ও ভাষা চিহ্নিত করুন
                      </p>
                    )}
                  </div>
                </div>
                <CompactToggle
                  checked={settings.showLayoutIndicator !== false}
                  label="Language & Layout Indicator"
                  testId="layout-indicator-enabled-checkbox"
                  activeClass="bg-emerald-600"
                  onChange={(v) => updateSettings({ showLayoutIndicator: v })}
                />
              </div>

              {settings.showLayoutIndicator !== false && (
                <div className="space-y-2 pl-1">
                  <div className="text-xs font-bold text-slate-700">
                    Bengali Layout Indicator Colors
                  </div>
                  {state.layouts.filter(isBengaliIndicatorLayout).length === 0 ? (
                    <div className="text-xs text-slate-500">কোনো বাংলা লেআউট পাওয়া যায়নি।</div>
                  ) : (
                    <div className="space-y-2">
                      {state.layouts.filter(isBengaliIndicatorLayout).map((lay) => {
                        const currentColor = resolveLayoutIndicatorColor(
                          lay,
                          settings.layoutIndicatorColors,
                          state.layouts
                        );
                        const setLayoutColor = (hex: string) => {
                          updateSettings({
                            layoutIndicatorColors: {
                              ...(settings.layoutIndicatorColors ?? {}),
                              [lay.id]: hex,
                            },
                          });
                        };
                        return (
                          <div
                            key={lay.id}
                            data-testid={`layout-indicator-row-${lay.id}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-3 py-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-3 h-3 rounded-full ring-2 ring-white shadow-sm shrink-0"
                                style={{ backgroundColor: currentColor }}
                              />
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {lay.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {LAYOUT_INDICATOR_COLOR_PALETTE.map((swatch) => {
                                const active =
                                  currentColor.toLowerCase() === swatch.hex.toLowerCase();
                                return (
                                  <button
                                    key={swatch.hex}
                                    type="button"
                                    title={swatch.label}
                                    aria-label={`${lay.name} ${swatch.label}`}
                                    onClick={() => setLayoutColor(swatch.hex)}
                                    className={`w-5 h-5 rounded-full transition-transform ${
                                      active
                                        ? 'ring-2 ring-slate-900 scale-110'
                                        : 'ring-1 ring-white hover:scale-105'
                                    }`}
                                    style={{ backgroundColor: swatch.hex }}
                                  />
                                );
                              })}
                              <label
                                title="Custom Color"
                                className="w-6 h-6 rounded-lg border border-slate-300 bg-white overflow-hidden cursor-pointer flex items-center justify-center"
                              >
                                <input
                                  type="color"
                                  value={currentColor}
                                  onChange={(e) => setLayoutColor(e.target.value)}
                                  className="w-8 h-8 -m-1 cursor-pointer border-0 p-0"
                                />
                              </label>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Shift key Double tap Caps Lock */}
            <SettingToggleRow
              iconClass="bg-gradient-to-br from-blue-500 to-indigo-600"
              toggleActiveClass="bg-blue-600"
              icon={<Keyboard className="w-4.5 h-4.5" />}
              title="Shift key Double tap Caps Lock"
              subtext="শিফট কী দুবার দ্রুত চাপলে বড় হাতের অক্ষর (Caps Lock) চালু হবে"
              showSubtexts={showSubtexts}
              checked={ruleSettings.doubleTapShiftCapsLock}
              testId="setting-toggle-double-tap-caps"
              onChange={(v) => updateRuleSettings({ doubleTapShiftCapsLock: v })}
            />

            {/* Key Press Popup Preview */}
            <SettingToggleRow
              iconClass="bg-gradient-to-br from-violet-500 to-fuchsia-600"
              toggleActiveClass="bg-violet-600"
              icon={<Sparkles className="w-4.5 h-4.5" />}
              title="Key Press Popup Preview"
              subtext="কোনো কী-তে চাপ দিলে উপরে বড় করে অক্ষরের পপআপ দেখাবে"
              showSubtexts={showSubtexts}
              checked={settings.keyPopupPreview}
              testId="setting-toggle-key-popup-preview"
              onChange={(v) => updateSettings({ keyPopupPreview: v })}
            />

            {/* Key Hints Text Show */}
            <SettingToggleRow
              iconClass="bg-gradient-to-br from-amber-500 to-orange-500"
              toggleActiveClass="bg-amber-600"
              icon={<Type className="w-4.5 h-4.5" />}
              title="Key Hints Text Show"
              subtext="প্রতিটি কী-এর কোণে লং-প্রেস বা ডাবল-ট্যাপের ছোট হিন্ট অক্ষর দেখাবে"
              showSubtexts={showSubtexts}
              checked={settings.keyHintsVisible !== false}
              testId="setting-toggle-key-hints"
              onChange={(v) => updateSettings({ keyHintsVisible: v })}
            />

            {/* Haptic Vibration Feedback */}
            <div className="py-1">
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-indigo-500 to-purple-600"
                toggleActiveClass="bg-indigo-600"
                icon={<Vibrate className="w-4.5 h-4.5" />}
                title="Haptic Vibration Feedback"
                subtext="প্রতিটি কী চাপলে হালকা ভাইব্রেশন অনুভূতি দিবে"
                showSubtexts={showSubtexts}
                checked={settings.hapticFeedback}
                testId="setting-toggle-haptic"
                onChange={(v) => updateSettings({ hapticFeedback: v })}
              />
              {settings.hapticFeedback && (
                <div
                  className="mb-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 space-y-1.5"
                  data-testid="haptic-strength-control"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      Vibration তীব্রতা ({getHapticStrengthTierLabel(hapticPct)})
                    </span>
                    <span className="font-mono-tabular font-bold text-indigo-700">
                      {hapticPct}% · {hapticMs} ms
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Haptic Vibration Intensity"
                    data-testid="haptic-strength-slider"
                    min={5}
                    max={100}
                    step={1}
                    value={hapticPct}
                    onChange={(e) => {
                      const nextPct = clampHapticStrength(Number(e.target.value));
                      updateSettings({ hapticStrength: nextPct });
                      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                        try {
                          navigator.vibrate(hapticStrengthToMs(nextPct));
                        } catch {
                          // Ignore browsers that block vibrate
                        }
                      }
                    }}
                    className="w-full cursor-pointer accent-indigo-600"
                  />
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                    <span>হালকা (5%)</span>
                    <span>মাঝারি</span>
                    <span>তীব্র (100%)</span>
                  </div>
                </div>
              )}
            </div>

            {/* Key press sound on/off + volume slider */}
            <div className="py-1" data-testid="key-press-sound-control">
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-emerald-500 to-teal-600"
                toggleActiveClass="bg-emerald-600"
                icon={soundEnabled ? <Volume2 className="w-4.5 h-4.5" /> : <VolumeX className="w-4.5 h-4.5" />}
                title="Key press sound"
                subtext="টাইপ করার সময় প্রতিটি কী চাপলে শব্দ বাজাবে এবং নিচ থেকে ভলিউম নিয়ন্ত্রণ করুন"
                showSubtexts={showSubtexts}
                checked={soundEnabled}
                testId="setting-toggle-key-press-sound"
                onChange={(v) => updateSound({ enabled: v })}
              />
              <div
                className={`mb-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-1.5 transition-opacity ${
                  soundEnabled ? 'opacity-100' : 'opacity-55'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">Sound Volume</span>
                  <span className="font-mono-tabular font-bold text-emerald-700">
                    {soundVolume}%
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Key press sound volume"
                  data-testid="key-press-sound-volume-slider"
                  min={0}
                  max={100}
                  step={1}
                  disabled={!soundEnabled}
                  value={soundVolume}
                  onChange={(e) => updateSound({ volume: Number(e.target.value) })}
                  className={`w-full accent-emerald-600 ${soundEnabled ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                />
                <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                  <span>নিঃশব্দ (0%)</span>
                  <span>মাঝারি</span>
                  <span>পূর্ণ (100%)</span>
                </div>
              </div>
            </div>

            {/* Volume cursor */}
            <SettingToggleRow
              iconClass="bg-gradient-to-br from-amber-500 to-orange-600"
              toggleActiveClass="bg-amber-600"
              icon={<Volume2 className="w-4.5 h-4.5" />}
              title="Volume cursor"
              subtext="ভলিউম কী ব্যবহার করে কার্সর সামনে-পিছনে সরান"
              showSubtexts={showSubtexts}
              checked={settings.volumeCursorEnabled !== false}
              testId="setting-toggle-volume-cursor"
              onChange={(v) => updateSettings({ volumeCursorEnabled: v })}
            />

            {/* Smart volume key cursor control */}
            <SettingToggleRow
              iconClass="bg-gradient-to-br from-rose-500 to-orange-500"
              toggleActiveClass="bg-orange-600"
              icon={<Music className="w-4.5 h-4.5" />}
              title="Smart volume key cursor control"
              subtext="অডিও চলার সময় ভলিউম কী দিয়ে কার্সর সরানো বন্ধ রাখুন"
              showSubtexts={showSubtexts}
              checked={Boolean(settings.smartVolumeCursorDuringAudio)}
              testId="setting-toggle-smart-volume-cursor"
              onChange={(v) => updateSettings({ smartVolumeCursorDuringAudio: v })}
            />
          </div>
        )}
      </div>

      {/* Category 3: Smart Typing, Gesture & shortcuts */}
      <div
        data-testid="settings-category-smart-typing-shortcuts"
        className="bg-teal-50/45 border border-teal-200 rounded-2xl shadow-xs overflow-hidden transition-all"
      >
        <button
          type="button"
          onClick={() => toggleSection('cat_smart_typing_shortcuts')}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left bg-gradient-to-r from-teal-50/90 via-emerald-50/55 to-white hover:from-teal-100/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Wand2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Smart Typing, Gesture &amp; shortcuts
              </h2>
              {showSubtexts && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  সোয়াইপ জেসচার, যতিচিহ্ন, Banglish, শর্টকাট, ইনকগনিটো ও ক্লিপবোর্ড সেটিংস
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/85 border border-teal-200/80 text-teal-800 text-[11px] font-semibold shrink-0">
            <span>{openSections.cat_smart_typing_shortcuts ? 'Hide' : 'Show'}</span>
            {openSections.cat_smart_typing_shortcuts ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {openSections.cat_smart_typing_shortcuts && (
          <div className="p-4 sm:p-5 border-t border-teal-100 bg-white/80 space-y-3">
            {/* 1. Keyboard Swipe Activity & 2. Key Swipe Activity */}
            <div className="space-y-3">
              <KeyboardSwipeSection
                state={state}
                onUpdateState={onUpdateState}
                showSubtexts={showSubtexts}
              />
              <KeyboardGestureSection
                state={state}
                onUpdateState={onUpdateState}
                showSubtexts={showSubtexts}
              />
            </div>

            <div className="divide-y divide-slate-100">
              {/* 3. Remove space before punctuation */}
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-teal-500 to-emerald-600"
                toggleActiveClass="bg-teal-600"
                icon={<TtIconSvg />}
                title="Remove space before punctuation"
                subtext="যতিচিহ্নের আগে বাড়তি স্পেস থাকলে স্বয়ংক্রিয়ভাবে মুছে ঠিক করবে (URL ও কোড ফিল্ড বাদে)"
                showSubtexts={showSubtexts}
                checked={Boolean(settings.stripSpaceBeforePunctuation)}
                testId="setting-toggle-strip-space-before-punct"
                onChange={(v) => updateSettings({ stripSpaceBeforePunctuation: v })}
              />

              {/* 4. Auto space after punctuation */}
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-emerald-500 to-green-600"
                toggleActiveClass="bg-emerald-600"
                icon={<SpaceBarIconSvg />}
                title="Auto space after punctuation"
                subtext="কমা, ডট, দাঁড়ি ও বাক্য-সমাপ্তি চিহ্নের পর স্বয়ংক্রিয়ভাবে স্পেস যুক্ত হবে"
                showSubtexts={showSubtexts}
                checked={Boolean(settings.autoSpaceAfterPunctuation)}
                testId="setting-toggle-auto-space-after-punct"
                onChange={(v) => updateSettings({ autoSpaceAfterPunctuation: v })}
              />

              {/* 5. স্পেসবারে হাইলাইট সাজেশন গ্রহণ */}
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-cyan-500 to-sky-600"
                toggleActiveClass="bg-sky-600"
                icon={<SpaceBarIconSvg />}
                title="স্পেসবারে হাইলাইট সাজেশন গ্রহণ"
                subtext="টাইপ করার সময় স্পেস চাপলে সাজেশনের হাইলাইট করা শব্দটি সরাসরি ইনপুট হবে (বাংলিশ ছাড়া)"
                showSubtexts={showSubtexts}
                checked={Boolean(settings.spaceAcceptsHighlightedSuggestion)}
                testId="setting-toggle-space-accept-suggestion"
                onChange={(v) => updateSettings({ spaceAcceptsHighlightedSuggestion: v })}
              />

              {/* 6. Banglish এ তাৎক্ষণিক বাংলা রূপান্তর */}
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-purple-500 to-indigo-600"
                toggleActiveClass="bg-purple-600"
                icon={<Globe className="w-4.5 h-4.5" />}
                title="Banglish এ তাৎক্ষণিক বাংলা রূপান্তর"
                subtext="স্পেসবার চাপার অপেক্ষা না করে টাইপ করার সাথে সাথেই ইনপুটে বাংলায় রূপান্তর করুন"
                showSubtexts={showSubtexts}
                checked={Boolean(settings.banglishInstantConvert)}
                testId="setting-toggle-banglish-instant"
                onChange={(v) => updateSettings({ banglishInstantConvert: v })}
              />

              {/* 7. Text shortcuts on/off */}
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-violet-500 to-purple-600"
                toggleActiveClass="bg-violet-600"
                icon={<Zap className="w-4.5 h-4.5 fill-current" />}
                title="Text shortcuts"
                subtext="সংক্ষেপ লিখলেই সাজেশনে বড় টেক্সট আসবে (যেমন: slm → আসসালামু আলাইকুম)"
                showSubtexts={showSubtexts}
                checked={settings.textShortcutsEnabled !== false}
                testId="setting-toggle-text-shortcuts"
                onChange={(v) => updateSettings({ textShortcutsEnabled: v })}
              />
            </div>

            {/* 8. Shortcuts manager */}
            <ShortcutsSettingsSection
              state={state}
              onUpdateState={onUpdateState}
              focusNonce={shortcutsFocusNonce ?? 0}
              showSubtexts={showSubtexts}
            />

            <div className="divide-y divide-slate-100">
              {/* 9. ইনকগনিটো মোড */}
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-slate-600 to-slate-800"
                toggleActiveClass="bg-slate-700"
                icon={<EyeOff className="w-4.5 h-4.5" />}
                title="ইনকগনিটো মোড"
                subtext="হাতে বন্ধ না করা পর্যন্ত টাইপ করা শব্দ শেখা বন্ধ থাকবে"
                showSubtexts={showSubtexts}
                checked={Boolean(settings.incognitoModeEnabled)}
                testId="setting-toggle-incognito-mode"
                onChange={(v) => updateSettings({ incognitoModeEnabled: v })}
              />

              {/* 10. নম্বর, OTP ও লিংক আলাদা clip করুন */}
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-cyan-500 to-teal-600"
                toggleActiveClass="bg-cyan-600"
                icon={<Sparkles className="w-4.5 h-4.5" />}
                title="নম্বর, OTP ও লিংক আলাদা clip করুন"
                subtext="কপি করা বাক্যে OTP, নম্বর, ফোন, লিংক বা ইমেইল থাকলে প্রতিটির জন্য আলাদা ক্লিপ তৈরি করুন"
                showSubtexts={showSubtexts}
                checked={Boolean(settings.smartClipboardSplit)}
                testId="setting-toggle-smart-clipboard-split"
                onChange={(v) => updateSettings({ smartClipboardSplit: v })}
              />

              {/* 11. ইনকগনিটোতে ক্লিপবোর্ড সেভ বন্ধ */}
              <SettingToggleRow
                iconClass="bg-gradient-to-br from-rose-500 to-pink-600"
                toggleActiveClass="bg-rose-600"
                icon={<Clipboard className="w-4.5 h-4.5" />}
                title="ইনকগনিটোতে ক্লিপবোর্ড সেভ বন্ধ"
                subtext="ইনকগনিটো চালু থাকলে নতুন কপি করা ক্লিপ হিস্ট্রিতে সেভ হবে না"
                showSubtexts={showSubtexts}
                checked={Boolean(settings.incognitoBlockClipboard)}
                testId="setting-toggle-incognito-block-clipboard"
                onChange={(v) => updateSettings({ incognitoBlockClipboard: v })}
              />

              {/* 12. ক্লিপবোর্ড মোছার সময় */}
              <button
                type="button"
                data-testid="setting-clipboard-retention-btn"
                onClick={() => setRetentionModalOpen(true)}
                className="w-full py-3 flex items-center justify-between gap-3.5 text-left hover:bg-indigo-50/40 -mx-1 px-1 rounded-xl transition-colors cursor-pointer"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5 sm:mt-0">
                    <Clock className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900 leading-snug">
                      ক্লিপবোর্ড মোছার সময়
                    </div>
                    <div
                      data-testid="setting-clipboard-retention-value"
                      className="text-xs font-medium text-indigo-700 mt-0.5"
                    >
                      {getClipboardRetentionLabel(retentionHours)}
                    </div>
                    {showSubtexts && (
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        নির্দিষ্ট সময় পর পুরোনো কপি করা ক্লিপগুলো স্বয়ংক্রিয়ভাবে মুছে যাবে
                      </p>
                    )}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold shrink-0">
                  Change
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Additional existing options (kept neatly accessible) */}
      <div className="bg-slate-50/75 border border-slate-200 rounded-2xl shadow-xs overflow-hidden transition-all">
        <button
          type="button"
          onClick={() => toggleSection('more_options')}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left bg-gradient-to-r from-slate-50 to-white hover:bg-slate-100/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-600 to-slate-800 text-white flex items-center justify-center shrink-0 shadow-sm">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                Additional options
              </h2>
              {showSubtexts && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  ভয়েস ভাষা, ওয়ান-হ্যান্ডেড, ফ্লোটিং মোড, ইমোজি ফন্ট ও ট্রানজিশন সেটিংস
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/85 border border-slate-200 text-slate-700 text-[11px] font-semibold shrink-0">
            <span>{openSections.more_options ? 'Hide' : 'Show'}</span>
            {openSections.more_options ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {openSections.more_options && (
          <div className="p-4 sm:p-5 border-t border-slate-200/80 bg-white/85 space-y-3">
            <div className="divide-y divide-slate-100">
              <div className="py-3 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-900">Voice Input Language</div>
                  {showSubtexts && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      ভয়েস টাইপিংয়ের জন্য ডিফল্ট ভাষা নির্বাচন করুন
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => updateSettings({ voiceLang: 'bn-BD' })}
                    className={`px-2 py-0.5 text-xs font-semibold rounded-lg transition-colors ${
                      settings.voiceLang === 'bn-BD' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    বাংলা (BN)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSettings({ voiceLang: 'en-US' })}
                    className={`px-2 py-0.5 text-xs font-semibold rounded-lg transition-colors ${
                      settings.voiceLang === 'en-US' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    English (US)
                  </button>
                </div>
              </div>

              <div className="py-3 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-900">One-Handed Mode</div>
                  {showSubtexts && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      এক হাতে সহজে টাইপ করতে কিবোর্ড বামে বা ডানে সরান
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  {(['off', 'left', 'right'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => updateSettings({ oneHandedMode: m })}
                      className={`px-2 py-0.5 text-xs font-semibold rounded-lg capitalize transition-colors ${
                        settings.oneHandedMode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <SettingToggleRow
                iconClass="bg-gradient-to-br from-sky-500 to-cyan-600"
                toggleActiveClass="bg-sky-600"
                icon={<LayoutGrid className="w-4.5 h-4.5" />}
                title="Floating Keyboard Mode"
                subtext="কিবোর্ডকে ভাসমান অবস্থায় স্ক্রিনের যেকোনো স্থানে সরিয়ে ব্যবহার করুন"
                showSubtexts={showSubtexts}
                checked={settings.floatingMode}
                onChange={(v) => updateSettings({ floatingMode: v })}
              />

              <SettingToggleRow
                iconClass="bg-gradient-to-br from-blue-500 to-indigo-600"
                toggleActiveClass="bg-blue-600"
                icon={<Sparkles className="w-4.5 h-4.5" />}
                title="Guess Missing Letters (English)"
                subtext="ইংরেজি বানানে অক্ষর বাদ পড়লে সঠিক শব্দ অনুমান করে সাজেশন দেখাবে"
                showSubtexts={showSubtexts}
                checked={settings.guessMissingLetters !== false}
                onChange={(v) => updateSettings({ guessMissingLetters: v })}
              />

              <SettingToggleRow
                iconClass="bg-gradient-to-br from-emerald-500 to-teal-600"
                toggleActiveClass="bg-emerald-600"
                icon={<Sparkles className="w-4.5 h-4.5" />}
                title="Guess Missing Letters (Bengali)"
                subtext="বাংলা বানানে অক্ষর বাদ পড়লে সম্ভাব্য সঠিক শব্দ সাজেস্ট করবে"
                showSubtexts={showSubtexts}
                checked={settings.guessMissingLettersBengali !== false}
                onChange={(v) => updateSettings({ guessMissingLettersBengali: v })}
              />

              <SettingToggleRow
                iconClass="bg-gradient-to-br from-purple-500 to-violet-600"
                toggleActiveClass="bg-purple-600"
                icon={<Sparkles className="w-4.5 h-4.5" />}
                title="Guess Missing Letters (Banglish)"
                subtext="বাংলিশ টাইপিংয়ে অক্ষর কম-বেশি হলে সঠিক বাংলা শব্দ সাজেস্ট করবে"
                showSubtexts={showSubtexts}
                checked={settings.guessMissingLettersBanglish !== false}
                onChange={(v) => updateSettings({ guessMissingLettersBanglish: v })}
              />

              <SettingToggleRow
                iconClass="bg-gradient-to-br from-indigo-500 to-violet-600"
                toggleActiveClass="bg-indigo-600"
                icon={<History className="w-4.5 h-4.5" />}
                title="স্মার্ট আন্ডু ও রিডু"
                subtext="শব্দ, স্পেস, বিরামচিহ্ন ও এডিট অনুযায়ী ধাপে ধাপে আন্ডু/রিডু করুন (বন্ধ থাকলে ডিফল্ট সিস্টেম নিয়ম কাজ করবে)"
                showSubtexts={showSubtexts}
                checked={Boolean(settings.smartUndoRedoEnabled)}
                testId="setting-toggle-smart-undo-redo"
                onChange={(v) => updateSettings({ smartUndoRedoEnabled: v })}
              />
            </div>

            <div className="space-y-3 pt-1">
              <SuggestionBarOrderAndEmojiSection
                state={state}
                onUpdateState={onUpdateState}
                onlyPart="emoji"
                showSubtexts={showSubtexts}
              />
              <TransitionSettingsSection
                state={state}
                onUpdateState={onUpdateState}
                showSubtexts={showSubtexts}
              />
            </div>
          </div>
        )}
      </div>

      {/* Reset Studio Data (Always at the very bottom) */}
      <div
        data-testid="reset-talgol-studio-section"
        className="bg-rose-50/45 border border-rose-200 rounded-2xl shadow-xs overflow-hidden transition-all"
      >
        <button
          type="button"
          onClick={() => toggleSection('reset_studio')}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left bg-gradient-to-r from-rose-50/90 to-white hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">Reset TalGol Studio</h3>
              {showSubtexts && (
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  সব লেআউট, থিম, রুলস ও সাউন্ড সেটিংস আবার ডিফল্ট অবস্থায় ফিরিয়ে আনুন
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 border border-rose-200/80 text-rose-800 text-[11px] font-semibold shrink-0">
            <span>{openSections.reset_studio ? 'Hide' : 'Show'}</span>
            {openSections.reset_studio ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {openSections.reset_studio && (
          <div className="p-4 sm:p-6 border-t border-rose-100 bg-white/75 flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-slate-700">
              Restore default layouts, rules, themes &amp; sound settings
            </span>
            <button
              type="button"
              onClick={onResetAll}
              className="px-2 py-0.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All
            </button>
          </div>
        )}
      </div>

      {/* Clipboard Retention Selection Modal */}
      {retentionModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ক্লিপবোর্ড মোছার সময়"
          data-testid="clipboard-retention-modal"
          className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRetentionModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-indigo-200 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-xs">
                  <Clock className="w-4.5 h-4.5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  ক্লিপবোর্ড মোছার সময়
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setRetentionModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden">
              {CLIPBOARD_RETENTION_OPTIONS.map((opt) => {
                const selected = retentionHours === opt.hours;
                return (
                  <button
                    key={opt.hours}
                    type="button"
                    data-testid={`clipboard-retention-option-${opt.hours}`}
                    onClick={() => {
                      updateSettings({ clipboardRetentionHours: opt.hours });
                      setRetentionModalOpen(false);
                    }}
                    className={`w-full px-4 py-3 flex items-center justify-between text-left text-sm font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-indigo-50 text-indigo-800'
                        : 'bg-white hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {selected && <Check className="w-4.5 h-4.5 text-indigo-600" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Existing Layout Selection Modal for Icon Style Default Layout */}
      {activeIconStyleTypeId && (() => {
        const meta =
          ICON_STYLE_DEFAULT_LAYOUT_ORDER.find((m) => m.typeId === activeIconStyleTypeId) ||
          ICON_STYLE_DEFAULT_LAYOUT_ORDER[0];
        const { option, layout: currentDefaultLayout } = resolveAssignedDefaultLayout(
          state.layouts,
          settings.defaultLayouts,
          activeIconStyleTypeId
        );
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Select default layout for ${option.label}`}
            data-testid="icon-style-layout-picker"
            className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="max-w-lg w-full rounded-3xl bg-white/95 backdrop-blur-xl border border-indigo-200 shadow-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${meta.gradientClass} text-white flex items-center justify-center shrink-0 shadow-md`}
                  >
                    <IconStyleSquircleGlyph typeId={activeIconStyleTypeId} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                      Set Default {option.label} Layout
                    </h3>
                    <p className="text-xs font-semibold text-indigo-700 truncate">
                      Current: {currentDefaultLayout?.name || 'None'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close layout picker"
                  onClick={() => setActiveIconStyleTypeId(null)}
                  className="min-w-[38px] min-h-[38px] rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-[58vh] overflow-y-auto space-y-2 pr-1">
                {state.layouts.map((lay) => {
                  const isCurrent = lay.id === currentDefaultLayout?.id;
                  const typeOpt = resolveLayoutTypeOption(lay);
                  return (
                    <div
                      key={lay.id}
                      className={`w-full text-left px-2 py-1.5 rounded-xl border-2 transition-all flex items-center justify-between gap-3 ${
                        isCurrent
                          ? `bg-gradient-to-r ${typeOpt.accentGradient} text-white border-white/85 shadow-md`
                          : `${typeOpt.cardThemeClass} text-slate-900 shadow-xs`
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const { nextDefaults } = applyDefaultLayoutAssignment(
                            settings.defaultLayouts,
                            lay.id,
                            activeIconStyleTypeId
                          );
                          updateSettings({ defaultLayouts: nextDefaults });
                          setActiveIconStyleTypeId(null);
                        }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="text-sm font-extrabold truncate">{lay.name}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                              isCurrent
                                ? 'bg-white/20 text-white border-white/40'
                                : typeOpt.badgeClass
                            }`}
                          >
                            {typeOpt.label}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              isCurrent ? 'text-white/90' : 'text-slate-600'
                            }`}
                          >
                            {lay.languageTag === 'bn' ? 'বাংলা' : 'English'}
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-testid={`modal-delete-layout-${lay.id}`}
                          aria-label={`Delete ${lay.name}`}
                          title={`Delete "${lay.name}" layout`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteLayout(lay);
                          }}
                          disabled={state.layouts.length <= 1}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isCurrent
                              ? 'text-white/80 hover:text-white hover:bg-white/20'
                              : 'text-rose-500 hover:text-rose-700 hover:bg-rose-100/80'
                          } ${state.layouts.length <= 1 ? 'opacity-40 cursor-not-allowed' : ''}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                        {isCurrent && <CheckCircle2 className="w-5 h-5 shrink-0 text-amber-200" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Delete Confirmation Modal */}
      {pendingDeleteLayout && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Delete Layout"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-rose-100 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-black text-rose-950">Delete Layout?</h4>
                <p className="text-xs text-slate-500">
                  Are you sure you want to delete this layout?
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-100 text-xs font-semibold text-rose-900 break-all">
              {pendingDeleteLayout.name}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteLayout(null)}
                className="px-2 py-0.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDeleteLayout(pendingDeleteLayout)}
                className="px-2 py-0.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors shadow-xs"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notice */}
      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl text-xs font-bold shadow-lg transition-all ${
            notice.type === 'ok'
              ? 'bg-emerald-600 text-white'
              : 'bg-rose-600 text-white'
          }`}
        >
          {notice.text}
        </div>
      )}
    </div>
  );
};
