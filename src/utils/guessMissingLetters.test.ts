import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import initSqlJs, { Database } from 'sql.js';
import { banglishSkeleton, normalizeBanglishKey } from './banglishTransliterator';
import {
  bengaliSkeleton,
  englishSkeleton,
  foldBengaliCharForMatch,
  scoreGuessMissing,
  stripBengaliHasantForMatch,
} from './wordSuggestionEngine';

function queryTestHelper(
  db: Database,
  lang: 'en' | 'bn' | 'banglish',
  typedRaw: string,
  guessMissingLetters: boolean,
  limit = 10
): string[] {
  const q = lang === 'bn' ? typedRaw.trim() : typedRaw.trim().toLowerCase();
  const qChars = Array.from(q);
  const qFirst = qChars[0] || '';
  const qNoHasant = lang === 'bn' ? stripBengaliHasantForMatch(q) : '';
  const qPhon = lang === 'banglish' ? normalizeBanglishKey(q) : '';
  const qPhonChars = lang === 'banglish' ? Array.from(qPhon) : [];
  const qSkel =
    lang === 'en'
      ? englishSkeleton(q)
      : lang === 'banglish'
      ? banglishSkeleton(q)
      : bengaliSkeleton(q);

  const candidates = new Map<
    string,
    { word: string; wordLower: string; skeleton: string; freq: number }
  >();
  const add = (sql: string, params: Array<string | number>) => {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    while (stmt.step()) {
      const r = stmt.get();
      const word = String(r[0] ?? '');
      const wordLower = String(r[1] ?? '');
      const skeleton = String(r[2] ?? '');
      const freq = Number(r[3] ?? 100);
      const key = lang === 'banglish' ? `${wordLower}::${word}` : wordLower;
      if (word && !candidates.has(key)) {
        candidates.set(key, { word, wordLower, skeleton, freq });
      }
    }
    stmt.free();
  };

  if (qChars.length === 1) {
    add(
      'SELECT word, word_lower, skeleton, freq FROM words WHERE first_char = ? ORDER BY freq DESC LIMIT 45',
      [qFirst]
    );
  } else {
    add(
      'SELECT word, word_lower, skeleton, freq FROM words WHERE word_lower >= ? AND word_lower < ? ORDER BY freq DESC, length(word_lower) ASC LIMIT 60',
      [q, `${q}\uffff`]
    );
  }
  if (lang === 'banglish' && qSkel.length >= 2) {
    add(
      'SELECT word, word_lower, skeleton, freq FROM words WHERE skeleton >= ? AND skeleton < ? ORDER BY freq DESC, length(word_lower) ASC LIMIT 80',
      [qSkel, `${qSkel}\uffff`]
    );
  }
  if (guessMissingLetters && qChars.length >= 2) {
    if (lang !== 'banglish' && qSkel.length >= 2) {
      add(
        'SELECT word, word_lower, skeleton, freq FROM words WHERE skeleton >= ? AND skeleton < ? ORDER BY freq DESC, length(word_lower) ASC LIMIT 80',
        [qSkel, `${qSkel}\uffff`]
      );
    }
    add(
      'SELECT word, word_lower, skeleton, freq FROM words WHERE first_char = ? AND length(word_lower) >= ? ORDER BY freq DESC LIMIT ?',
      [qFirst, qChars.length, lang === 'en' ? 600 : 650]
    );
  }

  const scored: Array<{ word: string; score: number }> = [];
  const freqScale = lang === 'banglish' ? 0.2 : 0.55;
  for (const row of candidates.values()) {
    const wChars = Array.from(row.wordLower);
    if (row.wordLower === q) {
      scored.push({ word: row.word, score: 5000 + row.freq });
      continue;
    }
    if (lang === 'bn' && guessMissingLetters && qNoHasant.length >= 2) {
      const wNoHasant = stripBengaliHasantForMatch(row.wordLower);
      if (wNoHasant === qNoHasant) {
        scored.push({ word: row.word, score: 3850 + row.freq });
        continue;
      }
      if (row.wordLower.startsWith(q)) {
        scored.push({
          word: row.word,
          score: 2600 + row.freq - Math.max(0, wChars.length - qChars.length) * 8,
        });
        continue;
      }
      if (wNoHasant.startsWith(qNoHasant)) {
        scored.push({
          word: row.word,
          score: 2400 + row.freq - Math.max(0, wChars.length - qChars.length) * 8,
        });
        continue;
      }
    } else if (row.wordLower.startsWith(q)) {
      scored.push({
        word: row.word,
        score: 2600 + row.freq - Math.max(0, wChars.length - qChars.length) * 8,
      });
      continue;
    }
    if (lang === 'banglish' && qPhon.length >= 2) {
      const wPhon = normalizeBanglishKey(row.wordLower);
      if (wPhon === qPhon) {
        scored.push({ word: row.word, score: 4200 + row.freq });
        continue;
      }
      if (wPhon.startsWith(qPhon)) {
        scored.push({
          word: row.word,
          score: 2100 + row.freq - Math.max(0, wPhon.length - qPhon.length) * 10,
        });
        continue;
      }
    }
    if (guessMissingLetters && qChars.length >= 2) {
      let s = scoreGuessMissing(qChars, wChars, qSkel, row, lang);
      if (s <= 0 && lang === 'banglish' && qPhonChars.length >= 2) {
        s = scoreGuessMissing(
          qPhonChars,
          Array.from(normalizeBanglishKey(row.wordLower)),
          qSkel,
          row,
          lang
        );
      }
      if (s > 0) {
        scored.push({ word: row.word, score: s });
      } else if (qSkel.length >= (lang === 'en' ? 3 : 2) && row.skeleton === qSkel) {
        scored.push({ word: row.word, score: 1350 + row.freq * freqScale });
      }
    }
  }
  scored.sort((a, b) => b.score - a.score);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of scored) {
    if (!seen.has(item.word)) {
      seen.add(item.word);
      out.push(item.word);
      if (out.length >= limit) break;
    }
  }
  return out;
}

