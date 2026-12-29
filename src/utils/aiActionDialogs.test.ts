import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_CHAT_PROVIDERS,
  AI_REPLY_TONES,
  AI_TOOL_DIALOGS,
  buildAiActionSystemInstruction,
  FREE_GEMINI_MODELS,
  getChatProviderMeta,
  getReplyToneMeta,
  getToolDialogMeta,
  isFreeGeminiModel,
  MAX_CHAT_UPLOAD_BYTES,
  sanitizeFreeGeminiModel,
  validateChatFileUpload,
} from '../shared/aiPrompts';
import { normalizeAiServerBaseUrl, resolveAiApiUrl } from './aiClient';

test('Tools tab defines strictly the 6 required tools with exact dialog titles', () => {
  assert.deepEqual(
    AI_TOOL_DIALOGS.map((t) => ({ label: t.buttonLabel, title: t.dialogTitle })),
    [
      { label: 'Correction', title: 'Correction Ai' },
      { label: 'Spelling', title: 'Spelling Ai' },
      { label: 'Rewrite', title: 'Rewrite Ai' },
      { label: 'Translate', title: 'Translator Ai' },
      { label: 'Summarize', title: 'Summarize Ai' },
      { label: 'Paraphrase', title: 'Paraphrase Ai' },
    ]
  );
  assert.equal(getToolDialogMeta('translate').dialogTitle, 'Translator Ai');
});

test('Replys tab defines strictly the 8 required tones', () => {
  assert.deepEqual(
    AI_REPLY_TONES.map((t) => t.label),
    ['Friendly', 'Professional', 'Formal', 'Casual', 'Funny', 'Emotional', 'Confident', 'Polite']
  );
  assert.equal(getReplyToneMeta('Polite').dialogTitle, 'Polite Reply Ai');
});

test('Chat providers list includes Gemini, Groq Cloud, OpenRouter, OpenAI (ChatGPT), and DeepSeek', () => {
  assert.deepEqual(
    AI_CHAT_PROVIDERS.map((p) => p.id),
    ['gemini', 'groq', 'openrouter', 'chatgpt', 'deepseek']
  );
  assert.equal(getChatProviderMeta('gemini').name, 'Google Gemini');
  assert.equal(getChatProviderMeta('gemini').freeTier, true);
  assert.equal(getChatProviderMeta('groq').name, 'Groq Cloud');
  assert.equal(getChatProviderMeta('openrouter').name, 'OpenRouter');
  assert.equal(getChatProviderMeta('openrouter').shortName, 'Router');
  assert.equal(getChatProviderMeta('chatgpt').name, 'OpenAI (ChatGPT)');
  assert.equal(getChatProviderMeta('deepseek').name, 'DeepSeek');
  assert.equal(isFreeGeminiModel('gemini-helium'), true);
  assert.equal(isFreeGeminiModel('gemini-3.5-flash-lite'), true);
  assert.equal(isFreeGeminiModel('gemini-3.1-flash-lite-image'), false);
  assert.equal(sanitizeFreeGeminiModel('gemini-3.1-flash-lite-image'), 'gemini-3.5-flash-lite');
  assert.equal(sanitizeFreeGeminiModel('gemini-2.5-flash'), 'gemini-3.5-flash-lite');
  assert.deepEqual([...FREE_GEMINI_MODELS], ['gemini-3.5-flash-lite', 'gemini-helium']);
});

test('buildAiActionSystemInstruction produces tailored rules for all tools and reply tones', () => {
  assert.match(buildAiActionSystemInstruction('correction'), /grammar/i);
  assert.match(buildAiActionSystemInstruction('spelling'), /spelling/i);
  assert.match(buildAiActionSystemInstruction('rewrite'), /rewrite/i);
  assert.match(buildAiActionSystemInstruction('translate'), /Bengali.*English/i);
  assert.match(buildAiActionSystemInstruction('summarize'), /summar/i);
  assert.match(buildAiActionSystemInstruction('paraphrase'), /paraphras/i);
  assert.match(buildAiActionSystemInstruction('reply', 'Funny'), /Funny/);
});

test('validateChatFileUpload accepts supported files and rejects oversized/unsupported ones', () => {
  assert.deepEqual(validateChatFileUpload('image/png', 1024), { ok: true, blockType: 'image' });
  assert.deepEqual(validateChatFileUpload('application/pdf', 2048), { ok: true, blockType: 'document' });
  assert.deepEqual(validateChatFileUpload('audio/mpeg', 2048), { ok: true, blockType: 'audio' });
  assert.deepEqual(validateChatFileUpload('text/plain', 512), { ok: true, blockType: 'text' });
  assert.equal(validateChatFileUpload('application/zip', 1024).ok, false);
  assert.equal(validateChatFileUpload('image/png', MAX_CHAT_UPLOAD_BYTES + 1).ok, false);
  assert.equal(validateChatFileUpload('image/png', 0).ok, false);
});

test('normalizeAiServerBaseUrl validates HTTPS backend URLs and strips /api/ai suffixes', () => {
  assert.equal(
    normalizeAiServerBaseUrl('https://my-talgol.run.app/'),
    'https://my-talgol.run.app'
  );
  assert.equal(
    normalizeAiServerBaseUrl('https://my-talgol.run.app/api/ai/status'),
    'https://my-talgol.run.app'
  );
  assert.equal(
    normalizeAiServerBaseUrl('my-talgol.run.app'),
    'https://my-talgol.run.app'
  );
  assert.equal(
    normalizeAiServerBaseUrl('http://127.0.0.1:3000/api/ai/action'),
    'http://127.0.0.1:3000'
  );
  assert.equal(normalizeAiServerBaseUrl('http://insecure.example.com'), null);
  assert.equal(normalizeAiServerBaseUrl('javascript:alert(1)'), null);
  assert.equal(normalizeAiServerBaseUrl('https://appassets.androidplatform.net'), null);
  assert.equal(normalizeAiServerBaseUrl(''), null);
  assert.equal(
    resolveAiApiUrl('/api/ai/action', 'https://my-talgol.run.app/'),
    'https://my-talgol.run.app/api/ai/action'
  );
});
