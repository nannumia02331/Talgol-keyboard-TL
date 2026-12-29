import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowDownToLine,
  Check,
  Copy,
  CornerDownLeft,
  Eraser,
  FileText,
  Image as ImageIcon,
  Loader2,
  Paperclip,
  RotateCw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AI_CHAT_PROVIDERS,
  type AiActionKind,
  type AiChatProviderId,
  type AiReplyToneId,
  getChatProviderMeta,
  getReplyToneMeta,
  getToolDialogMeta,
} from '../shared/aiPrompts';
import {
  type AiAttachmentPayload,
  type AiServerStatus,
  copyTextSafely,
  fetchAiServerStatus,
  fileToBase64Attachment,
  runRemoteAiAction,
  runRemoteAiChat,
} from '../utils/aiClient';

export const AiProviderBrandIcon: React.FC<{
  provider: AiChatProviderId;
  className?: string;
}> = ({ provider, className = 'w-4 h-4' }) => {
  switch (provider) {
    case 'gemini':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 2C12 7.5 16.5 12 22 12C16.5 12 12 16.5 12 22C12 16.5 7.5 12 2 12C7.5 12 12 7.5 12 2Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'chatgpt':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
          <circle cx="12" cy="12" r="3.2" />
          <path d="M12 3.5a4 4 0 0 1 3.7 2.5" strokeLinecap="round" />
          <path d="M19.4 7.8a4 4 0 0 1-.4 4.4" strokeLinecap="round" />
          <path d="M19.4 16.2a4 4 0 0 1-3.7 2.5" strokeLinecap="round" />
          <path d="M12 20.5a4 4 0 0 1-3.7-2.5" strokeLinecap="round" />
          <path d="M4.6 16.2a4 4 0 0 1 .4-4.4" strokeLinecap="round" />
          <path d="M4.6 7.8a4 4 0 0 1 3.7-2.5" strokeLinecap="round" />
        </svg>
      );
    case 'deepseek':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M3.5 13.2c1.8-4 5.7-6.2 9.8-5.6 2.8.4 5.2 2 6.8 4.4-.8 3.6-4.2 6.2-8.2 6.2-3.4 0-6.6-1.8-8.4-5Z"
            fill="currentColor"
            fillOpacity="0.9"
          />
          <circle cx="14.5" cy="11.2" r="1.2" fill="#FFFFFF" />
          <path d="M2.5 11.8l3.2 1.2-2.6 2.1" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'groq':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H13"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18.2" cy="6.2" r="2.1" fill="currentColor" />
        </svg>
      );
    case 'openrouter':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="6" cy="12" r="2.4" fill="currentColor" />
          <circle cx="18" cy="6.5" r="2.2" fill="currentColor" />
          <circle cx="18" cy="17.5" r="2.2" fill="currentColor" />
          <path
            d="M8.3 11.2 15.8 7.5M8.3 12.8l7.5 3.7"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

export interface AiActionDialogProps {
  action: AiActionKind;
  tone?: AiReplyToneId;
  initialText?: string;
  provider: AiChatProviderId;
  model?: string;
  enabledProviders?: AiChatProviderId[];
  onProviderChange?: (provider: AiChatProviderId) => void;
  renderMode?: 'portal' | 'inline';
  maxHeight?: number;
  cardRef?: React.Ref<HTMLDivElement>;
  imeOnlyMode?: boolean;
  autoFocusOnOpen?: boolean;
  controlledValue?: string;
  onControlledValueChange?: (val: string, caret: number) => void;
  externalInputRef?: React.MutableRefObject<HTMLTextAreaElement | HTMLInputElement | null>;
  onRequestKeyboardTyping?: (el: HTMLTextAreaElement | HTMLInputElement) => void;
  onInputSelectionSync?: (start: number, end: number) => void;
  onPullHostText?: () => string;
  onInsertText?: (text: string) => void;
  onClose: () => void;
}