test('Bengali & Banglish skeleton and folding helpers behave consistently', () => {
  assert.equal(foldBengaliCharForMatch('ৎ'), 'ত');
  assert.equal(foldBengaliCharForMatch('ড়'), 'ড');
  assert.equal(foldBengaliCharForMatch('ঢ়'), 'ঢ');
  assert.equal(foldBengaliCharForMatch('য়'), 'য');

  assert.equal(stripBengaliHasantForMatch('জন্মদিন'), 'জনমদিন');
  assert.equal(stripBengaliHasantForMatch('বন্ধু'), 'বনধু');
  assert.equal(stripBengaliHasantForMatch('উৎসব'), 'উতসব');
  assert.equal(stripBengaliHasantForMatch('চাঁদ'), 'চাদ');

  assert.equal(bengaliSkeleton('জন্মদিন'), 'জনমদন');
  assert.equal(bengaliSkeleton('বাংলাদেশ'), 'বংলদশ');
  assert.equal(bengaliSkeleton('বন্ধু'), 'বনধ');
  assert.equal(bengaliSkeleton('উৎসব'), 'উতসব');

  assert.equal(banglishSkeleton('bangladesh'), 'bnglds');
  assert.equal(banglishSkeleton('shomoy'), 'smy');
  assert.equal(banglishSkeleton('somoy'), 'smy');
  assert.equal(banglishSkeleton('bhalobasha'), 'vlbs');
  assert.equal(banglishSkeleton('valobasha'), 'vlbs');
  assert.equal(banglishSkeleton('utsob'), 'utsb');
  assert.equal(banglishSkeleton('utosob'), 'utsb');
});

