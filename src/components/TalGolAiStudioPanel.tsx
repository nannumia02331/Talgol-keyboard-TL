import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Coffee,
  FileText,
  Handshake,
  Heart,
  Languages,
  Laugh,
  MessageCircle,
  RefreshCw,
  Repeat2,
  ShieldCheck,
  Smile,
  Sparkles,
  SpellCheck2,
  X,
} from 'lucide-react';
import {
  AI_CHAT_PROVIDERS,
  AI_REPLY_TONES,
  AI_TOOL_DIALOGS,
  type AiActionKind,
  type AiChatProviderId,
  type AiReplyToneId,
  type AiToolDialogId,
} from '../shared/aiPrompts';
import {
  AiActionDialog,
  AiChatDialog,
  AiProviderBrandIcon,
} from './AiActionDialog';

export type AiTypingTarget = 'prompt' | 'chat';

interface TalGolAiStudioPanelProps {
  currentText: string;
  defaultProvider?: AiChatProviderId;
  defaultModel?: string;
  enabledProviders?: AiChatProviderId[];
  onSelectProvider?: (provider: AiChatProviderId) => void;
  smartFormattingEnabled?: boolean;
  promptValue?: string;
  onPromptChange?: (value: string) => void;
  chatValue?: string;
  onChatChange?: (value: string) => void;
  autoRunAction?: AiTypingTarget | null;
  onAutoRunHandled?: () => void;
  onRequestKeyboardTyping?: (target: AiTypingTarget) => void;
  onInsertText: (text: string) => void;
  onReplaceText: (text: string) => void;
  onStartVoiceAi?: () => void;
  onOpenEmoji?: () => void;
  onToggleSmartFormatting?: () => void;
  onOpenActionDialog?: (action: AiActionKind, tone?: AiReplyToneId) => void;
  onOpenChatDialog?: () => void;
  onOpenAiVoiceHub?: () => void;
  onClose: () => void;
}

type AiPanelTab = 'tools' | 'replys' | 'chat';

interface OpenDialogState {
  action: AiActionKind;
  tone?: AiReplyToneId;
}

const TOOL_ICON_MAP: Record<AiToolDialogId, React.ComponentType<{ className?: string }>> = {
  correction: CheckCircle2,
  spelling: SpellCheck2,
  rewrite: RefreshCw,
  translate: Languages,
  summarize: FileText,
  paraphrase: Repeat2,
};

const TOOL_STYLE_MAP: Record<
  AiToolDialogId,
  {
    gradient: string;
    shadow: string;
    border: string;
    accentText: string;
  }
> = {
  correction: {
    gradient: 'from-emerald-500 to-teal-600',
    shadow: 'shadow-emerald-500/20',
    border: 'border-emerald-200/80 hover:border-emerald-400',
    accentText: 'text-emerald-700',
  },
  spelling: {
    gradient: 'from-sky-500 to-cyan-600',
    shadow: 'shadow-sky-500/20',
    border: 'border-sky-200/80 hover:border-sky-400',
    accentText: 'text-sky-700',
  },
  rewrite: {
    gradient: 'from-indigo-500 to-violet-600',
    shadow: 'shadow-indigo-500/20',
    border: 'border-indigo-200/80 hover:border-indigo-400',
    accentText: 'text-indigo-700',
  },
  translate: {
    gradient: 'from-blue-500 to-indigo-600',
    shadow: 'shadow-blue-500/20',
    border: 'border-blue-200/80 hover:border-blue-400',
    accentText: 'text-blue-700',
  },
  summarize: {
    gradient: 'from-amber-500 to-orange-500',
    shadow: 'shadow-amber-500/20',
    border: 'border-amber-200/80 hover:border-amber-400',
    accentText: 'text-amber-700',
  },
  paraphrase: {
    gradient: 'from-fuchsia-500 to-purple-600',
    shadow: 'shadow-fuchsia-500/20',
    border: 'border-fuchsia-200/80 hover:border-fuchsia-400',
    accentText: 'text-fuchsia-700',
  },
};

