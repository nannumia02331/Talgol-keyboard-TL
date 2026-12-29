import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clipboard,
  Clock,
  EyeOff,
  Globe,
  History,
  Languages,
  Music,
  Pencil,
  ShieldCheck,
  Sparkles,
  Volume2,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import type { AppSettings, TalGolState } from '../../types/keyboard';
import {
  CLIPBOARD_RETENTION_OPTIONS,
  getClipboardRetentionLabel,
} from '../../utils/typingPreferences';

interface ScreenshotStyleSettingsSectionProps {
  state: TalGolState;
  onUpdateState: (updater: (prev: TalGolState) => TalGolState) => void;
  onOpenShortcuts: () => void;
}

type GroupKey = 'glide_preview' | 'clipboard_privacy' | 'smart_typing' | 'undo_volume';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
function toBengaliNumber(n: number): string {
  return String(n).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

const GlideIconSvg = () => (
  <svg viewBox="0 0 24 24" className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 17c1.5-5 4-9 6-9s-1.5 8 1.5 8 4.5-6 6-4.5c1 1-.5 4 1 5" />
  </svg>
);

const GlideTrailIconSvg = () => (
  <svg viewBox="0 0 24 24" className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="9.5" cy="14.5" r="4" opacity="0.55" />
    <circle cx="12" cy="12" r="4" opacity="0.8" />
    <circle cx="14.5" cy="9.5" r="4" />
  </svg>
);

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

interface CompactToggleProps {
  checked: boolean;
  label: string;
  testId: string;
  activeClass: string;
  onChange: (next: boolean) => void;
}

const CompactToggle: React.FC<CompactToggleProps> = ({
  checked,
  label,
  testId,
  activeClass,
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

interface ColorfulSettingRowProps {
  iconClass: string;
  toggleActiveClass: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  testId: string;
  onChange: (next: boolean) => void;
}

const ColorfulSettingRow: React.FC<ColorfulSettingRowProps> = ({
  iconClass,
  toggleActiveClass,
  icon,
  title,
  description,
  checked,
  testId,
  onChange,
}) => (
  <div className="py-3 flex items-center justify-between gap-3.5">
    <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
      <div
        className={`w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5 sm:mt-0 ${iconClass}`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold text-slate-900 leading-snug">{title}</div>
        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{description}</p>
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

interface CollapsibleCardProps {
  cardClass: string;
  headerClass: string;
  badgeClass: string;
  pillClass: string;
  bodyBorderClass: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  isOpen: boolean;
  onToggle: () => void;
  testId: string;
  children: React.ReactNode;
}

const CollapsibleCard: React.FC<CollapsibleCardProps> = ({
  cardClass,
  headerClass,
  badgeClass,
  pillClass,
  bodyBorderClass,
  icon,
  title,
  subtitle,
  isOpen,
  onToggle,
  testId,
  children,
}) => (
  <div
    data-testid={testId}
    className={`border rounded-2xl shadow-xs overflow-hidden transition-all ${cardClass}`}
  >
    <button
      type="button"
      onClick={onToggle}
      className={`w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${headerClass}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm ${badgeClass}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">{title}</h2>
          <p className="text-[11px] font-medium text-slate-500 leading-snug mt-0.5">{subtitle}</p>
        </div>
      </div>
      <div
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/85 border text-[11px] font-semibold shrink-0 ${pillClass}`}
      >
        <span>{isOpen ? 'Hide' : 'Show'}</span>
        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </div>
    </button>

    {isOpen && (
      <div className={`px-4 py-1 sm:px-5 sm:py-2 border-t bg-white/80 divide-y divide-slate-100 ${bodyBorderClass}`}>
        {children}
      </div>
    )}
  </div>
);

export const ScreenshotStyleSettingsSection: React.FC<ScreenshotStyleSettingsSectionProps> = ({
  state,
  onUpdateState,
  onOpenShortcuts,
}) => {
  const { settings } = state;
  const [retentionModalOpen, setRetentionModalOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<GroupKey, boolean>>({
    glide_preview: true,
    clipboard_privacy: true,
    smart_typing: true,
    undo_volume: true,
  });

  const toggleGroup = (key: GroupKey) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    onUpdateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const shortcutCount = state.textShortcuts?.length ?? 0;
  const retentionHours = settings.clipboardRetentionHours ?? 24;

  return (
    <div data-testid="screenshot-style-settings-section" className="space-y-4">
      {/* 1. Glide Typing & Preview Chips */}
      <CollapsibleCard
        testId="settings-card-glide-preview"
        cardClass="bg-fuchsia-50/45 border-fuchsia-200"
        headerClass="bg-gradient-to-r from-fuchsia-50/90 via-purple-50/60 to-white hover:from-fuchsia-100/80"
        badgeClass="bg-gradient-to-br from-fuchsia-500 to-purple-600"
        pillClass="border-fuchsia-200/80 text-fuchsia-800"
        bodyBorderClass="border-fuchsia-100"
        icon={<Sparkles className="w-5 h-5" />}
        title="গ্লাইড টাইপিং ও প্রিভিউ চিপ"
        subtitle="সোয়াইপ লেখা ও English/বাংলা প্রিভিউ"
        isOpen={openGroups.glide_preview}
        onToggle={() => toggleGroup('glide_preview')}
      >
        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-fuchsia-500 to-purple-600"
          toggleActiveClass="bg-fuchsia-600"
          icon={<GlideIconSvg />}
          title="গ্লাইড টাইপিং"
          description="অক্ষরের ওপর দিয়ে আঙুল না তুলেই গ্লাইড করে দ্রুত শব্দ লিখুন"
          checked={settings.glideTypingEnabled !== false}
          testId="setting-toggle-glide-typing"
          onChange={(v) => updateSettings({ glideTypingEnabled: v })}
        />

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-teal-500 to-cyan-600"
          toggleActiveClass="bg-teal-600"
          icon={<GlideTrailIconSvg />}
          title="গ্লাইড ট্রেইল দেখান"
          description="গ্লাইড করার সময় আঙুলের পেছনে আলোকিত রেখা প্রদর্শন করুন"
          checked={Boolean(settings.glideTrailEnabled)}
          testId="setting-toggle-glide-trail"
          onChange={(v) =>
            onUpdateState((prev) => ({
              ...prev,
              settings: { ...prev.settings, glideTrailEnabled: v },
              effect: { ...prev.effect, swipeTrailEnabled: v },
            }))
          }
        />

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-sky-500 to-blue-600"
          toggleActiveClass="bg-sky-600"
          icon={<EnglishPreviewIconSvg />}
          title="English preview chip"
          description="key label হিসেবে ইংরেজি বর্ণ ব্যবহার করা Bengali layout গুলো দিয়ে টাইপ করার সময় টাইপ করা key label গুলোর সমন্বয়ে গঠিত english word টিও suggestion bar দেখাবে"
          checked={settings.englishPreviewChipEnabled !== false}
          testId="setting-toggle-english-preview-chip"
          onChange={(v) => updateSettings({ englishPreviewChipEnabled: v })}
        />

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-violet-500 to-indigo-600"
          toggleActiveClass="bg-violet-600"
          icon={<Languages className="w-4.5 h-4.5" />}
          title="বাংলা প্রিভিউ চিপ"
          description="ইংরেজি কিবোর্ডে ami, tumi, kemon, valo ইত্যাদি রোমানাইজড বাংলা শব্দ সাজেস্ট করবে"
          checked={settings.banglaPreviewChipEnabled !== false}
          testId="setting-toggle-bangla-preview-chip"
          onChange={(v) => updateSettings({ banglaPreviewChipEnabled: v })}
        />
      </CollapsibleCard>

      {/* 2. Clipboard, Text Shortcuts & Privacy */}
      <CollapsibleCard
        testId="settings-card-clipboard-privacy"
        cardClass="bg-indigo-50/45 border-indigo-200"
        headerClass="bg-gradient-to-r from-indigo-50/90 via-blue-50/60 to-white hover:from-indigo-100/80"
        badgeClass="bg-gradient-to-br from-indigo-500 to-blue-600"
        pillClass="border-indigo-200/80 text-indigo-800"
        bodyBorderClass="border-indigo-100"
        icon={<ShieldCheck className="w-5 h-5" />}
        title="ক্লিপবোর্ড, শর্টকাট ও ইনকগনিটো"
        subtitle="মেয়াদ, OTP/লিংক, শর্টকাট ও প্রাইভেসি"
        isOpen={openGroups.clipboard_privacy}
        onToggle={() => toggleGroup('clipboard_privacy')}
      >
        <button
          type="button"
          data-testid="setting-clipboard-retention-btn"
          onClick={() => setRetentionModalOpen(true)}
          className="w-full py-3 flex items-center justify-between gap-3.5 text-left hover:bg-indigo-50/40 -mx-1 px-1 rounded-xl transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Clock className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 leading-snug">
                ক্লিপবোর্ড মোছার সময়
              </div>
              <div
                data-testid="setting-clipboard-retention-value"
                className="text-xs font-medium text-indigo-700 mt-0.5"
              >
                {getClipboardRetentionLabel(retentionHours)}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold shrink-0">
            Change
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-cyan-500 to-teal-600"
          toggleActiveClass="bg-cyan-600"
          icon={<Sparkles className="w-4.5 h-4.5" />}
          title="নম্বর, OTP ও লিংক আলাদা করুন"
          description="কপি করা বাক্যে OTP, নম্বর, ফোন, লিংক বা ইমেইল থাকলে প্রতিটির জন্য আলাদা ক্লিপ তৈরি করুন"
          checked={Boolean(settings.smartClipboardSplit)}
          testId="setting-toggle-smart-clipboard-split"
          onChange={(v) => updateSettings({ smartClipboardSplit: v })}
        />

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-violet-500 to-purple-600"
          toggleActiveClass="bg-violet-600"
          icon={<Zap className="w-4.5 h-4.5 fill-current" />}
          title="টেক্সট শর্টকাট (Text Expansion)"
          description="সংক্ষেপ লিখলেই সাজেশনে বড় টেক্সট আসবে (যেমন: slm → আসসালামু আলাইকুম)"
          checked={settings.textShortcutsEnabled !== false}
          testId="setting-toggle-text-shortcuts"
          onChange={(v) => updateSettings({ textShortcutsEnabled: v })}
        />

        <button
          type="button"
          data-testid="setting-manage-shortcuts-btn"
          onClick={onOpenShortcuts}
          className="w-full py-3 flex items-center justify-between gap-3.5 text-left hover:bg-blue-50/40 -mx-1 px-1 rounded-xl transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Pencil className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 leading-snug">
                শর্টকাট তালিকা ও পরিচালনা
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                শর্টকাট যোগ, সম্পাদনা বা মুছুন
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold shrink-0 whitespace-nowrap">
            {toBengaliNumber(shortcutCount)}টি শর্টকাট
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </button>

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-slate-600 to-slate-800"
          toggleActiveClass="bg-slate-700"
          icon={<EyeOff className="w-4.5 h-4.5" />}
          title="ইনকগনিটো মোড"
          description="হাতে বন্ধ না করা পর্যন্ত টাইপ করা শব্দ শেখা বন্ধ থাকবে"
          checked={Boolean(settings.incognitoModeEnabled)}
          testId="setting-toggle-incognito-mode"
          onChange={(v) => updateSettings({ incognitoModeEnabled: v })}
        />

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-rose-500 to-pink-600"
          toggleActiveClass="bg-rose-600"
          icon={<Clipboard className="w-4.5 h-4.5" />}
          title="ইনকগনিটোতে ক্লিপবোর্ড সেভ বন্ধ"
          description="ইনকগনিটো চালু থাকলে নতুন কপি করা ক্লিপ হিস্ট্রিতে সেভ হবে না"
          checked={Boolean(settings.incognitoBlockClipboard)}
          testId="setting-toggle-incognito-block-clipboard"
          onChange={(v) => updateSettings({ incognitoBlockClipboard: v })}
        />
      </CollapsibleCard>

      {/* 3. Smart Typing, Punctuation & Banglish */}
      <CollapsibleCard
        testId="settings-card-smart-typing"
        cardClass="bg-teal-50/45 border-teal-200"
        headerClass="bg-gradient-to-r from-teal-50/90 via-emerald-50/60 to-white hover:from-teal-100/80"
        badgeClass="bg-gradient-to-br from-teal-500 to-emerald-600"
        pillClass="border-teal-200/80 text-teal-800"
        bodyBorderClass="border-teal-100"
        icon={<Wand2 className="w-5 h-5" />}
        title="স্মার্ট টাইপিং ও যতিচিহ্ন"
        subtitle="অটো-স্পেস, সাজেশন ও তাৎক্ষণিক Banglish"
        isOpen={openGroups.smart_typing}
        onToggle={() => toggleGroup('smart_typing')}
      >
        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-teal-500 to-emerald-600"
          toggleActiveClass="bg-teal-600"
          icon={<TtIconSvg />}
          title="যতিচিহ্নের আগের স্পেস মুছুন"
          description="যতিচিহ্নের আগে বাড়তি স্পেস থাকলে স্বয়ংক্রিয়ভাবে মুছে ঠিক করবে (URL ও কোড ফিল্ড বাদে)"
          checked={Boolean(settings.stripSpaceBeforePunctuation)}
          testId="setting-toggle-strip-space-before-punct"
          onChange={(v) => updateSettings({ stripSpaceBeforePunctuation: v })}
        />

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-emerald-500 to-green-600"
          toggleActiveClass="bg-emerald-600"
          icon={<SpaceBarIconSvg />}
          title="যতিচিহ্নের পর অটো-স্পেস"
          description="কমা, ডট, দাঁড়ি ও বাক্য-সমাপ্তি চিহ্নের পর স্বয়ংক্রিয়ভাবে স্পেস যুক্ত হবে"
          checked={Boolean(settings.autoSpaceAfterPunctuation)}
          testId="setting-toggle-auto-space-after-punct"
          onChange={(v) => updateSettings({ autoSpaceAfterPunctuation: v })}
        />

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-cyan-500 to-sky-600"
          toggleActiveClass="bg-sky-600"
          icon={<SpaceBarIconSvg />}
          title="স্পেসবারে হাইলাইট সাজেশন গ্রহণ"
          description="টাইপ করার সময় স্পেস চাপলে সাজেশনের হাইলাইট করা শব্দটি সরাসরি ইনপুট হবে (বাংলিশ ছাড়া)"
          checked={Boolean(settings.spaceAcceptsHighlightedSuggestion)}
          testId="setting-toggle-space-accept-suggestion"
          onChange={(v) => updateSettings({ spaceAcceptsHighlightedSuggestion: v })}
        />

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-purple-500 to-indigo-600"
          toggleActiveClass="bg-purple-600"
          icon={<Globe className="w-4.5 h-4.5" />}
          title="Banglish এ তাৎক্ষণিক বাংলা রূপান্তর"
          description="স্পেসবার চাপার অপেক্ষা না করে টাইপ করার সাথে সাথেই ইনপুটে বাংলায় রূপান্তর করুন"
          checked={Boolean(settings.banglishInstantConvert)}
          testId="setting-toggle-banglish-instant"
          onChange={(v) => updateSettings({ banglishInstantConvert: v })}
        />
      </CollapsibleCard>

      {/* 4. Smart Undo/Redo & Volume Cursor Control */}
      <CollapsibleCard
        testId="settings-card-undo-volume"
        cardClass="bg-amber-50/45 border-amber-200"
        headerClass="bg-gradient-to-r from-amber-50/90 via-orange-50/60 to-white hover:from-amber-100/80"
        badgeClass="bg-gradient-to-br from-amber-500 to-orange-600"
        pillClass="border-amber-200/80 text-amber-800"
        bodyBorderClass="border-amber-100"
        icon={<Volume2 className="w-5 h-5" />}
        title="স্মার্ট আন্ডু ও ভলিউম কার্সর"
        subtitle="Undo/Redo ও ভলিউম কী কার্সর কন্ট্রোল"
        isOpen={openGroups.undo_volume}
        onToggle={() => toggleGroup('undo_volume')}
      >
        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-indigo-500 to-violet-600"
          toggleActiveClass="bg-indigo-600"
          icon={<History className="w-4.5 h-4.5" />}
          title="স্মার্ট আন্ডু ও রিডু"
          description="শব্দ, স্পেস, বিরামচিহ্ন ও এডিট অনুযায়ী ধাপে ধাপে আন্ডু/রিডু করুন (বন্ধ থাকলে ডিফল্ট সিস্টেম নিয়ম কাজ করবে)"
          checked={Boolean(settings.smartUndoRedoEnabled)}
          testId="setting-toggle-smart-undo-redo"
          onChange={(v) => updateSettings({ smartUndoRedoEnabled: v })}
        />

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-amber-500 to-orange-600"
          toggleActiveClass="bg-amber-600"
          icon={<Volume2 className="w-4.5 h-4.5" />}
          title="ভলিউম কার্সর"
          description="ভলিউম কী ব্যবহার করে কার্সর সামনে-পিছনে সরান"
          checked={settings.volumeCursorEnabled !== false}
          testId="setting-toggle-volume-cursor"
          onChange={(v) => updateSettings({ volumeCursorEnabled: v })}
        />

        <ColorfulSettingRow
          iconClass="bg-gradient-to-br from-rose-500 to-orange-500"
          toggleActiveClass="bg-orange-600"
          icon={<Music className="w-4.5 h-4.5" />}
          title="স্মার্ট ভলিউম কী কার্সর কন্ট্রোল"
          description="অডিও চলার সময় ভলিউম কী দিয়ে কার্সর সরানো বন্ধ রাখুন"
          checked={Boolean(settings.smartVolumeCursorDuringAudio)}
          testId="setting-toggle-smart-volume-cursor"
          onChange={(v) => updateSettings({ smartVolumeCursorDuringAudio: v })}
        />
      </CollapsibleCard>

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
    </div>
  );
};