test('Real SQLite databases guess missing hasant, vowels, consonants, and respect per-language toggles', async () => {
  const SQL = await initSqlJs();
  const openDb = (name: string) =>
    new SQL.Database(new Uint8Array(fs.readFileSync(path.join('public', 'db', name))));

  const bnDb = openDb('bengali.db');
  const blDb = openDb('banglish.db');
  const enDb = openDb('English.db');

  try {
    // Bengali: missing hasant (্)
    const bnHasantCases: Array<[string, string]> = [
      ['জনমদিন', 'জন্মদিন'],
      ['বনধু', 'বন্ধু'],
      ['সকুল', 'স্কুল'],
      ['পরশন', 'প্রশ্ন'],
      ['ধনযবাদ', 'ধন্যবাদ'],
      ['বিশবাস', 'বিশ্বাস'],
      ['সবাগতম', 'স্বাগতম'],
      ['সবাধীনতা', 'স্বাধীনতা'],
      ['কষমা', 'ক্ষমা'],
      ['গাইবানধা', 'গাইবান্ধা'],
      ['আনতরজাতিক', 'আন্তর্জাতিক'],
      ['উতসব', 'উৎসব'],
      ['চাদ', 'চাঁদ'],
    ];
    for (const [typed, expected] of bnHasantCases) {
      const res = queryTestHelper(bnDb, 'bn', typed, true, 10);
      assert.ok(res.includes(expected), `bn "${typed}" should suggest "${expected}", got ${JSON.stringify(res)}`);
    }

    // Bengali: missing kar + hasant + consonants + swapped kar
    const bnMissingCases: Array<[string, string]> = [
      ['বংলদশ', 'বাংলাদেশ'],
      ['জনমদন', 'জন্মদিন'],
      ['ধনবাদ', 'ধন্যবাদ'],
      ['বাংদেশ', 'বাংলাদেশ'],
      ['জনদিন', 'জন্মদিন'],
      ['পশন', 'প্রশ্ন'],
      ['সাগতম', 'স্বাগতম'],
      ['বিশাস', 'বিশ্বাস'],
      ['জনমদীন', 'জন্মদিন'],
    ];
    for (const [typed, expected] of bnMissingCases) {
      const res = queryTestHelper(bnDb, 'bn', typed, true, 10);
      assert.ok(res.includes(expected), `bn "${typed}" should suggest "${expected}", got ${JSON.stringify(res)}`);
    }

    // Bengali toggle OFF disables missing-letter guessing
    const bnOff = queryTestHelper(bnDb, 'bn', 'বংলদশ', false, 10);
    assert.ok(!bnOff.includes('বাংলাদেশ'), `bn OFF should not guess বাংলাদেশ for বংলদশ, got ${JSON.stringify(bnOff)}`);

    // Banglish: missing vowels, consonants, and phonetic equivalence
    const blCases: Array<[string, string]> = [
      ['bngldsh', 'বাংলাদেশ'],
      ['dhnbd', 'ধন্যবাদ'],
      ['dnbd', 'ধন্যবাদ'],
      ['bngd', 'বাংলাদেশ'],
      ['kmn', 'কেমন'],
      ['sndr', 'সুন্দর'],
      ['jnmdn', 'জন্মদিন'],
      ['prsn', 'প্রশ্ন'],
      ['utsob', 'উৎসব'],
      ['shomoy', 'সময়'],
      ['bhalobasha', 'ভালোবাসা'],
    ];
    for (const [typed, expected] of blCases) {
      const res = queryTestHelper(blDb, 'banglish', typed, true, 10);
      assert.ok(res.includes(expected), `banglish "${typed}" should suggest "${expected}", got ${JSON.stringify(res)}`);
    }

    // Banglish toggle OFF keeps phonetic exact match, disables missing-vowel guess
    const blOffExact = queryTestHelper(blDb, 'banglish', 'shomoy', false, 10);
    assert.ok(blOffExact.includes('সময়'), `banglish OFF should keep exact phonetic shomoy -> সময়`);
    const blOffMissing = queryTestHelper(blDb, 'banglish', 'bngldsh', false, 10);
    assert.ok(!blOffMissing.includes('বাংলাদেশ'), `banglish OFF should not guess bngldsh -> বাংলাদেশ, got ${JSON.stringify(blOffMissing)}`);

    // English: missing vowels, consonants, and transposed vowels
    const enCases: Array<[string, string]> = [
      ['ncsry', 'necessary'],
      ['brthdy', 'birthday'],
      ['bthdy', 'birthday'],
      ['kybd', 'Keyboard'],
      ['recieve', 'receive'],
      ['necesary', 'necessary'],
    ];
    for (const [typed, expected] of enCases) {
      const res = queryTestHelper(enDb, 'en', typed, true, 10);
      assert.ok(res.includes(expected), `en "${typed}" should suggest "${expected}", got ${JSON.stringify(res)}`);
    }
  } finally {
    bnDb.close();
    blDb.close();
    enDb.close();
  }
});

test('Rebuilt English.db includes last_char index and resolves all Vowel optional & Guess missing letters examples', async () => {
  const { queryDatabaseDirect } = await import('./wordSuggestionEngine');
  const SQL = await initSqlJs();
  const enDb = new SQL.Database(new Uint8Array(fs.readFileSync(path.join('public', 'db', 'English.db'))));
  try {
    const colInfo = enDb.exec('PRAGMA table_info(words)');
    const colNames = (colInfo[0]?.values ?? []).map((row) => String(row[1]));
    assert.ok(colNames.includes('last_char'), `Expected last_char column in English.db, got ${JSON.stringify(colNames)}`);

    const cases: Array<[string, string, boolean, boolean]> = [
      ['fbls', 'fabulous', true, true],
      ['intrntnlatn', 'internationalization', true, true],
      ['msspn', 'Mississippian', true, true],
      ['nsary', 'necessary', true, true],
      ['ncary', 'necessary', true, true],
      ['Thks', 'Thanks', true, true],
      ['bhday', 'birthday', true, true],
      ['btday', 'birthday', true, true],
      ['internatzation', 'internationalization', true, true],
    ];
    for (const [typed, expected, guessMissing, vowelOpt] of cases) {
      const results = queryDatabaseDirect(enDb, 'en', typed, guessMissing, 8, vowelOpt);
      assert.equal(
        results[0]?.toLowerCase(),
        expected.toLowerCase(),
        `Expected #1 for "${typed}" to be "${expected}", got ${JSON.stringify(results)}`
      );
    }
  } finally {
    enDb.close();
  }
});