export const AiActionDialog: React.FC<AiActionDialogProps> = ({
  action,
  tone = 'Friendly',
  initialText = '',
  provider,
  model,
  enabledProviders,
  onProviderChange,
  renderMode = 'portal',
  maxHeight,
  cardRef,
  imeOnlyMode = false,
  autoFocusOnOpen = true,
  controlledValue,
  onControlledValueChange,
  externalInputRef,
  onRequestKeyboardTyping,
  onInputSelectionSync,
  onPullHostText,
  onInsertText,
  onClose,
}) => {
  const [activeProvider, setActiveProvider] = useState<AiChatProviderId>(provider || 'gemini');
  const [serverStatus, setServerStatus] = useState<AiServerStatus | null>(null);
  const [internalTextValue, setInternalTextValue] = useState<string>(initialText);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const lastSubmittedRef = useRef<string>(initialText.trim());
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const localCardRef = useRef<HTMLDivElement | null>(null);

  const assignCardRef = (el: HTMLDivElement | null) => {
    localCardRef.current = el;
    if (typeof cardRef === 'function') cardRef(el);
    else if (cardRef && 'current' in cardRef) {
      (cardRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    }
  };

  useEffect(() => {
    if (renderMode !== 'portal' || typeof document === 'undefined') return;
    const onOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && localCardRef.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener('pointerdown', onOutside, true);
    return () => document.removeEventListener('pointerdown', onOutside, true);
  }, [renderMode, onClose]);

  const isControlled = controlledValue !== undefined;
  const textValue = isControlled ? controlledValue : internalTextValue;
  const updateTextValue = (next: string, caret?: number) => {
    const safeCaret = caret ?? next.length;
    if (onControlledValueChange) {
      onControlledValueChange(next, safeCaret);
    } else {
      setInternalTextValue(next);
    }
  };

  const assignInputRef = (el: HTMLTextAreaElement | null) => {
    inputRef.current = el;
    if (externalInputRef && el) {
      externalInputRef.current = el;
    }
  };

  const meta =
    action === 'reply' ? getReplyToneMeta(tone) : getToolDialogMeta(action);
  const subtitle =
    action === 'reply' ? `${tone} টোনে সুন্দর রিপ্লাই তৈরি করুন` : getToolDialogMeta(action).subtitle;
  const placeholder =
    action === 'reply'
      ? `${tone} টোনে রিপ্লাই বানানোর জন্য লেখা লিখুন...`
      : getToolDialogMeta(action).placeholder;

  useEffect(() => {
    setActiveProvider(provider || 'gemini');
  }, [provider]);

  useEffect(() => {
    let alive = true;
    void fetchAiServerStatus().then((st) => {
      if (alive && st) setServerStatus(st);
    });
    return () => {
      alive = false;
    };
  }, []);

  const visibleProviders = AI_CHAT_PROVIDERS.filter(
    (p) => !enabledProviders || enabledProviders.length === 0 || enabledProviders.includes(p.id)
  );
  const activeProviderMeta = getChatProviderMeta(activeProvider);
  const activeAvailability = serverStatus?.providers?.[activeProvider];

  useEffect(() => {
    if (!isControlled) {
      setInternalTextValue(initialText);
    }
    lastSubmittedRef.current = initialText.trim();
    setError(null);
    if (!autoFocusOnOpen) return;
    const id = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(id);
  }, [action, tone, initialText, isControlled, autoFocusOnOpen]);

  const executeAiRequest = async (sourceText: string) => {
    const trimmed = sourceText.trim();
    if (!trimmed) {
      setError('অনুগ্রহ করে ইনপুট বক্সে কিছু লেখা দিন।');
      inputRef.current?.focus({ preventScroll: true });
      return;
    }
    lastSubmittedRef.current = trimmed;
    setLoading(true);
    setError(null);
    const res = await runRemoteAiAction({
      action,
      tone: action === 'reply' ? tone : undefined,
      text: trimmed,
      provider: activeProvider,
      model: activeProvider === provider ? model : undefined,
    });
    setLoading(false);
    if (!res.ok || !res.output) {
      setError(res.error || 'AI উত্তর দিতে পারেনি। আবার চেষ্টা করুন।');
      return;
    }
    updateTextValue(res.output, res.output.length);
    inputRef.current?.focus({ preventScroll: true });
  };

  const handleClear = () => {
    updateTextValue('', 0);
    lastSubmittedRef.current = '';
    setError(null);
    inputRef.current?.focus({ preventScroll: true });
  };

  const handlePullHostText = () => {
    if (!onPullHostText) return;
    const pulled = onPullHostText();
    if (!pulled) {
      setError('মূল টেক্সট বক্সে কোনো লেখা পাওয়া যায়নি।');
      return;
    }
    updateTextValue(pulled, pulled.length);
    lastSubmittedRef.current = pulled.trim();
    setError(null);
    if (inputRef.current) {
      onRequestKeyboardTyping?.(inputRef.current);
      inputRef.current.focus({ preventScroll: true });
    }
  };

  const handleCopy = async () => {
    if (!textValue.trim()) return;
    await copyTextSafely(textValue);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const handleGogo = () => {
    void executeAiRequest(textValue);
  };

  const handleRegenerate = () => {
    const target = lastSubmittedRef.current || textValue.trim();
    void executeAiRequest(target);
  };

  const canRegenerate = Boolean(lastSubmittedRef.current || textValue.trim()) && !loading;

  const cardNode = (
    <div
      ref={assignCardRef}
      role="dialog"
      aria-modal="true"
      aria-label={meta.dialogTitle}
      data-testid="ai-action-dialog"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        maxHeight: maxHeight ? `${maxHeight}px` : renderMode === 'portal' ? 'calc(100dvh - 32px)' : undefined,
      }}
      className={`shrink-0 pointer-events-auto w-full max-w-[368px] flex flex-col rounded-2xl bg-white border ${meta.borderColor} shadow-[0_14px_34px_-10px_rgba(15,23,42,0.38)] overflow-hidden`}
    >
      {/* Header Bar: Title + Clear & Insert buttons + Close X */}
      <div
        className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-gradient-to-r ${meta.headerGradient} text-white shrink-0`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <h3
            data-testid="ai-dialog-title"
            className="text-[12px] font-bold tracking-wide leading-tight truncate"
          >
            {meta.dialogTitle}
          </h3>
          <button
            type="button"
            data-testid="ai-dialog-clear-btn"
            onClick={handleClear}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/22 hover:bg-white/35 text-white text-[10px] font-bold transition-colors cursor-pointer active:scale-95 shrink-0"
          >
            <Eraser className="w-2.5 h-2.5" />
            <span>Clear</span>
          </button>
          {onPullHostText && (
            <button
              type="button"
              data-testid="ai-dialog-insert-btn"
              onClick={handlePullHostText}
              title="মূল টেক্সট বক্সের লেখা এখানে আনুন"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/22 hover:bg-white/35 text-white text-[10px] font-bold transition-colors cursor-pointer active:scale-95 shrink-0"
            >
              <ArrowDownToLine className="w-2.5 h-2.5" />
              <span>Insert</span>
            </button>
          )}
        </div>
        <button
          type="button"
          data-testid="ai-dialog-close-btn"
          aria-label={`Close ${meta.dialogTitle}`}
          onClick={onClose}
          className="w-6 h-6 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <X className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </div>

      {/* Compact 5-Provider Switcher Bar */}
      <div
        data-testid="ai-action-provider-bar"
        className={`grid gap-1 px-2 py-1 bg-slate-50 border-b border-slate-200/80 shrink-0 ${
          visibleProviders.length >= 5
            ? 'grid-cols-5'
            : visibleProviders.length === 4
            ? 'grid-cols-4'
            : visibleProviders.length === 3
            ? 'grid-cols-3'
            : 'grid-cols-2'
        }`}
      >
        {visibleProviders.map((p) => {
          const active = activeProvider === p.id;
          const avail = serverStatus?.providers?.[p.id]?.available;
          return (
            <button
              key={p.id}
              type="button"
              data-testid={`ai-action-provider-${p.id}`}
              onClick={() => {
                setActiveProvider(p.id);
                setError(null);
                onProviderChange?.(p.id);
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 rounded-lg border text-[8.5px] font-bold transition-all cursor-pointer active:scale-95 min-w-0 ${
                active
                  ? 'bg-white border-blue-500 text-slate-900 shadow-2xs ring-1 ring-blue-500/20'
                  : 'bg-white/70 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300'
              }`}
              title={p.name}
            >
              <span
                className="w-4 h-4 rounded-md flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: p.accentColor }}
              >
                <AiProviderBrandIcon provider={p.id} className="w-2.5 h-2.5" />
              </span>
              <span className="leading-none truncate max-w-full">{p.shortName}</span>
              {serverStatus && (
                <span
                  className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full border border-white ${
                    avail ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                  title={avail ? 'সার্ভারে প্রস্তুত' : 'সার্ভারে কনফিগার করা নেই'}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Body: Subtitle + Input + optional error */}
      <div className={`flex-1 min-h-0 flex flex-col gap-1 px-2.5 py-1.5 bg-gradient-to-b ${meta.softBg} overflow-y-auto`}>
        <div className="flex items-center justify-between gap-2 shrink-0">
          <span className="text-[10px] font-semibold text-slate-600 truncate">
            {subtitle}
            {activeAvailability && !activeAvailability.available ? (
              <span className="ml-1 text-amber-700 font-bold">
                · {activeProviderMeta.shortName} সেট নেই
              </span>
            ) : null}
          </span>
          {onInsertText && textValue.trim() && (
            <button
              type="button"
              data-testid="ai-dialog-apply-btn"
              onClick={() => {
                onInsertText(textValue);
                onClose();
              }}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:text-indigo-700 shrink-0 cursor-pointer"
              title="মূল বক্সে বসান"
            >
              <CornerDownLeft className="w-3 h-3" />
              <span>Apply</span>
            </button>
          )}
        </div>

        <textarea
          ref={assignInputRef}
          rows={maxHeight && maxHeight <= 230 ? 2 : 3}
          inputMode={imeOnlyMode ? 'none' : undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          data-testid="ai-dialog-input"
          value={textValue}
          onPointerDown={(e) => {
            e.stopPropagation();
            onRequestKeyboardTyping?.(e.currentTarget);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onRequestKeyboardTyping?.(e.currentTarget);
            onInputSelectionSync?.(
              e.currentTarget.selectionStart ?? e.currentTarget.value.length,
              e.currentTarget.selectionEnd ?? e.currentTarget.value.length
            );
          }}
          onSelect={(e) => {
            onInputSelectionSync?.(
              e.currentTarget.selectionStart ?? e.currentTarget.value.length,
              e.currentTarget.selectionEnd ?? e.currentTarget.value.length
            );
          }}
          onChange={(e) => {
            const nextVal = e.target.value;
            const nextCaret = e.target.selectionStart ?? nextVal.length;
            updateTextValue(nextVal, nextCaret);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            e.stopPropagation();
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading) {
              e.preventDefault();
              handleGogo();
            }
          }}
          onKeyUp={(e) => e.stopPropagation()}
          placeholder={placeholder}
          className={`flex-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-[12px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${meta.ringColor} resize-none leading-relaxed shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)]`}
        />
      </div>

      {error && (
        <div
          data-testid="ai-dialog-error"
          className="shrink-0 mx-2.5 mb-1 flex items-start gap-1.5 rounded-lg bg-rose-50 border border-rose-200 px-2 py-1 text-[9.5px] font-medium text-rose-700 leading-tight"
        >
          <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
          <span className="line-clamp-2">{error}</span>
        </div>
      )}

      {/* Pinned Footer: Cancel, Regenerate (icon-only), Copy, Gogo */}
      <div className="shrink-0 flex items-center justify-end gap-1.5 px-2.5 py-1.5 bg-white border-t border-slate-100">
        <button
          type="button"
          data-testid="ai-dialog-cancel-btn"
          onClick={onClose}
          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          data-testid="ai-dialog-regenerate-btn"
          disabled={!canRegenerate}
          onClick={handleRegenerate}
          aria-label="Regenerate"
          title="Regenerate"
          className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 flex items-center justify-center transition-colors cursor-pointer active:scale-95 shrink-0"
        >
          <RotateCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
        </button>
        <button
          type="button"
          data-testid="ai-dialog-copy-btn"
          disabled={!textValue.trim()}
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-45 text-slate-800 text-[11px] font-semibold transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span className="text-emerald-700">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
        <button
          type="button"
          data-testid="ai-dialog-gogo-btn"
          disabled={loading}
          onClick={handleGogo}
          className={`inline-flex items-center gap-1 px-3.5 py-1 rounded-lg bg-gradient-to-r ${meta.gogoGradient} disabled:opacity-60 text-white text-[11px] font-bold transition-all shadow-xs cursor-pointer active:scale-95`}
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gogo</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  if (renderMode === 'inline') {
    return cardNode;
  }

  const portalNode = (
    <div
      data-testid="ai-action-dialog-backdrop"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-x-0 top-0 z-[130] flex items-start justify-center p-3 pt-4 pointer-events-none"
    >
      {cardNode}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(portalNode, document.body) : portalNode;
};

interface ChatTranscriptMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  provider?: AiChatProviderId;
  attachmentName?: string;
}

export interface AiChatDialogProps {
  initialProvider: AiChatProviderId;
  defaultModel?: string;
  enabledProviders?: AiChatProviderId[];
  onProviderChange?: (provider: AiChatProviderId) => void;
  renderMode?: 'portal' | 'inline';
  maxHeight?: number;
  cardRef?: React.Ref<HTMLDivElement>;
  imeOnlyMode?: boolean;
  autoFocusOnOpen?: boolean;
  controlledValue?: string;
  onControlledValueChange?: (val: string, caret: number) => void;
  externalInputRef?: React.MutableRefObject<HTMLTextAreaElement | HTMLInputElement | null>;
  onRequestKeyboardTyping?: (el: HTMLTextAreaElement | HTMLInputElement) => void;
  onInputSelectionSync?: (start: number, end: number) => void;
  onSubmitRef?: React.MutableRefObject<(() => void) | null>;
  onPullHostText?: () => string;
  onInsertText?: (text: string) => void;
  onClose: () => void;
}

export const AiChatDialog: React.FC<AiChatDialogProps> = ({
  initialProvider,
  defaultModel,
  enabledProviders,
  onProviderChange,
  renderMode = 'portal',
  maxHeight,
  cardRef,
  imeOnlyMode = false,
  autoFocusOnOpen = true,
  controlledValue,
  onControlledValueChange,
  externalInputRef,
  onRequestKeyboardTyping,
  onInputSelectionSync,
  onSubmitRef,
  onPullHostText,
  onInsertText,
  onClose,
}) => {
  const [provider, setProvider] = useState<AiChatProviderId>(initialProvider || 'gemini');
  const [serverStatus, setServerStatus] = useState<AiServerStatus | null>(null);
  const [messages, setMessages] = useState<ChatTranscriptMessage[]>([]);
  const [internalInputValue, setInternalInputValue] = useState('');
  const [attachment, setAttachment] = useState<AiAttachmentPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const localCardRef = useRef<HTMLDivElement | null>(null);

  const assignCardRef = (el: HTMLDivElement | null) => {
    localCardRef.current = el;
    if (typeof cardRef === 'function') cardRef(el);
    else if (cardRef && 'current' in cardRef) {
      (cardRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    }
  };

  useEffect(() => {
    if (renderMode !== 'portal' || typeof document === 'undefined') return;
    const onOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && localCardRef.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener('pointerdown', onOutside, true);
    return () => document.removeEventListener('pointerdown', onOutside, true);
  }, [renderMode, onClose]);

  const isControlled = controlledValue !== undefined;
  const inputValue = isControlled ? controlledValue : internalInputValue;
  const updateInputValue = (next: string, caret?: number) => {
    const safeCaret = caret ?? next.length;
    if (onControlledValueChange) {
      onControlledValueChange(next, safeCaret);
    } else {
      setInternalInputValue(next);
    }
  };

  const assignTextInputRef = (el: HTMLInputElement | null) => {
    textInputRef.current = el;
    if (externalInputRef && el) {
      externalInputRef.current = el;
    }
  };

  useEffect(() => {
    setProvider(initialProvider || 'gemini');
  }, [initialProvider]);

  useEffect(() => {
    void fetchAiServerStatus().then((st) => {
      if (st) setServerStatus(st);
    });
    if (!autoFocusOnOpen) return;
    const id = window.setTimeout(() => textInputRef.current?.focus({ preventScroll: true }), 40);
    return () => window.clearTimeout(id);
  }, [autoFocusOnOpen]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const visibleProviders = AI_CHAT_PROVIDERS.filter(
    (p) => !enabledProviders || enabledProviders.length === 0 || enabledProviders.includes(p.id)
  );
  const activeMeta = getChatProviderMeta(provider);
  const activeAvailability = serverStatus?.providers?.[provider];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    const res = await fileToBase64Attachment(file);
    if (!res.ok) {
      setError('error' in res ? res.error : 'ফাইল আপলোড ব্যর্থ হয়েছে।');
      return;
    }
    setAttachment(res.attachment);
  };

  const handleImageRequestClick = () => {
    setError(
      serverStatus?.imageGeneration?.message ||
        'ছবি তৈরি (Image Generation) ফিচারটি চালু করতে পেইড Gemini API key প্রয়োজন। এখন ফ্রি Google Gemini দিয়ে চ্যাট ও ছবি/ফাইল বিশ্লেষণ চালু আছে।'
    );
  };

  const handleSend = async () => {
    const trimmed = inputValue.trim();
    if ((!trimmed && !attachment) || loading) return;

    const userText = trimmed || `এই ফাইলটি (${attachment?.name ?? 'file'}) বিশ্লেষণ করুন।`;
    const userMsg: ChatTranscriptMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: userText,
      provider,
      attachmentName: attachment?.name,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    updateInputValue('', 0);
    const currentAttachment = attachment;
    setAttachment(null);
    setError(null);
    setLoading(true);

    const res = await runRemoteAiChat({
      provider,
      model: provider === initialProvider ? defaultModel : undefined,
      messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
      attachment: currentAttachment
        ? {
            name: currentAttachment.name,
            mimeType: currentAttachment.mimeType,
            dataBase64: currentAttachment.dataBase64,
          }
        : undefined,
      mode: 'chat',
    });

    setLoading(false);
    if (!res.ok || !res.output) {
      setError(res.error || 'AI উত্তর দিতে পারেনি। আবার চেষ্টা করুন।');
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: res.output || '',
        provider: res.provider || provider,
      },
    ]);
  };

  useEffect(() => {
    if (!onSubmitRef) return;
    onSubmitRef.current = () => {
      void handleSend();
    };
    return () => {
      onSubmitRef.current = null;
    };
  });

  const handleCopyMessage = async (id: string, text: string) => {
    await copyTextSafely(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1300);
  };

  const cardNode = (
    <div
      ref={assignCardRef}
      role="dialog"
      aria-modal="true"
      aria-label="TalGol AI Chat"
      data-testid="ai-chat-dialog"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        maxHeight: maxHeight ? `${maxHeight}px` : 'min(320px, calc(100dvh - 32px))',
      }}
      className="shrink-0 pointer-events-auto w-full max-w-[388px] flex flex-col rounded-2xl bg-white border border-blue-400/80 shadow-[0_16px_40px_-10px_rgba(15,23,42,0.42)] overflow-hidden"
    >
      {/* Header Bar */}
      <div
        className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 bg-gradient-to-r ${activeMeta.gradient} text-white shrink-0`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <AiProviderBrandIcon provider={provider} className="w-4 h-4 shrink-0" />
          <h3 className="text-[12px] font-bold tracking-wide truncate">
            {activeMeta.name} Chat
          </h3>
          <button
            type="button"
            data-testid="ai-chat-clear-btn"
            onClick={() => {
              setMessages([]);
              setAttachment(null);
              setError(null);
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/22 hover:bg-white/35 text-white text-[10px] font-bold transition-colors cursor-pointer shrink-0"
          >
            <Eraser className="w-2.5 h-2.5" />
            <span>Clear</span>
          </button>
          {onPullHostText && (
            <button
              type="button"
              data-testid="ai-chat-insert-btn"
              onClick={() => {
                const pulled = onPullHostText();
                if (!pulled) {
                  setError('মূল টেক্সট বক্সে কোনো লেখা পাওয়া যায়নি।');
                  return;
                }
                updateInputValue(pulled, pulled.length);
                setError(null);
                if (textInputRef.current) {
                  onRequestKeyboardTyping?.(textInputRef.current);
                  textInputRef.current.focus({ preventScroll: true });
                }
              }}
              title="মূল টেক্সট বক্সের লেখা এখানে আনুন"
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/22 hover:bg-white/35 text-white text-[10px] font-bold transition-colors cursor-pointer shrink-0"
            >
              <ArrowDownToLine className="w-2.5 h-2.5" />
              <span>Insert</span>
            </button>
          )}
        </div>
        <button
          type="button"
          data-testid="ai-chat-close-btn"
          aria-label="Close AI Chat dialog"
          onClick={onClose}
          className="w-6 h-6 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        >
          <X className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </div>

      {/* Provider Icons Bar: Google Gemini, Groq Cloud, OpenRouter, ChatGPT, DeepSeek */}
      <div
        data-testid="ai-chat-provider-bar"
        className={`grid gap-1 px-2 py-1 bg-slate-50 border-b border-slate-200/80 shrink-0 ${
          visibleProviders.length >= 5
            ? 'grid-cols-5'
            : visibleProviders.length === 4
            ? 'grid-cols-4'
            : visibleProviders.length === 3
            ? 'grid-cols-3'
            : 'grid-cols-2'
        }`}
      >
        {visibleProviders.map((p) => {
          const active = provider === p.id;
          const avail = serverStatus?.providers?.[p.id]?.available;
          return (
            <button
              key={p.id}
              type="button"
              data-testid={`ai-chat-provider-${p.id}`}
              title={p.name}
              onClick={() => {
                setProvider(p.id);
                setError(null);
                onProviderChange?.(p.id);
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1 px-0.5 rounded-xl border text-[8.5px] font-bold transition-all cursor-pointer active:scale-95 min-w-0 ${
                active
                  ? 'bg-white border-blue-500 text-slate-900 shadow-xs ring-1 ring-blue-500/20'
                  : 'bg-white/70 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300'
              }`}
            >
              <span
                className="w-5 h-5 rounded-lg flex items-center justify-center text-white shadow-xs shrink-0"
                style={{ backgroundColor: p.accentColor }}
              >
                <AiProviderBrandIcon provider={p.id} className="w-3 h-3" />
              </span>
              <span className="leading-none truncate max-w-full">{p.shortName}</span>
              {serverStatus && (
                <span
                  className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${
                    avail ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                  title={avail ? 'সার্ভারে প্রস্তুত' : 'সার্ভারে কনফিগার করা নেই'}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Transcript */}
      <div className="flex-1 min-h-[44px] overflow-y-auto px-2.5 py-1.5 space-y-1.5 bg-gradient-to-b from-slate-50/50 to-white thin-scrollbar">
        {messages.length === 0 ? (
          <div className="h-full min-h-[44px] flex flex-col items-center justify-center text-center px-3 py-1">
            <p className="text-[11.5px] font-bold text-slate-800">
              {activeMeta.name} এর সাথে চ্যাট করুন
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
              প্রশ্ন লিখুন বা ছবি/PDF/টেক্সট ফাইল আপলোড করে নির্দেশ দিন।
            </p>
            {activeAvailability && !activeAvailability.available && (
              <p className="mt-1.5 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-[9.5px] font-semibold text-amber-800">
                {activeMeta.name} সার্ভারে সেট নেই — ফ্রি Gemini ব্যবহার করুন।
              </p>
            )}
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] px-2.5 py-1.5 rounded-2xl text-[11px] leading-relaxed whitespace-pre-wrap break-words ${
                  m.role === 'user'
                    ? 'bg-slate-900 text-white font-medium'
                    : 'bg-white border border-slate-200 text-slate-800 font-medium shadow-xs'
                }`}
              >
                {m.attachmentName && (
                  <div className="mb-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 text-[9.5px] font-semibold">
                    <FileText className="w-3 h-3" />
                    <span className="truncate max-w-[160px]">{m.attachmentName}</span>
                  </div>
                )}
                <div>{m.text}</div>
              </div>
              {m.role === 'assistant' && (
                <div className="mt-0.5 flex items-center gap-2 px-1">
                  <button
                    type="button"
                    onClick={() => void handleCopyMessage(m.id, m.text)}
                    className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {copiedId === m.id ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedId === m.id ? 'Copied' : 'Copy'}</span>
                  </button>
                  {onInsertText && (
                    <button
                      type="button"
                      onClick={() => {
                        onInsertText(m.text);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      <CornerDownLeft className="w-3 h-3" />
                      <span>Insert</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
        {loading && (
          <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-500 px-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
            <span>{activeMeta.name} চিন্তা করছে...</span>
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {/* Error / Free-tier Notice */}
      {error && (
        <div
          data-testid="ai-chat-error"
          className="mx-2.5 mb-1.5 flex items-start gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-2.5 py-1 text-[10px] font-medium text-amber-900 leading-snug shrink-0"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-amber-700 hover:text-amber-950 shrink-0 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Attachment Preview Chip */}
      {attachment && (
        <div className="mx-2.5 mb-1 flex items-center justify-between gap-2 px-2 py-0.5 rounded-lg bg-blue-50 border border-blue-200 text-[10px] text-blue-900 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <FileText className="w-3 h-3 text-blue-600 shrink-0" />
            <span className="font-semibold truncate">{attachment.name}</span>
          </div>
          <button
            type="button"
            onClick={() => setAttachment(null)}
            className="w-4.5 h-4.5 rounded-full hover:bg-blue-100 flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Remove attachment"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Composer + Upload + Image notice + Send */}
      <div className="px-2.5 pt-1.5 pb-1.5 bg-white border-t border-slate-200/80 space-y-1 shrink-0">
        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            data-testid="ai-chat-file-input"
            accept="image/*,application/pdf,audio/*,text/*,.txt,.md,.csv,.json"
            className="hidden"
            onChange={(e) => void handleFileChange(e)}
          />
          <button
            type="button"
            data-testid="ai-chat-upload-btn"
            onClick={() => fileInputRef.current?.click()}
            title="ফাইল আপলোড করুন (ছবি, PDF, অডিও, টেক্সট)"
            aria-label="Upload file"
            className="w-7.5 h-7.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <Paperclip className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid="ai-chat-image-btn"
            onClick={handleImageRequestClick}
            title="ছবি তৈরি (পেইড API key প্রয়োজন)"
            aria-label="Image generation info"
            className="w-7.5 h-7.5 rounded-xl bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <ImageIcon className="w-3.5 h-3.5" />
          </button>
          <input
            ref={assignTextInputRef}
            type="text"
            inputMode={imeOnlyMode ? 'none' : undefined}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            data-testid="ai-chat-dialog-input"
            value={inputValue}
            onPointerDown={(e) => {
              e.stopPropagation();
              onRequestKeyboardTyping?.(e.currentTarget);
            }}
            onClick={(e) => {
              e.stopPropagation();
              onRequestKeyboardTyping?.(e.currentTarget);
              onInputSelectionSync?.(
                e.currentTarget.selectionStart ?? e.currentTarget.value.length,
                e.currentTarget.selectionEnd ?? e.currentTarget.value.length
              );
            }}
            onSelect={(e) => {
              onInputSelectionSync?.(
                e.currentTarget.selectionStart ?? e.currentTarget.value.length,
                e.currentTarget.selectionEnd ?? e.currentTarget.value.length
              );
            }}
            onChange={(e) => {
              const nextVal = e.target.value;
              const nextCaret = e.target.selectionStart ?? nextVal.length;
              updateInputValue(nextVal, nextCaret);
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            onKeyUp={(e) => e.stopPropagation()}
            placeholder="প্রশ্ন লিখুন..."
            className="flex-1 min-w-0 h-7.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white px-2.5 text-[11px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
          />
          <button
            type="button"
            data-testid="ai-chat-send-btn"
            disabled={loading || (!inputValue.trim() && !attachment)}
            onClick={() => void handleSend()}
            aria-label="Send chat message"
            className="w-7.5 h-7.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-45 text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-all"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-between px-0.5 text-[9.5px] text-slate-500">
          <span className="truncate pr-2">
            {activeMeta.freeTier
              ? `Free · ${provider === initialProvider && defaultModel ? defaultModel : activeMeta.defaultModel}`
              : provider === initialProvider && defaultModel
              ? defaultModel
              : activeMeta.defaultModel}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );

  if (renderMode === 'inline') {
    return cardNode;
  }

  const portalNode = (
    <div
      data-testid="ai-chat-dialog-backdrop"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-x-0 top-0 z-[130] flex items-start justify-center p-3 pt-4 pointer-events-none"
    >
      {cardNode}
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(portalNode, document.body) : portalNode;
};
