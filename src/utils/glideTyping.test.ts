import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  appendGlideKey,
  matchGlideWord,
  scoreGlideCandidate,
} from './glideTyping';

describe('glideTyping helpers', () => {
  it('deduplicates consecutive repeated keys and normalizes case', () => {
    let seq: string[] = [];
    seq = appendGlideKey(seq, 'H');
    seq = appendGlideKey(seq, 'h');
    seq = appendGlideKey(seq, 'E');
    seq = appendGlideKey(seq, 'L');
    seq = appendGlideKey(seq, 'L');
    seq = appendGlideKey(seq, 'O');
    assert.deepEqual(seq, ['h', 'e', 'l', 'o']);
  });

  it('matches best dictionary candidate from a glide path', () => {
    const candidates = ['help', 'hello', 'hero', 'world', 'hold'];
    assert.equal(matchGlideWord(['h', 'e', 'l', 'o'], candidates), 'hello');
    assert.equal(matchGlideWord(['h', 'e', 'p'], candidates), 'help');
  });

  it('scores exact first/last anchored matches higher than unrelated words', () => {
    assert.ok(scoreGlideCandidate('wtr', 'water') > scoreGlideCandidate('wtr', 'later'));
    assert.equal(matchGlideWord(['a'], ['about']), null);
  });

  it('falls back to raw sequence when no candidate matches closely', () => {
    assert.equal(matchGlideWord(['x', 'z', 'q'], ['hello', 'world']), 'xzq');
  });
});
