import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  Clipboard,
  Clock,
  EyeOff,
  Globe,
  History,
  Languages,
  Music,
  Pencil,
  Sparkles,
  Volume2,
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

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
function toBengaliNumber(n: number): string {
  return String(n).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

const GlideIconSvg = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 17c1.5-5 4-9 6-9s-1.5 8 1.5 8 4.5-6 6-4.5c1 1-.5 4 1 5" />
  </svg>
);

const GlideTrailIconSvg = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="9.5" cy="14.5" r="4.2" opacity="0.55" />
    <circle cx="12" cy="12" r="4.2" opacity="0.8" />
    <circle cx="14.5" cy="9.5" r="4.2" />
  </svg>
);

const EnglishPreviewIconSvg = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 16L8.2 6.5 11.9 16" />
    <path d="M5.7 13h5" />
    <path d="M12.5 14.2l2.3 2.5 4.7-5.2" />
  </svg>
);

const TtIconSvg = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
    <path d="M4 6.5h10v2.2h-3.8V18H7.8V8.7H4V6.5zm9.5 4h7v1.9h-2.4V18h-2.2v-5.6h-2.4v-1.9z" />
  </svg>
);

const SpaceBarIconSvg = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 10.5v3.5h14v-3.5" />
  </svg>
);

interface PillToggleProps {
  checked: boolean;
  label: string;
  testId: string;
  onChange: (next: boolean) => void;
}

