import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAiDialogLayoutMetrics,
  computeBanglishDialogPlacement,
  computeRankBoostDialogCenterY,
  shouldCloseAiDialogOnOutsideTap,
} from './dialogPositioning';

describe('dialogPositioning helpers', () => {
  it('places Banglish Dictionary dialog higher above the keyboard while preserving full button room', () => {
    const ime = computeBanglishDialogPlacement(844, 573, 10, 24, 148);
    assert.equal(ime.topPadding, 213);
    assert.ok(ime.topPadding + 148 <= 573 - 24);
    assert.ok(ime.maxHeight >= 148);

    const studio = computeBanglishDialogPlacement(844, 345, 10, 24, 148);
    assert.equal(studio.topPadding, 173);
    assert.ok(studio.topPadding + 148 <= 345 - 24);
  });

  it('preserves full 148px height so Cancel and Add buttons stay visible on compact screens', () => {
    const p = computeBanglishDialogPlacement(760, 290, 10, 24, 148);
    assert.equal(p.topPadding, 118);
    assert.equal(p.maxHeight, 148);
    assert.ok(p.topPadding + p.maxHeight <= 290 - 24);
  });

  it('places Banglish Dictionary cleanly above center when keyboard top is unavailable', () => {
    const p = computeBanglishDialogPlacement(800, null, 10, 24, 148);
    assert.equal(p.topPadding, 198);
    assert.ok(p.maxHeight >= 156);
  });

  it('centers the Save or Increase Rank dialog over the middle of the keyboard', () => {
    const studioY = computeRankBoostDialogCenterY(844, 345, 295, 220, 10);
    assert.equal(studioY, 493);

    const imeY = computeRankBoostDialogCenterY(844, 480, 340, 220, 10);
    assert.equal(imeY, 650);
  });

  it('clamps rank boost dialog inside viewport bottom margin', () => {
    const clampedY = computeRankBoostDialogCenterY(700, 520, 260, 240, 10);
    assert.equal(clampedY, 570);
  });

  it('computes docked IME AI dialog overlayHeight matching card maxHeight plus padding', () => {
    const action = computeAiDialogLayoutMetrics({
      kind: 'action',
      isDockedIme: true,
      viewportHeight: 620,
      keyboardTop: 262,
      keyboardHeight: 330,
    });
    assert.equal(action.overlayHeight, action.maxHeight + action.dockedPaddingTop + action.dockedPaddingBottom);
    assert.ok(action.maxHeight + action.dockedPaddingTop + action.dockedPaddingBottom <= 620 - 330);

    const chat = computeAiDialogLayoutMetrics({
      kind: 'chat',
      isDockedIme: true,
      viewportHeight: 680,
      keyboardTop: 318,
      keyboardHeight: 330,
    });
    assert.equal(chat.overlayHeight, chat.maxHeight + chat.dockedPaddingTop + chat.dockedPaddingBottom);
    assert.ok(chat.maxHeight + chat.dockedPaddingTop + chat.dockedPaddingBottom <= 680 - 330);
  });

  it('clamps docked IME AI dialog height tightly when Android limits total WebView height', () => {
    const constrainedChat = computeAiDialogLayoutMetrics({
      kind: 'chat',
      isDockedIme: true,
      viewportHeight: 590,
      keyboardTop: 240,
      keyboardHeight: 350,
    });
    // Only 240px exists above keyboard: card + 14px padding must never exceed 240px
    assert.ok(
      constrainedChat.maxHeight +
        constrainedChat.dockedPaddingTop +
        constrainedChat.dockedPaddingBottom <=
        240
    );
    assert.equal(constrainedChat.maxHeight, 226);

    const constrainedAction = computeAiDialogLayoutMetrics({
      kind: 'action',
      isDockedIme: true,
      viewportHeight: 540,
      keyboardTop: 200,
      keyboardHeight: 340,
    });
    assert.equal(constrainedAction.maxHeight, 186);
  });

  it('keeps portal AI dialogs strictly inside viewport top and above keyboard', () => {
    const action = computeAiDialogLayoutMetrics({
      kind: 'action',
      isDockedIme: false,
      viewportHeight: 844,
      keyboardTop: 320,
      keyboardHeight: 300,
    });
    assert.ok(action.topPadding >= 12);
    assert.ok(action.topPadding + action.maxHeight <= 320 - 16);

    const shortChat = computeAiDialogLayoutMetrics({
      kind: 'chat',
      isDockedIme: false,
      viewportHeight: 700,
      keyboardTop: 240,
      keyboardHeight: 300,
    });
    assert.equal(shortChat.topPadding, 12);
    assert.ok(shortChat.topPadding + shortChat.maxHeight <= 240 - 16);
  });

  it('closes AI dialog only when tapping outside both the dialog and the keyboard', () => {
    assert.equal(
      shouldCloseAiDialogOnOutsideTap({ insideDialog: false, insideKeyboard: false }),
      true
    );
    assert.equal(
      shouldCloseAiDialogOnOutsideTap({ insideDialog: true, insideKeyboard: false }),
      false
    );
    assert.equal(
      shouldCloseAiDialogOnOutsideTap({ insideDialog: false, insideKeyboard: true }),
      false
    );
    assert.equal(
      shouldCloseAiDialogOnOutsideTap({ insideDialog: true, insideKeyboard: true }),
      false
    );
  });
});
