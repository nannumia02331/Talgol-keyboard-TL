export interface BanglishDialogPlacement {
  topPadding: number;
  maxHeight: number;
}

/**
 * Places the compact Banglish Dictionary dialog lower around the middle of the
 * screen (~45% viewport center), clamped strictly above the suggestion bar and
 * keyboard so no keys or suggestions are covered.
 */
export function computeBanglishDialogPlacement(
  viewportHeight: number,
  keyboardTop: number | null,
  minTopPadding = 12,
  gapAboveKeyboard = 24,
  dialogHeight = 148
): BanglishDialogPlacement {
  const safeVh = Math.max(240, viewportHeight);
  const safeDialogH = Math.max(100, dialogHeight);
  const safeMinTop = Math.max(0, minTopPadding);
  const desiredTop = Math.round(safeVh * 0.34 - safeDialogH / 2);

  if (keyboardTop !== null && Number.isFinite(keyboardTop) && keyboardTop > safeMinTop + 60) {
    const maxTopAboveKeyboard = Math.floor(keyboardTop - safeDialogH - gapAboveKeyboard);
    const clampedTop = Math.max(safeMinTop, Math.min(desiredTop, maxTopAboveKeyboard));
    const maxAvailableHeight = Math.max(148, Math.floor(keyboardTop - clampedTop - gapAboveKeyboard));
    return {
      topPadding: clampedTop,
      maxHeight: maxAvailableHeight,
    };
  }

  const clampedTop = Math.max(
    safeMinTop,
    Math.min(desiredTop, Math.max(safeMinTop, safeVh - safeDialogH - safeMinTop))
  );
  return {
    topPadding: clampedTop,
    maxHeight: Math.max(156, Math.floor(safeVh - clampedTop - safeMinTop)),
  };
}

/**
 * Computes the vertical center Y coordinate for the Save or Increase Rank dialog
 * so it sits centered right over the middle of the keyboard area (lower than the
 * top of the screen) while staying clamped safely inside the viewport.
 */
export function computeRankBoostDialogCenterY(
  viewportHeight: number,
  keyboardTop: number | null,
  keyboardHeight: number | null,
  dialogHeight = 230,
  edgeMargin = 10
): number {
  const safeVh = Math.max(240, viewportHeight);
  const halfH = Math.max(60, dialogHeight / 2);
  const minCenter = Math.min(safeVh / 2, halfH + edgeMargin);
  const maxCenter = Math.max(minCenter, safeVh - halfH - edgeMargin);

  let targetY = safeVh * 0.62;
  if (
    keyboardTop !== null &&
    keyboardHeight !== null &&
    Number.isFinite(keyboardTop) &&
    Number.isFinite(keyboardHeight) &&
    keyboardHeight > 80
  ) {
    targetY = keyboardTop + keyboardHeight * 0.5;
  }

  return Math.round(Math.max(minCenter, Math.min(maxCenter, targetY)));
}

export interface AiDialogLayoutMetrics {
  /** Exact extra overlay height (CSS px) to request from Android docked IME host. */
  overlayHeight: number;
  /** Maximum card height (CSS px) clamped so header (Clear/Insert/Close) and footer never clip. */
  maxHeight: number;
  /** Top padding (CSS px) when rendered inside the fixed portal backdrop. */
  topPadding: number;
  /** Top padding (CSS px) inside the docked IME wrapper. */
  dockedPaddingTop: number;
  /** Bottom padding (CSS px) inside the docked IME wrapper. */
  dockedPaddingBottom: number;
}

/**
 * Computes consistent height and padding metrics for both AiActionDialog and AiChatDialog
 * across docked Android IME mode and web/studio/floating portal mode so the top header bar
 * (Title, Clear, Insert, Close) and bottom footer always stay fully visible.
 */
export function computeAiDialogLayoutMetrics(params: {
  kind: 'action' | 'chat';
  isDockedIme: boolean;
  viewportHeight: number;
  keyboardTop: number | null;
  keyboardHeight: number | null;
  minTopPadding?: number;
  gapAboveKeyboard?: number;
}): AiDialogLayoutMetrics {
  const {
    kind,
    isDockedIme,
    viewportHeight,
    keyboardTop,
    keyboardHeight,
    minTopPadding = 12,
    gapAboveKeyboard = 16,
  } = params;

  const safeVh = Math.max(240, Number.isFinite(viewportHeight) ? viewportHeight : 800);
  const dockedPaddingTop = 6;
  const dockedPaddingBottom = 8;
  const dockedTotalPad = dockedPaddingTop + dockedPaddingBottom;
  const preferredDockedCardH = kind === 'chat' ? 304 : 248;
  const overlayHeight = preferredDockedCardH + dockedTotalPad;

  if (isDockedIme) {
    const safeKbH =
      keyboardHeight !== null && Number.isFinite(keyboardHeight) && keyboardHeight > 80
        ? keyboardHeight
        : 320;
    const availableAboveKb = Math.max(0, Math.floor(safeVh - safeKbH));
    // Before Android finishes expanding the WebView, availableAboveKb may briefly be tiny;
    // clamp strictly once space is available so the top edge never overflows above y=0.
    const maxHeight =
      availableAboveKb >= 150
        ? Math.max(136, Math.min(preferredDockedCardH, availableAboveKb - dockedTotalPad))
        : preferredDockedCardH;
    return {
      overlayHeight,
      maxHeight,
      topPadding: dockedPaddingTop,
      dockedPaddingTop,
      dockedPaddingBottom,
    };
  }

  const preferredPortalCardH = kind === 'chat' ? 316 : 254;
  const placement = computeBanglishDialogPlacement(
    safeVh,
    keyboardTop,
    minTopPadding,
    gapAboveKeyboard,
    preferredPortalCardH
  );
  const maxByViewport = Math.max(156, Math.floor(safeVh - placement.topPadding - minTopPadding));
  const maxByKeyboard = Math.max(156, placement.maxHeight);
  const maxHeight = Math.min(preferredPortalCardH, maxByViewport, maxByKeyboard);

  return {
    overlayHeight,
    maxHeight,
    topPadding: placement.topPadding,
    dockedPaddingTop,
    dockedPaddingBottom,
  };
}

/**
 * Returns true only when a pointer/touch interaction occurs outside BOTH
 * the active AI dialogue box and the keyboard itself.
 */
export function shouldCloseAiDialogOnOutsideTap(params: {
  insideDialog: boolean;
  insideKeyboard: boolean;
}): boolean {
  return !params.insideDialog && !params.insideKeyboard;
}


