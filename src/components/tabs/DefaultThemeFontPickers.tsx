import React, { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Eye, Palette, Type } from 'lucide-react';
import { CustomFontAsset, KeyboardLayout, KeyboardTheme } from '../../types/keyboard';
import { BUILT_IN_KEY_FONT_OPTIONS } from '../../utils/fontManager';
import { resolveLayoutTypeOption } from '../../utils/layoutStudioLogic';

interface MiniLayoutPreviewProps {
  layout: KeyboardLayout;
  theme: KeyboardTheme;
  fontFamily?: string;
  label?: string;
}

function resolveThemeBoardBackground(theme: KeyboardTheme, layoutId?: string): string {
  const bg = (layoutId && theme.perLayoutBackgrounds?.[layoutId]) || theme.defaultBackground;
  if (!bg) return '#1E293B';
  if (bg.type === 'gradient' && bg.gradientFrom && bg.gradientTo) {
    return `linear-gradient(${bg.gradientAngle ?? 135}deg, ${bg.gradientFrom}, ${bg.gradientTo})`;
  }
  if (bg.solidColor && bg.solidColor.trim().length > 0) {
    return bg.solidColor;
  }
  if (bg.gradientFrom && bg.gradientTo) {
    return `linear-gradient(${bg.gradientAngle ?? 135}deg, ${bg.gradientFrom}, ${bg.gradientTo})`;
  }
  return '#1E293B';
}