const PillToggle: React.FC<PillToggleProps> = ({ checked, label, testId, onChange }) => (
  <button
    type="button"
    role="switch"
    data-testid={testId}
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative inline-flex h-[34px] w-[62px] shrink-0 items-center rounded-full border-2 p-[3px] transition-colors cursor-pointer ${
      checked
        ? 'bg-[#2EA64E] border-[#258E41]'
        : 'bg-[#E2E6EA] border-[#CBD2D9]'
    }`}
  >
    <span
      className={`block h-[24px] w-[28px] rounded-full bg-white shadow-[0_2px_4px_rgba(15,23,42,0.18)] transition-transform duration-150 ${
        checked ? 'translate-x-[24px]' : 'translate-x-0'
      }`}
    />
  </button>
);

interface ToggleRowCardProps {
  iconBg: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  testId: string;
  onChange: (next: boolean) => void;
}

const ToggleRowCard: React.FC<ToggleRowCardProps> = ({
  iconBg,
  icon,
  title,
  description,
  checked,
  testId,
  onChange,
}) => (
  <div className="bg-white rounded-[20px] px-4 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-100/90 flex items-center gap-3.5">
    <div
      className="w-11 h-11 rounded-full text-white flex items-center justify-center shrink-0 shadow-xs"
      style={{ backgroundColor: iconBg }}
    >
      {icon}
    </div>
    <div className="flex-1 min-w-0 pr-1">
      <div className="text-[16px] font-bold text-slate-900 leading-snug">{title}</div>
      <p className="text-[12.5px] text-slate-500 mt-0.5 leading-relaxed">{description}</p>
    </div>
    <PillToggle checked={checked} label={title} testId={testId} onChange={onChange} />
  </div>
);

export const ScreenshotStyleSettingsSection: React.FC<ScreenshotStyleSettingsSectionProps> = ({
  state,
  onUpdateState,
  onOpenShortcuts,
}) => {
  const { settings } = state;
  const [retentionModalOpen, setRetentionModalOpen] = useState(false);

  const updateSettings = (patch: Partial<AppSettings>) => {
    onUpdateState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const shortcutCount = state.textShortcuts?.length ?? 0;
  const retentionHours = settings.clipboardRetentionHours ?? 24;

  return (
    <div
      data-testid="screenshot-style-settings-section"
      className="rounded-[26px] bg-[#EEF3F8] border border-slate-200/80 p-3 sm:p-4 space-y-2.5 shadow-xs"
    >
      {/* 1. Glide Typing & Trail */}
      <ToggleRowCard
        iconBg="#8E24AA"
        icon={<GlideIconSvg />}
        title="গ্লাইড টাইপিং"
        description="অক্ষরের ওপর দিয়ে আঙুল না তুলেই গ্লাইড করে দ্রুত শব্দ লিখুন"
        checked={settings.glideTypingEnabled !== false}
        testId="setting-toggle-glide-typing"
        onChange={(v) => updateSettings({ glideTypingEnabled: v })}
      />

      <ToggleRowCard
        iconBg="#00897B"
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

      {/* 2. Clipboard Retention Picker */}
      <button
        type="button"
        data-testid="setting-clipboard-retention-btn"
        onClick={() => setRetentionModalOpen(true)}
        className="w-full text-left bg-white hover:bg-slate-50/70 transition-colors rounded-[20px] px-4 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-100/90 flex items-center gap-3.5 cursor-pointer"
      >
        <div className="w-11 h-11 rounded-full bg-[#3949AB] text-white flex items-center justify-center shrink-0 shadow-xs">
          <Clock className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[16px] font-bold text-slate-900 leading-snug">
            ক্লিপবোর্ড মোছার সময়
          </div>
          <div
            data-testid="setting-clipboard-retention-value"
            className="text-[13px] text-slate-500 mt-0.5"
          >
            {getClipboardRetentionLabel(retentionHours)}
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-500 shrink-0" />
      </button>

      {/* 3. English & Bangla Preview Chips */}
      <ToggleRowCard
        iconBg="#00897B"
        icon={<EnglishPreviewIconSvg />}
        title="English preview chip"
        description="key label হিসেবে ইংরেজি বর্ণ ব্যবহার করা Bengali layout গুলো দিয়ে টাইপ করার সময় টাইপ করা key label গুলোর সমন্বয়ে গঠিত english word টিও suggestion bar দেখাবে"
        checked={settings.englishPreviewChipEnabled !== false}
        testId="setting-toggle-english-preview-chip"
        onChange={(v) => updateSettings({ englishPreviewChipEnabled: v })}
      />

      <ToggleRowCard
        iconBg="#6A1B9A"
        icon={<Languages className="w-5 h-5" />}
        title="বাংলা প্রিভিউ চিপ"
        description="ইংরেজি কিবোর্ডে ami, tumi, kemon, valo ইত্যাদি রোমানাইজড বাংলা শব্দ সাজেস্ট করবে"
        checked={settings.banglaPreviewChipEnabled !== false}
        testId="setting-toggle-bangla-preview-chip"
        onChange={(v) => updateSettings({ banglaPreviewChipEnabled: v })}
      />

      {/* 4. Text Shortcuts & Incognito */}
      <ToggleRowCard
        iconBg="#7C3AED"
        icon={<Zap className="w-5 h-5 fill-current" />}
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
        className="w-full text-left bg-white hover:bg-slate-50/70 transition-colors rounded-[20px] px-4 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)] border border-slate-100/90 flex items-center gap-3.5 cursor-pointer"
      >
        <div className="w-11 h-11 rounded-full bg-[#1E88E5] text-white flex items-center justify-center shrink-0 shadow-xs">
          <Pencil className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[16px] font-bold text-slate-900 leading-snug">
            শর্টকাট তালিকা ও পরিচালনা
          </div>
          <div className="text-[12.5px] text-slate-500 mt-0.5">
            শর্টকাট যোগ, সম্পাদনা বা মুছুন
          </div>
        </div>
        <div className="flex items-center gap-1 text-[13px] font-semibold text-slate-700 shrink-0 whitespace-nowrap">
          <span>{toBengaliNumber(shortcutCount)}টি শর্টকাট</span>
          <ChevronRight className="w-4 h-4 text-slate-500" />
        </div>
      </button>

      <ToggleRowCard
        iconBg="#455A64"
        icon={<EyeOff className="w-5 h-5" />}
        title="ইনকগনিটো মোড"
        description="হাতে বন্ধ না করা পর্যন্ত টাইপ করা শব্দ শেখা বন্ধ থাকবে"
        checked={Boolean(settings.incognitoModeEnabled)}
        testId="setting-toggle-incognito-mode"
        onChange={(v) => updateSettings({ incognitoModeEnabled: v })}
      />

      <ToggleRowCard
        iconBg="#607D8B"
        icon={<Clipboard className="w-5 h-5" />}
        title="ইনকগনিটোতে ক্লিপবোর্ড সেভ বন্ধ"
        description="ইনকগনিটো চালু থাকলে নতুন কপি করা ক্লিপ হিস্ট্রিতে সেভ হবে না"
        checked={Boolean(settings.incognitoBlockClipboard)}
        testId="setting-toggle-incognito-block-clipboard"
        onChange={(v) => updateSettings({ incognitoBlockClipboard: v })}
      />

      {/* 5. Punctuation Spacing & Spacebar Highlight */}
      <ToggleRowCard
        iconBg="#00897B"
        icon={<TtIconSvg />}
        title="যতিচিহ্নের আগের স্পেস মুছুন"
        description="যতিচিহ্নের আগে বাড়তি স্পেস থাকলে স্বয়ংক্রিয়ভাবে মুছে ঠিক করবে (URL ও কোড ফিল্ড বাদে)"
        checked={Boolean(settings.stripSpaceBeforePunctuation)}
        testId="setting-toggle-strip-space-before-punct"
        onChange={(v) => updateSettings({ stripSpaceBeforePunctuation: v })}
      />

      <ToggleRowCard
        iconBg="#00897B"
        icon={<SpaceBarIconSvg />}
        title="যতিচিহ্নের পর অটো-স্পেস"
        description="কমা, ডট, দাঁড়ি ও বাক্য-সমাপ্তি চিহ্নের পর স্বয়ংক্রিয়ভাবে স্পেস যুক্ত হবে"
        checked={Boolean(settings.autoSpaceAfterPunctuation)}
        testId="setting-toggle-auto-space-after-punct"
        onChange={(v) => updateSettings({ autoSpaceAfterPunctuation: v })}
      />

      <ToggleRowCard
        iconBg="#00897B"
        icon={<SpaceBarIconSvg />}
        title="স্পেসবারে হাইলাইট সাজেশন গ্রহণ"
        description="টাইপ করার সময় স্পেস চাপলে সাজেশনের হাইলাইট করা শব্দটি সরাসরি ইনপুট হবে (বাংলিশ ছাড়া)"
        checked={Boolean(settings.spaceAcceptsHighlightedSuggestion)}
        testId="setting-toggle-space-accept-suggestion"
        onChange={(v) => updateSettings({ spaceAcceptsHighlightedSuggestion: v })}
      />

      {/* 6. Smart Clipboard Split */}
      <ToggleRowCard
        iconBg="#00897B"
        icon={<Sparkles className="w-5 h-5 fill-current" />}
        title="নম্বর, OTP ও লিংক আলাদা করুন"
        description="কপি করা বাক্যে OTP, নম্বর, ফোন, লিংক বা ইমেইল থাকলে প্রতিটির জন্য আলাদা ক্লিপ তৈরি করুন"
        checked={Boolean(settings.smartClipboardSplit)}
        testId="setting-toggle-smart-clipboard-split"
        onChange={(v) => updateSettings({ smartClipboardSplit: v })}
      />

      {/* 7. Banglish Instant Convert & Smart Undo/Redo */}
      <ToggleRowCard
        iconBg="#5E35B1"
        icon={<Globe className="w-5 h-5" />}
        title="Banglish এ তাৎক্ষণিক বাংলা রূপান্তর"
        description="স্পেসবার চাপার অপেক্ষা না করে টাইপ করার সাথে সাথেই ইনপুটে বাংলায় রূপান্তর করুন"
        checked={Boolean(settings.banglishInstantConvert)}
        testId="setting-toggle-banglish-instant"
        onChange={(v) => updateSettings({ banglishInstantConvert: v })}
      />

      <ToggleRowCard
        iconBg="#3949AB"
        icon={<History className="w-5 h-5" />}
        title="স্মার্ট আন্ডু ও রিডু"
        description="শব্দ, স্পেস, বিরামচিহ্ন ও এডিট অনুযায়ী ধাপে ধাপে আন্ডু/রিডু করুন (বন্ধ থাকলে ডিফল্ট সিস্টেম নিয়ম কাজ করবে)"
        checked={Boolean(settings.smartUndoRedoEnabled)}
        testId="setting-toggle-smart-undo-redo"
        onChange={(v) => updateSettings({ smartUndoRedoEnabled: v })}
      />

      {/* 8. Volume Cursor & Smart Volume Key Control */}
      <ToggleRowCard
        iconBg="#6D4C41"
        icon={<Volume2 className="w-5 h-5" />}
        title="ভলিউম কার্সর"
        description="ভলিউম কী ব্যবহার করে কার্সর সামনে-পিছনে সরান"
        checked={settings.volumeCursorEnabled !== false}
        testId="setting-toggle-volume-cursor"
        onChange={(v) => updateSettings({ volumeCursorEnabled: v })}
      />

      <ToggleRowCard
        iconBg="#00897B"
        icon={<Music className="w-5 h-5" />}
        title="স্মার্ট ভলিউম কী কার্সর কন্ট্রোল"
        description="অডিও চলার সময় ভলিউম কী দিয়ে কার্সর সরানো বন্ধ রাখুন"
        checked={Boolean(settings.smartVolumeCursorDuringAudio)}
        testId="setting-toggle-smart-volume-cursor"
        onChange={(v) => updateSettings({ smartVolumeCursorDuringAudio: v })}
      />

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
            className="w-full max-w-sm rounded-[24px] bg-white p-5 shadow-2xl border border-indigo-100 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#3949AB] text-white flex items-center justify-center">
                  <Clock className="w-4.5 h-4.5" />
                </div>
                <h3 className="text-[16px] font-bold text-slate-900">
                  ক্লিপবোর্ড মোছার সময়
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setRetentionModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 overflow-hidden">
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
                    className={`w-full px-4 py-3 flex items-center justify-between text-left text-[14px] font-semibold transition-colors cursor-pointer ${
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
