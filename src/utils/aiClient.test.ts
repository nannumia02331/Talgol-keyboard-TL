import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_AI_SERVER_BASE_URL,
  normalizeAiServerBaseUrl,
} from './aiClient';

test('DEFAULT_AI_SERVER_BASE_URL points to the TalGol AI Studio URL and normalizes cleanly', () => {
  assert.equal(DEFAULT_AI_SERVER_BASE_URL, 'https://talgol-keyboard-nn.ai.studio/');
  assert.equal(
    normalizeAiServerBaseUrl(DEFAULT_AI_SERVER_BASE_URL),
    'https://talgol-keyboard-nn.ai.studio'
  );
});