const MiniLayoutPreview: React.FC<MiniLayoutPreviewProps> = ({
  layout,
  theme,
  fontFamily,
  label,
}) => {
  const boardBg = resolveThemeBoardBackground(theme, layout.id);
  const keyBg = theme.keyStyle?.useGradient && theme.keyStyle?.gradientFrom && theme.keyStyle?.gradientTo
    ? `linear-gradient(${theme.keyStyle.gradientAngle ?? 180}deg, ${theme.keyStyle.gradientFrom}, ${theme.keyStyle.gradientTo})`
    : theme.keyStyle?.backgroundColor || '#334155';
  const keyText = theme.keyStyle?.textColor || '#FFFFFF';
  const specialBg = theme.specialKeyBgColor || theme.accentColor || '#0D9488';
  const specialText = theme.specialKeyTextColor || '#FFFFFF';
  const keyRadius = Math.max(3, Math.min(14, Math.round((theme.keyStyle?.cornerRadius ?? 8) * 0.65)));

  const previewRows = useMemo(() => layout.rows.slice(0, 5), [layout.rows]);

  return (
    <div
      data-testid="default-preview-mini-keyboard"
      className="rounded-xl border border-slate-300/80 overflow-hidden shadow-sm"
    >
      {label && (
        <div className="px-2 py-1 bg-slate-900 text-white text-[10px] font-bold flex items-center justify-between gap-2">
          <span className="truncate">{label}</span>
          <span className="text-slate-300 shrink-0">{layout.name}</span>
        </div>
      )}
      <div
        className="p-1.5 space-y-1"
        style={{ background: boardBg }}
      >
        {/* Mini suggestion strip */}
        <div
          className="h-4 rounded px-1.5 flex items-center justify-between text-[8px] font-semibold opacity-90"
          style={{
            backgroundColor: theme.suggestionBar?.backgroundColor || 'rgba(15,23,42,0.35)',
            color: theme.suggestionBar?.textColor || keyText,
            fontFamily: fontFamily || undefined,
          }}
        >
          <span>{layout.languageTag === 'bn' ? 'বাংলা' : 'Hello'}</span>
          <span>{layout.languageTag === 'bn' ? 'কিবোর্ড' : 'TalGol'}</span>
          <span>{layout.languageTag === 'bn' ? 'প্রিভিউ' : 'Preview'}</span>
        </div>

        {previewRows.map((row) => (
          <div key={row.id} className="flex items-center gap-[3px]">
            {row.keys.map((k) => {
              const isSpecial =
                k.role === 'lang' ||
                k.role === 'numpad' ||
                k.role === 'symbol' ||
                k.role === 'action';
              const isSpace = k.role === 'space';
              const customStyle = theme.perKeyStyles?.[k.id];
              const bg = customStyle?.backgroundColor ?? (isSpecial ? specialBg : keyBg);
              const color = customStyle?.textColor ?? (isSpecial ? specialText : keyText);
              const text =
                isSpace
                  ? layout.name
                  : (k.label || k.singlePress || (k.tapAction === 'Backspace' ? '⌫' : k.tapAction === 'Enter' ? '↵' : k.tapAction === 'Shift' ? '⇧' : '')).slice(0, 6);
              return (
                <div
                  key={k.id}
                  style={{
                    flex: `${k.width ?? (isSpace ? 4 : 1)} 1 0%`,
                    background: bg,
                    color,
                    borderRadius: `${keyRadius}px`,
                    fontFamily: fontFamily || undefined,
                  }}
                  className="h-6 px-0.5 flex items-center justify-center text-[9px] font-semibold truncate shadow-2xs select-none"
                >
                  {text}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

function resolveThemeById(themes: KeyboardTheme[], id: string, activeThemeId: string): KeyboardTheme {
  return (
    themes.find((t) => t.id === id) ??
    themes.find((t) => t.id === activeThemeId) ??
    themes[0]
  );
}

function resolveFontFamilyFromToken(
  token: string,
  customFonts: CustomFontAsset[]
): string | undefined {
  if (!token) return undefined;
  if (token.startsWith('custom:')) {
    const id = token.slice('custom:'.length);
    const found = customFonts.find((f) => f.id === id);
    return found ? `'${found.family}', sans-serif` : undefined;
  }
  return token || undefined;
}

interface DefaultThemeListProps {
  layouts: KeyboardLayout[];
  themes: KeyboardTheme[];
  activeThemeId: string;
  layoutThemeMap: Record<string, string>;
  customFonts: CustomFontAsset[];
  showSubtexts: boolean;
  onApplyTheme: (layoutId: string, themeId: string) => void;
}

export const DefaultThemePickerList: React.FC<DefaultThemeListProps> = ({
  layouts,
  themes,
  activeThemeId,
  layoutThemeMap,
  customFonts,
  showSubtexts,
  onApplyTheme,
}) => {
  const [expandedLayoutId, setExpandedLayoutId] = useState<string | null>(null);
  const [previewThemeByLayout, setPreviewThemeByLayout] = useState<Record<string, string | null>>({});

  return (
    <div className="space-y-1.5">
      {layouts.map((lay) => {
        const typeOpt = resolveLayoutTypeOption(lay);
        const assignedId = layoutThemeMap[lay.id] ?? '';
        const assignedTheme = assignedId ? themes.find((t) => t.id === assignedId) : null;
        const isOpen = expandedLayoutId === lay.id;
        const previewToken = previewThemeByLayout[lay.id];
        const layoutFontToken = lay.customFontId ? `custom:${lay.customFontId}` : lay.fontFamily ?? '';
        const layoutFontFamily = resolveFontFamilyFromToken(layoutFontToken, customFonts);

        return (
          <div
            key={lay.id}
            data-testid={`default-theme-row-${lay.id}`}
            className="rounded-xl border border-pink-200/80 bg-white overflow-hidden"
          >
            <button
              type="button"
              data-testid={`default-theme-layout-btn-${lay.id}`}
              onClick={() => setExpandedLayoutId((cur) => (cur === lay.id ? null : lay.id))}
              className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-pink-50/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-rose-600 text-white flex items-center justify-center shrink-0">
                  <Palette className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-900 truncate">{lay.name}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${typeOpt.badgeClass}`}>
                      {typeOpt.label}
                    </span>
                  </div>
                  <div className="text-[11px] text-pink-700 font-semibold truncate">
                    {assignedTheme ? assignedTheme.name : 'গ্লোবাল অ্যাক্টিভ থিম'}
                  </div>
                  {showSubtexts && (
                    <div className="text-[10px] text-slate-500">
                      Preview করে পছন্দ হলে Apply চাপুন
                    </div>
                  )}
                </div>
              </div>
              <span className="flex items-center gap-1 text-[10px] font-bold text-pink-800 shrink-0">
                <span>{isOpen ? 'Hide' : 'Select'}</span>
                {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </span>
            </button>

            {isOpen && (
              <div className="border-t border-pink-100 bg-pink-50/30 p-2 space-y-1.5">
                {previewToken !== undefined && previewToken !== null && (
                  <div className="pb-1">
                    <MiniLayoutPreview
                      layout={lay}
                      theme={resolveThemeById(themes, previewToken || activeThemeId, activeThemeId)}
                      fontFamily={layoutFontFamily}
                      label={`Theme Preview: ${
                        previewToken
                          ? themes.find((t) => t.id === previewToken)?.name || 'Theme'
                          : 'গ্লোবাল অ্যাক্টিভ থিম'
                      }`}
                    />
                  </div>
                )}

                <div className="max-h-72 overflow-y-auto space-y-1 pr-0.5">
                  {/* Global default option */}
                  {(() => {
                    const isApplied = assignedId === '';
                    const isPreviewing = previewThemeByLayout[lay.id] === '';
                    const globalTheme = resolveThemeById(themes, activeThemeId, activeThemeId);
                    return (
                      <div
                        className={`rounded-lg border px-2 py-1.5 flex items-center justify-between gap-2 ${
                          isApplied
                            ? 'border-emerald-400 bg-emerald-50/70'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className="w-5 h-5 rounded border border-slate-300 shrink-0"
                            style={{ background: globalTheme ? resolveThemeBoardBackground(globalTheme, lay.id) : '#1E293B' }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              গ্লোবাল অ্যাক্টিভ থিম
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewThemeByLayout((prev) => ({
                                ...prev,
                                [lay.id]: isPreviewing ? null : '',
                              }))
                            }
                            className={`px-2 py-1 rounded-md text-[10px] font-bold border flex items-center gap-1 cursor-pointer ${
                              isPreviewing
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => onApplyTheme(lay.id, '')}
                            className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                              isApplied
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-900 text-white hover:bg-slate-700'
                            }`}
                          >
                            {isApplied && <Check className="w-3 h-3" />}
                            {isApplied ? 'Applied' : 'Apply'}
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {themes.map((theme) => {
                    const isApplied = assignedId === theme.id;
                    const isPreviewing = previewThemeByLayout[lay.id] === theme.id;
                    return (
                      <div
                        key={theme.id}
                        data-testid={`default-theme-item-${lay.id}-${theme.id}`}
                        className={`rounded-lg border px-2 py-1.5 flex items-center justify-between gap-2 ${
                          isApplied
                            ? 'border-emerald-400 bg-emerald-50/70'
                            : isPreviewing
                            ? 'border-indigo-400 bg-indigo-50/50'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className="w-5 h-5 rounded border border-slate-300 shrink-0 shadow-2xs"
                            style={{
                              background: resolveThemeBoardBackground(theme, lay.id),
                            }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {theme.name}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            data-testid={`default-theme-preview-${lay.id}-${theme.id}`}
                            onClick={() =>
                              setPreviewThemeByLayout((prev) => ({
                                ...prev,
                                [lay.id]: isPreviewing ? null : theme.id,
                              }))
                            }
                            className={`px-2 py-1 rounded-md text-[10px] font-bold border flex items-center gap-1 cursor-pointer ${
                              isPreviewing
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            Preview
                          </button>
                          <button
                            type="button"
                            data-testid={`default-theme-apply-${lay.id}-${theme.id}`}
                            onClick={() => onApplyTheme(lay.id, theme.id)}
                            className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                              isApplied
                                ? 'bg-emerald-600 text-white'
                                : 'bg-pink-600 text-white hover:bg-pink-700'
                            }`}
                          >
                            {isApplied && <Check className="w-3 h-3" />}
                            {isApplied ? 'Applied' : 'Apply'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

interface DefaultFontListProps {
  layouts: KeyboardLayout[];
  themes: KeyboardTheme[];
  activeThemeId: string;
  layoutThemeMap: Record<string, string>;
  customFonts: CustomFontAsset[];
  showSubtexts: boolean;
  onApplyFont: (layoutId: string, fontToken: string) => void;
}

export const DefaultFontPickerList: React.FC<DefaultFontListProps> = ({
  layouts,
  themes,
  activeThemeId,
  layoutThemeMap,
  customFonts,
  showSubtexts,
  onApplyFont,
}) => {
  const [expandedLayoutId, setExpandedLayoutId] = useState<string | null>(null);
  const [previewFontByLayout, setPreviewFontByLayout] = useState<Record<string, string | null>>({});

  const allFontOptions = useMemo(
    () => [
      ...BUILT_IN_KEY_FONT_OPTIONS.map((opt) => ({
        key: opt.value || '__default__',
        token: opt.value,
        label: opt.label,
        family: opt.value || undefined,
        isCustom: false,
      })),
      ...customFonts.map((cf) => ({
        key: `custom:${cf.id}`,
        token: `custom:${cf.id}`,
        label: cf.name,
        family: `'${cf.family}', sans-serif`,
        isCustom: true,
      })),
    ],
    [customFonts]
  );

  return (
    <div className="space-y-1.5">
      {layouts.map((lay) => {
        const typeOpt = resolveLayoutTypeOption(lay);
        const currentToken = lay.customFontId
          ? `custom:${lay.customFontId}`
          : lay.fontFamily ?? '';
        const currentOpt = allFontOptions.find((f) => f.token === currentToken);
        const isOpen = expandedLayoutId === lay.id;
        const previewToken = previewFontByLayout[lay.id];
        const layoutTheme = resolveThemeById(
          themes,
          layoutThemeMap[lay.id] || activeThemeId,
          activeThemeId
        );

        return (
          <div
            key={lay.id}
            data-testid={`default-font-row-${lay.id}`}
            className="rounded-xl border border-indigo-200/80 bg-white overflow-hidden"
          >
            <button
              type="button"
              data-testid={`default-font-layout-btn-${lay.id}`}
              onClick={() => setExpandedLayoutId((cur) => (cur === lay.id ? null : lay.id))}
              className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-indigo-50/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shrink-0">
                  <Type className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-900 truncate">{lay.name}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${typeOpt.badgeClass}`}>
                      {typeOpt.label}
                    </span>
                  </div>
                  <div className="text-[11px] text-indigo-700 font-semibold truncate">
                    {currentOpt?.label || 'Default System Font'}
                  </div>
                  {showSubtexts && (
                    <div className="text-[10px] text-slate-500">
                      Preview করে পছন্দ হলে Apply চাপুন
                    </div>
                  )}
                </div>
              </div>
              <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-800 shrink-0">
                <span>{isOpen ? 'Hide' : 'Select'}</span>
                {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </span>
            </button>

            {isOpen && (
              <div className="border-t border-indigo-100 bg-indigo-50/30 p-2 space-y-1.5">
                {previewToken !== undefined && previewToken !== null && (
                  <div className="pb-1">
                    <MiniLayoutPreview
                      layout={lay}
                      theme={layoutTheme}
                      fontFamily={resolveFontFamilyFromToken(previewToken, customFonts)}
                      label={`Font Preview: ${
                        allFontOptions.find((f) => f.token === previewToken)?.label || 'Default Font'
                      }`}
                    />
                  </div>
                )}

                <div className="max-h-72 overflow-y-auto space-y-1 pr-0.5">
                  {allFontOptions.map((opt) => {
                    const isApplied = currentToken === opt.token;
                    const isPreviewing = previewFontByLayout[lay.id] === opt.token;
                    return (
                      <div
                        key={opt.key}
                        data-testid={`default-font-item-${lay.id}-${opt.key}`}
                        className={`rounded-lg border px-2 py-1.5 flex items-center justify-between gap-2 ${
                          isApplied
                            ? 'border-emerald-400 bg-emerald-50/70'
                            : isPreviewing
                            ? 'border-indigo-400 bg-indigo-50/50'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                            <span className="truncate">{opt.label}</span>
                            {opt.isCustom && (
                              <span className="text-[9px] font-bold px-1 rounded bg-violet-100 text-violet-700 shrink-0">
                                Custom
                              </span>
                            )}
                          </div>
                          <div
                            className="text-[11px] text-slate-600 truncate"
                            style={{ fontFamily: opt.family }}
                          >
                            {lay.languageTag === 'bn' ? 'ক খ গ বাংলা কিবোর্ড' : 'Abc TalGol Keyboard'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            data-testid={`default-font-preview-${lay.id}-${opt.key}`}
                            onClick={() =>
                              setPreviewFontByLayout((prev) => ({
                                ...prev,
                                [lay.id]: isPreviewing ? null : opt.token,
                              }))
                            }
                            className={`px-2 py-1 rounded-md text-[10px] font-bold border flex items-center gap-1 cursor-pointer ${
                              isPreviewing
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            Preview
                          </button>
                          <button
                            type="button"
                            data-testid={`default-font-apply-${lay.id}-${opt.key}`}
                            onClick={() => onApplyFont(lay.id, opt.token)}
                            className={`px-2 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                              isApplied
                                ? 'bg-emerald-600 text-white'
                                : 'bg-indigo-600 text-white hover:bg-indigo-700'
                            }`}
                          >
                            {isApplied && <Check className="w-3 h-3" />}
                            {isApplied ? 'Applied' : 'Apply'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
