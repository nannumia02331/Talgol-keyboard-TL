/**
 * Pure glide-typing helpers: deduplicates dragged key sequences and ranks
 * dictionary candidates by start/end anchor, length proximity, and subsequence match.
 */

export function normalizeGlideChar(raw: string): string {
  return raw.trim().toLowerCase();
}

export function appendGlideKey(sequence: string[], rawLabel: string): string[] {
  const ch = normalizeGlideChar(rawLabel);
  if (!ch || ch.length > 2) return sequence;
  if (sequence.length > 0 && sequence[sequence.length - 1] === ch) {
    return sequence;
  }
  return [...sequence.slice(-31), ch];
}

export function isSubsequence(needle: string, haystack: string): boolean {
  let ni = 0;
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
    if (haystack[hi] === needle[ni]) {
      ni += 1;
    }
  }
  return ni === needle.length;
}

export function collapseRepeatedChars(str: string): string {
  let out = '';
  for (const ch of str) {
    if (out.length === 0 || out[out.length - 1] !== ch) {
      out += ch;
    }
  }
  return out;
}

export function scoreGlideCandidate(sequenceStr: string, candidate: string): number {
  const seq = sequenceStr.trim().toLowerCase();
  const word = candidate.trim().toLowerCase();
  if (!seq || !word) return -1;
  if (seq === word) return 1000;

  const collapsedWord = collapseRepeatedChars(word);
  let score = 0;

  if (word[0] === seq[0]) score += 45;
  else return -1;

  if (word[word.length - 1] === seq[seq.length - 1]) score += 40;
  else if (seq.length >= 3) score += 8;

  // Fast glides often skip intermediate letters (e.g. wtr -> water), while
  // slower glides hit extra neighboring letters (e.g. heylo -> hello).
  let pathIdx = 0;
  let wordInPath = 0;
  for (let i = 0; i < collapsedWord.length; i++) {
    const pos = seq.indexOf(collapsedWord[i], pathIdx);
    if (pos !== -1) {
      wordInPath += 1;
      pathIdx = pos + 1;
    }
  }
  const wordCoverage = wordInPath / Math.max(1, collapsedWord.length);

  let wordIdx = 0;
  let pathInWord = 0;
  for (let i = 0; i < seq.length; i++) {
    const pos = collapsedWord.indexOf(seq[i], wordIdx);
    if (pos !== -1) {
      pathInWord += 1;
      wordIdx = pos + 1;
    }
  }
  const pathCoverage = pathInWord / Math.max(1, seq.length);

  const effectiveCoverage = Math.max(wordCoverage, pathCoverage * 0.9);
  if (effectiveCoverage < 0.55) return -1;
  score += Math.round(wordCoverage * 95 + pathCoverage * 65);

  if (isSubsequence(collapsedWord, seq)) {
    score += 35;
  } else if (isSubsequence(seq, collapsedWord)) {
    score += 25;
  }

  const lenDiff = Math.abs(collapsedWord.length - seq.length);
  score -= lenDiff * 6;

  return score;
}

export function matchGlideWord(sequence: string[], candidates: string[]): string | null {
  if (sequence.length < 2) return null;
  const seqStr = sequence.join('');
  if (seqStr.length < 2) return null;

  let bestWord: string | null = null;
  let bestScore = -1;

  const seen = new Set<string>();
  for (const raw of candidates) {
    const word = raw.trim();
    if (!word || seen.has(word)) continue;
    seen.add(word);
    const s = scoreGlideCandidate(seqStr, word);
    if (s > bestScore) {
      bestScore = s;
      bestWord = word;
    }
  }

  if (bestWord && bestScore >= 120) {
    return bestWord;
  }
  return seqStr;
}