const TONE_ICON_MAP: Record<AiReplyToneId, React.ComponentType<{ className?: string }>> = {
  Friendly: Smile,
  Professional: Briefcase,
  Formal: Award,
  Casual: Coffee,
  Funny: Laugh,
  Emotional: Heart,
  Confident: ShieldCheck,
  Polite: Handshake,
};

export const TalGolAiStudioPanel: React.FC<TalGolAiStudioPanelProps> = ({
  defaultProvider = 'gemini',
  defaultModel,
  enabledProviders,
  onSelectProvider,
  onInsertText,
  onReplaceText,
  onOpenActionDialog,
  onOpenChatDialog,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<AiPanelTab>('tools');
  const [openDialog, setOpenDialog] = useState<OpenDialogState | null>(null);
  const [chatDialogOpen, setChatDialogOpen] = useState(false);

  const handleOpenToolOrReply = (action: AiActionKind, tone?: AiReplyToneId) => {
    if (onOpenActionDialog) {
      onOpenActionDialog(action, tone);
      return;
    }
    setOpenDialog({ action, tone });
  };

  const handleOpenChat = () => {
    setActiveTab('chat');
    if (onOpenChatDialog) {
      onOpenChatDialog();
      return;
    }
    setChatDialogOpen(true);
  };

  const visibleProviders = AI_CHAT_PROVIDERS.filter(
    (p) => !enabledProviders || enabledProviders.length === 0 || enabledProviders.includes(p.id)
  );

  return (
    <div
      data-testid="talgol-ai-studio-panel"
      onPointerDown={(e) => e.stopPropagation()}
      className="relative flex flex-col w-full h-full overflow-hidden p-2.5 text-slate-900 select-none"
      style={{
        background: 'linear-gradient(180deg, #F8FAFC 0%, #EEF2FF 100%)',
      }}
    >
      {/* Top Header: Brand + Segmented Switcher (Tools / Replys / Chat) + Close */}
      <div className="flex items-center justify-between gap-1.5 pb-2 shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <span className="text-[11.5px] font-bold tracking-tight text-slate-900 whitespace-nowrap">
            TalGol AI
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="flex items-center p-0.5 rounded-xl bg-slate-200/80 border border-slate-200">
            <button
              type="button"
              data-testid="ai-tab-tools"
              onClick={() => setActiveTab('tools')}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold leading-none whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'tools'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tools
            </button>
            <button
              type="button"
              data-testid="ai-tab-replys"
              onClick={() => setActiveTab('replys')}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold leading-none whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'replys'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Replys
            </button>
            <button
              type="button"
              data-testid="ai-btn-ai-chat"
              onClick={handleOpenChat}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold leading-none whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chat
            </button>
          </div>

          <button
            type="button"
            data-testid="ai-studio-close-btn"
            onClick={onClose}
            aria-label="Close AI Studio"
            className="w-6.5 h-6.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 flex items-center justify-center transition-colors active:scale-95 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ===== TOOLS TAB: STRICTLY 6 STYLISH BUTTONS (3x2) ===== */}
      {activeTab === 'tools' && (
        <div
          data-testid="ai-tools-grid"
          className="flex-1 min-h-0 grid grid-cols-3 grid-rows-2 gap-2 py-0.5"
        >
          {AI_TOOL_DIALOGS.map((tool) => {
            const Icon = TOOL_ICON_MAP[tool.id];
            const style = TOOL_STYLE_MAP[tool.id];
            return (
              <button
                key={tool.id}
                type="button"
                data-testid={`ai-tool-btn-${tool.id}`}
                onClick={() => handleOpenToolOrReply(tool.id)}
                className={`group relative flex flex-col items-center justify-center gap-1.5 px-2 py-2 rounded-2xl bg-white border ${style.border} shadow-[0_3px_10px_rgba(15,23,42,0.05)] hover:shadow-[0_8px_18px_rgba(15,23,42,0.1)] transition-all duration-150 active:scale-[0.96] cursor-pointer overflow-hidden`}
              >
                <span
                  className={`w-9 h-9 rounded-xl bg-gradient-to-br ${style.gradient} text-white flex items-center justify-center shadow-md ${style.shadow} transition-transform duration-150 group-hover:scale-105`}
                >
                  <Icon className="w-4.5 h-4.5 stroke-[2.2]" />
                </span>
                <span className={`text-[11.5px] font-bold tracking-tight leading-none whitespace-nowrap ${style.accentText}`}>
                  {tool.buttonLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ===== REPLYS TAB: STRICTLY 8 STYLISH BUTTONS (4x2) ===== */}
      {activeTab === 'replys' && (
        <div
          data-testid="reply-tone-grid"
          className="flex-1 min-h-0 grid grid-cols-4 grid-rows-2 gap-2 py-0.5"
        >
          {AI_REPLY_TONES.map((tone) => {
            const ToneIcon = TONE_ICON_MAP[tone.id];
            return (
              <button
                key={tone.id}
                type="button"
                data-testid={`tone-btn-${tone.id.toLowerCase()}`}
                onClick={() => handleOpenToolOrReply('reply', tone.id)}
                className="group relative flex flex-col items-center justify-center gap-1.5 px-1 py-2 rounded-2xl bg-white border border-slate-200/85 hover:border-indigo-400 shadow-[0_3px_10px_rgba(15,23,42,0.05)] hover:shadow-[0_8px_18px_rgba(79,70,229,0.12)] transition-all duration-150 active:scale-[0.96] cursor-pointer overflow-hidden"
              >
                <span
                  className={`w-8 h-8 rounded-xl bg-gradient-to-br ${tone.tileGradient} text-white flex items-center justify-center shadow-md ${tone.tileShadow} transition-transform duration-150 group-hover:scale-105`}
                >
                  <ToneIcon className="w-4 h-4 stroke-[2.2]" />
                </span>
                <span className="text-[10.5px] font-bold text-slate-800 tracking-tight leading-none whitespace-nowrap">
                  {tone.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ===== CHAT TAB: Quick Launcher Card when Dialog is closed ===== */}
      {activeTab === 'chat' && (
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 rounded-2xl bg-white/90 border border-blue-200/80 p-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {visibleProviders.map((p) => (
              <button
                key={p.id}
                type="button"
                data-testid={`ai-launcher-provider-${p.id}`}
                onClick={() => {
                  onSelectProvider?.(p.id);
                  handleOpenChat();
                }}
                title={`${p.name} Chat`}
                className="w-10 h-10 rounded-xl text-white flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                style={{ backgroundColor: p.accentColor }}
              >
                <AiProviderBrandIcon provider={p.id} className="w-5 h-5" />
              </button>
            ))}
          </div>
          <button
            type="button"
            data-testid="ai-open-chat-dialog-btn"
            onClick={handleOpenChat}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-[12px] font-bold shadow-sm cursor-pointer active:scale-95 transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            <span>AI Chat খুলুন</span>
          </button>
        </div>
      )}

      {/* ===== Standalone Fallback Dialogs (when not controlled by LiveKeyboardEmulator) ===== */}
      {!onOpenActionDialog && openDialog && (
        <AiActionDialog
          action={openDialog.action}
          tone={openDialog.tone}
          initialText=""
          provider={defaultProvider}
          model={defaultModel}
          enabledProviders={enabledProviders}
          onProviderChange={onSelectProvider}
          onInsertText={(val) => {
            onReplaceText(val);
            onClose();
          }}
          onClose={() => setOpenDialog(null)}
        />
      )}

      {!onOpenChatDialog && chatDialogOpen && (
        <AiChatDialog
          initialProvider={defaultProvider}
          defaultModel={defaultModel}
          enabledProviders={enabledProviders}
          onProviderChange={onSelectProvider}
          onInsertText={(val) => {
            onInsertText(val);
            onClose();
          }}
          onClose={() => setChatDialogOpen(false)}
        />
      )}
    </div>
  );
};
