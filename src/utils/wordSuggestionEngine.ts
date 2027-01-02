import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import { getNativeImeConnection } from './androidBridge';
import {
  BanglishDictEntry,
  createEmptyUserDictionary,
  expandBanglishEntries,
  filterUserBanglishSuggestions,
  filterUserDictionarySuggestions,
  insertBanglishEntryIntoStore,
  insertWordIntoStore,
  loadUserDictionaryFromStorage,
  normalizeDictLookupKey,
  parseBulkDictionaryInput,
  sanitizeDictionaryCandidate,
  saveUserDictionaryToStorage,
  UserDictionaryStore,
} from './userDictionary';

import {
  banglishSkeleton,
  getBanglishQuickSuggestions,
  normalizeBanglishKey,
  transliterateBanglishToBengali,
} from './banglishTransliterator';
import {
  applyRankBoostsToSuggestions,
  boostSuggestionRankInStore,
  getSuggestionRankValue,
  loadSuggestionRankStoreFromStorage,
  saveSuggestionRankStoreToStorage,
  SuggestionRankStore,
} from './suggestionRankStore';

export type SuggestionLang = 'en' | 'bn' | 'banglish';
type DictLang = 'en' | 'bn';

function toDictLang(lang: SuggestionLang): DictLang {
  return lang === 'en' ? 'en' : 'bn';
}

interface DbWordRow {
  word: string;
  wordLower: string;
  skeleton: string;
  freq: number;
}

const ENGLISH_QUICK_FALLBACK = [
  'TalGol', 'Keyboard', 'Bangla', 'Thanks', 'necessary', 'birthday',
  'internationalization', 'Hello', 'Welcome', 'Today', 'Awesome', 'Settings',
  'Theme', 'Layout', 'Voice', 'Typing', 'Please', 'Tomorrow',
];

const BENGALI_QUICK_FALLBACK = [
  'আমি', 'বাংলা', 'বাংলাদেশ', 'আমার', 'আমরা', 'আপনি', 'ধন্যবাদ',
  'ভালোবাসা', 'সুন্দর', 'গাইবান্ধা', 'তালগোল', 'কিবোর্ড', 'জন্মদিন',
  'প্রয়োজনীয়', 'স্বাগতম', 'কেমন', 'কিভাবে', 'আজ',
];

let sqlPromise: Promise<SqlJsStatic> | null = null;
const dbCache: Partial<Record<SuggestionLang, Database>> = {};
const dbLoadPromises: Partial<Record<SuggestionLang, Promise<Database | null>>> = {};
const listeners = new Set<() => void>();

const MAX_SUGGESTION_CACHE = 64;
const suggestionQueryCache = new Map<string, string[]>();
let userDictStore: UserDictionaryStore | null = null;
let suggestionRankStore: SuggestionRankStore | null = null;

function ensureUserDictLoaded(): UserDictionaryStore {
  if (!userDictStore) {
    userDictStore = loadUserDictionaryFromStorage();
  }
  return userDictStore;
}

function ensureRankStoreLoaded(): SuggestionRankStore {
  if (!suggestionRankStore) {
    suggestionRankStore = loadSuggestionRankStoreFromStorage();
  }
  return suggestionRankStore;
}

export function getSuggestionWordRank(
  lang: SuggestionLang,
  typedQuery: string,
  word: string
): number {
  return getSuggestionRankValue(ensureRankStoreLoaded(), lang, typedQuery, word);
}

export function saveOrIncreaseSuggestionRank(
  lang: SuggestionLang,
  typedQuery: string,
  word: string
): { rank: number; savedToDict: boolean } {
  const cleanWord = (word || '').trim();
  const cleanQuery = (typedQuery || '').trim();
  if (!cleanWord) return { rank: 0, savedToDict: false };

  let savedToDict = false;
  if (lang === 'banglish') {
    if (cleanQuery && /^[a-z]+$/i.test(cleanQuery)) {
      const currentDict = ensureUserDictLoaded();
      const { nextStore, added } = insertBanglishEntryIntoStore(
        currentDict,
        cleanQuery,
        cleanWord
      );
      if (added) {
        userDictStore = nextStore;
        saveUserDictionaryToStorage(nextStore);
        savedToDict = true;
      }
    }
  } else {
    const dictLang = toDictLang(lang);
    const clean = sanitizeDictionaryCandidate(cleanWord, dictLang);
    if (clean) {
      const currentDict = ensureUserDictLoaded();
      const { nextStore, added, word: storedWord } = insertWordIntoStore(
        currentDict,
        clean.lang,
        clean.word
      );
      if (added) {
        userDictStore = nextStore;
        saveUserDictionaryToStorage(nextStore);
        savedToDict = true;
      }
      const nativeConn = getNativeImeConnection();
      if (nativeConn?.addUserWord && storedWord) {
        try {
          if (nativeConn.addUserWord(clean.lang, storedWord)) {
            savedToDict = true;
          }
        } catch {
          // ignore native sync error
        }
      }
    }
  }

  const currentRankStore = ensureRankStoreLoaded();
  const { nextStore: nextRankStore, entry } = boostSuggestionRankInStore(
    currentRankStore,
    lang,
    cleanQuery,
    cleanWord
  );
  if (entry) {
    suggestionRankStore = nextRankStore;
    saveSuggestionRankStoreToStorage(nextRankStore);
  }

  notifyDbReady();
  return { rank: entry?.rank ?? 0, savedToDict };
}

export function getUserDictionaryWords(lang: SuggestionLang): string[] {
  if (lang === 'banglish') {
    return (ensureUserDictLoaded().banglish ?? []).map((e) => e.banglish);
  }
  return ensureUserDictLoaded()[toDictLang(lang)];
}

export function getUserBanglishEntries(): BanglishDictEntry[] {
  return ensureUserDictLoaded().banglish ?? [];
}

export function isBanglishWordInDictionarySync(rawBanglish: string): boolean {
  const key = (rawBanglish || '').trim().toLowerCase();
  if (!key || key.length < 2) return true;
  if (!/^[a-z]+$/i.test(key)) return true;

  // 1. Check user's custom Banglish dictionary first
  const entries = ensureUserDictLoaded().banglish ?? [];
  if (entries.some((e) => e.banglish.toLowerCase() === key)) {
    return true;
  }

  // 2. Check loaded banglish.db strictly by word_lower
  const db = dbCache.banglish;
  if (db) {
    try {
      const stmt = db.prepare('SELECT 1 FROM words WHERE word_lower = ? LIMIT 1');
      stmt.bind([key]);
      const found = stmt.step();
      stmt.free();
      return found;
    } catch {
      return true;
    }
  }

  // While banglish.db is still loading, warm it up and avoid false prompts
  void ensureSuggestionDbLoaded('banglish');
  return true;
}

export function addUserBanglishWord(rawBanglish: string, rawBangla: string): boolean {
  const current = ensureUserDictLoaded();
  const { nextStore, added } = insertBanglishEntryIntoStore(current, rawBanglish, rawBangla);
  if (added) {
    userDictStore = nextStore;
    saveUserDictionaryToStorage(nextStore);
    notifyDbReady();
    return true;
  }
  return false;
}

export function isWordInDictionarySync(lang: SuggestionLang, rawWord: string): boolean {
  if (lang === 'banglish') return isBanglishWordInDictionarySync(rawWord);
  const clean = sanitizeDictionaryCandidate(rawWord, lang);
  if (!clean) return true; // Do not prompt for ineligible tokens
  const targetLang = clean.lang;
  const lookupKey = normalizeDictLookupKey(clean.word, targetLang);
  if (!lookupKey) return true;

  // 1. Check local user dictionary first
  const store = ensureUserDictLoaded();
  if (store[targetLang].some((w) => normalizeDictLookupKey(w, targetLang) === lookupKey)) {
    return true;
  }

  // 2. Check native Android SQLite database when inside IME WebView
  const nativeConn = getNativeImeConnection();
  if (nativeConn?.isWordInDictionary) {
    try {
      return Boolean(nativeConn.isWordInDictionary(targetLang, clean.word));
    } catch {
      // fall through to JS SQLite
    }
  }

  // 3. Check loaded SQL.js database via primary word_lower index
  const db = dbCache[targetLang];
  if (db) {
    try {
      const stmt = db.prepare('SELECT 1 FROM words WHERE word_lower = ? LIMIT 1');
      stmt.bind([lookupKey]);
      const found = stmt.step();
      stmt.free();
      return found;
    } catch {
      return true;
    }
  }

  // While DB is still warming up (~40ms), check quick fallback and avoid false prompts
  void ensureSuggestionDbLoaded(targetLang);
  return true;
}

export function addUserDictionaryWord(lang: SuggestionLang, rawWord: string): boolean {
  const dictLang = toDictLang(lang);
  const clean = sanitizeDictionaryCandidate(rawWord, dictLang);
  if (!clean) return false;
  const targetLang = clean.lang;

  const current = ensureUserDictLoaded();
  const { nextStore, added, word } = insertWordIntoStore(current, targetLang, clean.word);
  let savedToNative = false;

  const nativeConn = getNativeImeConnection();
  if (nativeConn?.addUserWord && word) {
    try {
      savedToNative = Boolean(nativeConn.addUserWord(targetLang, word));
    } catch {
      savedToNative = false;
    }
  }

  if (added) {
    userDictStore = nextStore;
    saveUserDictionaryToStorage(nextStore);
    notifyDbReady();
    return true;
  }
  if (savedToNative) {
    notifyDbReady();
    return true;
  }
  return false;
}

export interface DictionaryBackupPayload {
  type: 'talgol-dictionary-backup';
  version: 1;
  exportedAt: string;
  scope: SuggestionLang | 'all';
  words: {
    bn?: string[];
    en?: string[];
    banglish?: BanglishDictEntry[];
  };
}

export function exportUserDictionaryData(
  scope: SuggestionLang | 'all' = 'all'
): DictionaryBackupPayload {
  const store = ensureUserDictLoaded();
  const words: { bn?: string[]; en?: string[]; banglish?: BanglishDictEntry[] } = {};
  if (scope === 'bn' || scope === 'all') {
    words.bn = [...store.bn];
  }
  if (scope === 'en' || scope === 'all') {
    words.en = [...store.en];
  }
  if (scope === 'banglish' || scope === 'all') {
    words.banglish = [...(store.banglish ?? [])];
  }
  return {
    type: 'talgol-dictionary-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    scope,
    words,
  };
}

function extractDictionaryArraysFromPayload(payload: unknown): {
  hasBn: boolean;
  hasEn: boolean;
  hasBanglish: boolean;
  bnList: unknown[];
  enList: unknown[];
  banglishList: unknown[];
} {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid dictionary backup JSON');
  }

  // Case 1: Bare JSON array (e.g. [{ "banglish": "namta", "bangla": "নামতা,নামটা" }, ...])
  if (Array.isArray(payload)) {
    const looksBanglish = payload.some(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as Partial<BanglishDictEntry>).banglish === 'string' &&
        typeof (item as Partial<BanglishDictEntry>).bangla === 'string'
    );
    if (looksBanglish) {
      return {
        hasBn: false,
        hasEn: false,
        hasBanglish: true,
        bnList: [],
        enList: [],
        banglishList: payload,
      };
    }
    throw new Error('No Bengali, English, or Banglish word arrays found');
  }

  const obj = payload as Record<string, unknown>;

  // Case 2: Single Banglish object ({ "banglish": "namta", "bangla": "নামতা,নামটা" })
  if (typeof obj.banglish === 'string' && typeof obj.bangla === 'string') {
    return {
      hasBn: false,
      hasEn: false,
      hasBanglish: true,
      bnList: [],
      enList: [],
      banglishList: [obj],
    };
  }

  const wordsObj = (obj.words && typeof obj.words === 'object' ? obj.words : obj) as Record<
    string,
    unknown
  >;

  const bnList = Array.isArray(wordsObj.bn) ? wordsObj.bn : [];
  const enList = Array.isArray(wordsObj.en) ? wordsObj.en : [];
  const rawBanglish = Array.isArray(wordsObj.banglish)
    ? wordsObj.banglish
    : Array.isArray(wordsObj.entries)
    ? wordsObj.entries
    : Array.isArray(obj.entries)
    ? obj.entries
    : [];

  const hasBn = Array.isArray(wordsObj.bn);
  const hasEn = Array.isArray(wordsObj.en);
  const hasBanglish =
    Array.isArray(wordsObj.banglish) ||
    Array.isArray(wordsObj.entries) ||
    Array.isArray(obj.entries);

  if (!hasBn && !hasEn && !hasBanglish) {
    throw new Error('No Bengali, English, or Banglish word arrays found');
  }

  return {
    hasBn,
    hasEn,
    hasBanglish,
    bnList,
    enList,
    banglishList: rawBanglish,
  };
}

export function importUserDictionaryData(payload: unknown): {
  addedBn: number;
  addedEn: number;
  addedBanglish: number;
  totalBn: number;
  totalEn: number;
  totalBanglish: number;
} {
  const { hasBn, hasEn, hasBanglish, bnList, enList, banglishList } =
    extractDictionaryArraysFromPayload(payload);

  let store = ensureUserDictLoaded();
  let addedBn = 0;
  let addedEn = 0;
  let addedBanglish = 0;
  const nativeConn = getNativeImeConnection();

  const ingest = (list: unknown[], lang: DictLang) => {
    for (const rawItem of list) {
      if (typeof rawItem !== 'string') continue;
      const res = insertWordIntoStore(store, lang, rawItem);
      if (res.added && res.word) {
        store = res.nextStore;
        if (lang === 'bn') addedBn += 1;
        else addedEn += 1;
        if (nativeConn?.addUserWord) {
          try {
            nativeConn.addUserWord(lang, res.word);
          } catch {
            // ignore native sync error
          }
        }
      }
    }
  };

  if (hasBn) ingest(bnList, 'bn');
  if (hasEn) ingest(enList, 'en');
  if (hasBanglish) {
    for (const rawItem of banglishList) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const rec = rawItem as Partial<BanglishDictEntry>;
      if (typeof rec.banglish !== 'string' || typeof rec.bangla !== 'string') continue;
      const expanded = expandBanglishEntries(rec.banglish, rec.bangla);
      for (const item of expanded) {
        const res = insertBanglishEntryIntoStore(store, item.banglish, item.bangla);
        if (res.added) {
          store = res.nextStore;
          addedBanglish += 1;
        }
      }
    }
  }

  userDictStore = store;
  saveUserDictionaryToStorage(store);
  notifyDbReady();

  return {
    addedBn,
    addedEn,
    addedBanglish,
    totalBn: store.bn.length,
    totalEn: store.en.length,
    totalBanglish: (store.banglish ?? []).length,
  };
}

export function replaceUserDictionaryData(payload: unknown): {
  totalBn: number;
  totalEn: number;
  totalBanglish: number;
} {
  const { hasBn, hasEn, hasBanglish, bnList, enList, banglishList } =
    extractDictionaryArraysFromPayload(payload);

  let nextStore = createEmptyUserDictionary();
  const nativeConn = getNativeImeConnection();

  const ingest = (list: unknown[], lang: DictLang) => {
    for (const rawItem of list) {
      if (typeof rawItem !== 'string') continue;
      const res = insertWordIntoStore(nextStore, lang, rawItem);
      if (res.added && res.word) {
        nextStore = res.nextStore;
        if (nativeConn?.addUserWord) {
          try {
            nativeConn.addUserWord(lang, res.word);
          } catch {
            // ignore native sync error
          }
        }
      }
    }
  };

  if (hasBn) ingest(bnList, 'bn');
  if (hasEn) ingest(enList, 'en');
  if (hasBanglish) {
    for (const rawItem of banglishList) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const rec = rawItem as Partial<BanglishDictEntry>;
      if (typeof rec.banglish !== 'string' || typeof rec.bangla !== 'string') continue;
      const expanded = expandBanglishEntries(rec.banglish, rec.bangla);
      for (const item of expanded) {
        const res = insertBanglishEntryIntoStore(nextStore, item.banglish, item.bangla);
        if (res.added) {
          nextStore = res.nextStore;
        }
      }
    }
  }

  userDictStore = nextStore;
  saveUserDictionaryToStorage(nextStore);
  notifyDbReady();

  return {
    totalBn: nextStore.bn.length,
    totalEn: nextStore.en.length,
    totalBanglish: (nextStore.banglish ?? []).length,
  };
}

export function addBulkWordsToDictionary(
  mode: 'bn' | 'en' | 'banglish',
  rawText: string
): {
  added: number;
  totalBn: number;
  totalEn: number;
  totalBanglish: number;
} {
  const parsed = parseBulkDictionaryInput(rawText, mode);
  let store = ensureUserDictLoaded();
  let added = 0;
  const nativeConn = getNativeImeConnection();

  if (mode === 'banglish') {
    for (const item of parsed.banglishEntries) {
      const res = insertBanglishEntryIntoStore(store, item.banglish, item.bangla);
      if (res.added) {
        store = res.nextStore;
        added += 1;
      }
    }
  } else {
    for (const word of parsed.words) {
      const res = insertWordIntoStore(store, mode, word);
      if (res.added && res.word) {
        store = res.nextStore;
        added += 1;
        if (nativeConn?.addUserWord) {
          try {
            nativeConn.addUserWord(mode, res.word);
          } catch {
            // ignore native sync error
          }
        }
      }
    }
  }

  userDictStore = store;
  saveUserDictionaryToStorage(store);
  notifyDbReady();

  return {
    added,
    totalBn: store.bn.length,
    totalEn: store.en.length,
    totalBanglish: (store.banglish ?? []).length,
  };
}

export function resetUserDictionary(): {
  totalBn: number;
  totalEn: number;
  totalBanglish: number;
} {
  const empty = createEmptyUserDictionary();
  userDictStore = empty;
  saveUserDictionaryToStorage(empty);
  notifyDbReady();
  return { totalBn: 0, totalEn: 0, totalBanglish: 0 };
}

function mergeUserWordsIntoSuggestions(
  lang: SuggestionLang,
  typedWord: string,
  baseResults: string[],
  limit: number
): string[] {
  const rankStore = ensureRankStoreLoaded();
  const finishWithRanks = (items: string[]): string[] =>
    applyRankBoostsToSuggestions(
      rankStore,
      lang,
      typedWord,
      items,
      limit,
      lang === 'en' ? (w) => applyTypedCase(w, typedWord.trim(), lang) : undefined
    );

  const trimmed = typedWord.trim();
  if (!trimmed) return finishWithRanks(baseResults);
  if (lang === 'banglish') {
    const store = ensureUserDictLoaded();
    const matched = filterUserBanglishSuggestions(store.banglish ?? [], trimmed);
    if (matched.length === 0) return finishWithRanks(baseResults);
    const out: string[] = [];
    const seen = new Set<string>();
    for (const w of matched) {
      if (w && !seen.has(w)) {
        seen.add(w);
        out.push(w);
      }
    }
    for (const w of baseResults) {
      if (w && !seen.has(w)) {
        seen.add(w);
        out.push(w);
      }
      if (out.length >= limit) break;
    }
    return finishWithRanks(out);
  }
  const dictLang = toDictLang(lang);
  const store = ensureUserDictLoaded();
  const matched = filterUserDictionarySuggestions(store[dictLang], dictLang, trimmed);
  if (matched.length === 0) return finishWithRanks(baseResults);

  const out: string[] = [];
  const seen = new Set<string>();
  const qKey = normalizeDictLookupKey(trimmed, dictLang);

  // Place exact user-word match first, then base results, then prefix user words
  const push = (w: string) => {
    const cased = applyTypedCase(w, trimmed, lang);
    const key = normalizeDictLookupKey(cased, dictLang);
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push(cased);
    }
  };

  for (const w of matched) {
    if (normalizeDictLookupKey(w, dictLang) === qKey) {
      push(w);
    }
  }
  // Keep top exact DB match or user prefix matches right alongside
  for (const w of matched) {
    push(w);
  }
  for (const w of baseResults) {
    push(w);
    if (out.length >= limit) break;
  }
  return finishWithRanks(out);
}

export function clearSuggestionQueryCache(): void {
  suggestionQueryCache.clear();
}

export function onSuggestionDbReady(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notifyDbReady(): void {
  suggestionQueryCache.clear();
  listeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // ignore
    }
  });
}

async function getSqlRuntime(): Promise<SqlJsStatic> {
  if (!sqlPromise) {
    sqlPromise = initSqlJs({
      locateFile: () => '/wasm/sql-wasm.wasm',
    });
  }
  return sqlPromise;
}

export async function ensureSuggestionDbLoaded(lang: SuggestionLang): Promise<Database | null> {
  if (typeof window === 'undefined') return null;
  if (dbCache[lang]) return dbCache[lang]!;
  if (dbLoadPromises[lang]) return dbLoadPromises[lang]!;

  const dbUrl =
    lang === 'bn'
      ? '/db/bengali.db'
      : lang === 'banglish'
      ? '/db/banglish.db'
      : '/db/English.db';
  dbLoadPromises[lang] = (async () => {
    try {
      const [SQL, res] = await Promise.all([getSqlRuntime(), fetch(dbUrl)]);
      if (!res.ok) return null;
      const buf = await res.arrayBuffer();
      const db = new SQL.Database(new Uint8Array(buf));
      dbCache[lang] = db;
      notifyDbReady();
      return db;
    } catch {
      return null;
    }
  })();

  return dbLoadPromises[lang]!;
}

export function preloadSuggestionDatabases(): void {
  if (typeof window === 'undefined') return;
  if (getNativeImeConnection()?.queryWordSuggestions) {
    void ensureSuggestionDbLoaded('banglish');
    return;
  }
  void ensureSuggestionDbLoaded('en');
  void ensureSuggestionDbLoaded('bn');
  void ensureSuggestionDbLoaded('banglish');
}

export function englishSkeleton(word: string): string {
  const w = word.toLowerCase();
  if (!w) return '';
  const first = w[0];
  const rest = w.slice(1).replace(/[aeiou]/g, '');
  const combined = first + rest;
  let out = '';
  for (let i = 0; i < combined.length; i++) {
    if (i === 0 || combined[i] !== combined[i - 1]) {
      out += combined[i];
    }
  }
  return out;
}

export function normalizeBengaliQuery(word: string): string {
  return word
    .replace(/\u09AF\u09BC/g, '\u09DF') // য + ় -> য়
    .replace(/\u09A1\u09BC/g, '\u09DC') // ড + ় -> ড়
    .replace(/\u09A2\u09BC/g, '\u09DD'); // ঢ + ় -> ঢ়
}

export function foldBengaliCharForMatch(ch: string): string {
  switch (ch) {
    case '\u09CE': // ৎ -> ত
      return '\u09A4';
    case '\u09DC': // ড় -> ড
      return '\u09A1';
    case '\u09DD': // ঢ় -> ঢ
      return '\u09A2';
    case '\u09DF': // য় -> য
      return '\u09AF';
    default:
      return ch;
  }
}

export function stripBengaliHasantForMatch(word: string): string {
  if (!word) return '';
  return normalizeBengaliQuery(word)
    .replace(/[\u0981\u09BC\u09CD]/g, '')
    .replace(/\u09CE/g, '\u09A4')
    .replace(/\u09DC/g, '\u09A1')
    .replace(/\u09DD/g, '\u09A2')
    .replace(/\u09DF/g, '\u09AF');
}

export function bengaliSkeleton(word: string): string {
  if (!word) return '';
  const stripped = normalizeBengaliQuery(word)
    .replace(/[\u0981\u0983\u09BE-\u09CD\u09D7\u09BC]/g, '')
    .replace(/\u09CE/g, '\u09A4')
    .replace(/\u09DC/g, '\u09A1')
    .replace(/\u09DD/g, '\u09A2')
    .replace(/\u09DF/g, '\u09AF');
  let out = '';
  for (let i = 0; i < stripped.length; i++) {
    const ch = stripped[i];
    if (i === 0 || ch !== stripped[i - 1]) {
      out += ch;
    }
  }
  return out || word;
}

function isEnglishVowel(ch: string): boolean {
  return ch === 'a' || ch === 'e' || ch === 'i' || ch === 'o' || ch === 'u';
}

function isBengaliKarOrHasanta(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 0x09be && code <= 0x09cc) ||
    code === 0x09cd ||
    code === 0x09d7 ||
    code === 0x0981 ||
    code === 0x0983 ||
    code === 0x09bc
  );
}

export function scoreGuessMissing(
  qChars: string[],
  wChars: string[],
  qSkel: string,
  row: DbWordRow,
  lang: SuggestionLang
): number {
  if (qChars.length === 0 || wChars.length < qChars.length) return -1;
  const isBn = lang === 'bn';
  const q0 = isBn ? foldBengaliCharForMatch(qChars[0]) : qChars[0];
  const w0 = isBn ? foldBengaliCharForMatch(wChars[0]) : wChars[0];
  if (q0 !== w0) return -1;

  // Greedy forward subsequence match with anchor tracking
  let qi = 0;
  let wi = 0;
  let adjacentMatches = 0;
  let prevMatchedWi = -2;
  let skippedCost = 0;

  while (qi < qChars.length && wi < wChars.length) {
    const qc = isBn ? foldBengaliCharForMatch(qChars[qi]) : qChars[qi];
    const wc = isBn ? foldBengaliCharForMatch(wChars[wi]) : wChars[wi];
    if (qc === wc) {
      if (wi === prevMatchedWi + 1) {
        adjacentMatches += 1;
      }
      prevMatchedWi = wi;
      qi += 1;
      wi += 1;
    } else {
      const skipped = wChars[wi];
      if (lang === 'en') {
        if (isEnglishVowel(skipped)) {
          skippedCost += 2;
        } else if (wi > 0 && wChars[wi - 1] === skipped) {
          skippedCost += 4;
        } else {
          skippedCost += 18;
        }
      } else if (lang === 'banglish') {
        if (isEnglishVowel(skipped)) {
          skippedCost += 2;
        } else if (skipped === 'h' || (wi > 0 && wChars[wi - 1] === skipped)) {
          skippedCost += 4;
        } else {
          skippedCost += 16;
        }
      } else {
        if (isBengaliKarOrHasanta(skipped)) {
          skippedCost += 2;
        } else if (
          wi > 0 &&
          foldBengaliCharForMatch(wChars[wi - 1]) === foldBengaliCharForMatch(skipped)
        ) {
          skippedCost += 4;
        } else {
          skippedCost += 18;
        }
      }
      wi += 1;
    }
  }

  if (qi < qChars.length) {
    return -1;
  }

  // Account lightly for unconsumed tail characters
  const tailLen = wChars.length - prevMatchedWi - 1;
  const qLast = isBn ? foldBengaliCharForMatch(qChars[qChars.length - 1]) : qChars[qChars.length - 1];
  const wLast = isBn ? foldBengaliCharForMatch(wChars[wChars.length - 1]) : wChars[wChars.length - 1];
  const lastMatches = qLast === wLast;

  let score = 1000 + row.freq * 0.55;
  score += adjacentMatches * 35;
  if (lastMatches) score += 140;
  if (qSkel && row.skeleton === qSkel) score += 420;
  else if (qSkel.length >= 2 && row.skeleton.startsWith(qSkel)) score += 220;
  score -= skippedCost;
  score -= tailLen * (lastMatches ? 0 : 4);
  score -= Math.max(0, wChars.length - qChars.length) * 2.5;

  return score;
}

function applyTypedCase(word: string, typedRaw: string, lang: SuggestionLang): string {
  if (lang !== 'en' || !word || !typedRaw) return word;
  if (
    typedRaw.length >= 2 &&
    typedRaw === typedRaw.toUpperCase() &&
    /[A-Z]/.test(typedRaw)
  ) {
    return word.toUpperCase();
  }
  if (/^[A-Z]/.test(typedRaw)) {
    return word[0].toUpperCase() + word.slice(1);
  }
  return word;
}

export function queryDatabaseDirect(
  db: Database,
  lang: SuggestionLang,
  typedRaw: string,
  guessMissingLetters: boolean,
  limit: number,
  vowelOptional = true
): string[] {
  const trimmed = typedRaw.trim();
  if (!trimmed) {
    const stmt = db.prepare('SELECT word FROM words ORDER BY freq DESC LIMIT ?');
    stmt.bind([limit]);
    const out: string[] = [];
    while (stmt.step()) {
      const row = stmt.get();
      if (row[0]) out.push(String(row[0]));
    }
    stmt.free();
    return out;
  }

  const effectiveGuessMissing = Boolean(guessMissingLetters);
  const effectiveVowelOptional = lang === 'en' && Boolean(vowelOptional);
  const allowFuzzyEn = lang === 'en' && (effectiveGuessMissing || effectiveVowelOptional);
  const q =
    lang === 'en' || lang === 'banglish'
      ? trimmed.toLowerCase()
      : normalizeBengaliQuery(trimmed);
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

  const candidates = new Map<string, DbWordRow>();

  const addRowsFromStmt = (sql: string, params: Array<string | number>) => {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    while (stmt.step()) {
      const row = stmt.get();
      const word = String(row[0] ?? '');
      const wordLower = String(row[1] ?? '');
      const skeleton = String(row[2] ?? '');
      const freq = Number(row[3] ?? 100);
      const candidateKey = lang === 'banglish' ? `${wordLower}::${word}` : wordLower;
      if (word && !candidates.has(candidateKey)) {
        candidates.set(candidateKey, { word, wordLower, skeleton, freq });
      }
    }
    stmt.free();
  };

  // 1. Exact & Prefix matches (B-tree indexed for instant lookups on 50k+ word DBs)
  if (qChars.length === 1) {
    addRowsFromStmt(
      'SELECT word, word_lower, skeleton, freq FROM words WHERE first_char = ? ORDER BY freq DESC LIMIT 45',
      [qFirst]
    );
  } else {
    addRowsFromStmt(
      'SELECT word, word_lower, skeleton, freq FROM words WHERE word_lower >= ? AND word_lower < ? ORDER BY freq DESC, length(word_lower) ASC LIMIT 60',
      [q, `${q}\uffff`]
    );
  }

  // 1b. Phonetic alternate key matching for Banglish (e.g., bhalo <-> valo, shomoy <-> somoy)
  if (lang === 'banglish' && qSkel.length >= 2) {
    addRowsFromStmt(
      'SELECT word, word_lower, skeleton, freq FROM words WHERE skeleton >= ? AND skeleton < ? ORDER BY freq DESC, length(word_lower) ASC LIMIT 80',
      [qSkel, `${qSkel}\uffff`]
    );
  }

  // 2. Guess Missing Letters & Vowel Optional (English, Bengali, & Banglish)
  if ((effectiveGuessMissing || effectiveVowelOptional) && qChars.length >= 2) {
    if (lang !== 'banglish' && qSkel.length >= 2) {
      addRowsFromStmt(
        'SELECT word, word_lower, skeleton, freq FROM words WHERE skeleton >= ? AND skeleton < ? ORDER BY freq DESC, length(word_lower) ASC LIMIT 100',
        [qSkel, `${qSkel}\uffff`]
      );
    }
    if (lang === 'en' && qChars.length >= 2) {
      const qLast = qChars[qChars.length - 1];
      try {
        addRowsFromStmt(
          'SELECT word, word_lower, skeleton, freq FROM words WHERE first_char = ? AND last_char = ? AND length(word_lower) >= ? ORDER BY freq DESC LIMIT 600',
          [qFirst, qLast, qChars.length]
        );
      } catch {
        // Older DB without last_char column falls back to first_char scan below
      }
    }
    const firstCharLimit = lang === 'en' ? 600 : 650;
    addRowsFromStmt(
      'SELECT word, word_lower, skeleton, freq FROM words WHERE first_char = ? AND length(word_lower) >= ? ORDER BY freq DESC LIMIT ?',
      [qFirst, qChars.length, firstCharLimit]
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
    if (lang === 'bn' && effectiveGuessMissing && qNoHasant.length >= 2) {
      const wNoHasant = stripBengaliHasantForMatch(row.wordLower);
      if (wNoHasant === qNoHasant) {
        scored.push({ word: row.word, score: 3850 + row.freq });
        continue;
      }
      if (row.wordLower.startsWith(q)) {
        const score = 2600 + row.freq - Math.max(0, wChars.length - qChars.length) * 8;
        scored.push({ word: row.word, score });
        continue;
      }
      if (wNoHasant.startsWith(qNoHasant)) {
        const score = 2400 + row.freq - Math.max(0, wChars.length - qChars.length) * 8;
        scored.push({ word: row.word, score });
        continue;
      }
    } else if (row.wordLower.startsWith(q)) {
      const score = 2600 + row.freq - Math.max(0, wChars.length - qChars.length) * 8;
      scored.push({ word: row.word, score });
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
    if ((effectiveGuessMissing || allowFuzzyEn) && qChars.length >= 2) {
      if (effectiveVowelOptional && qSkel.length >= 2 && row.skeleton === qSkel) {
        scored.push({ word: row.word, score: 2550 + row.freq * 0.65 });
        continue;
      }
      if (effectiveGuessMissing || effectiveVowelOptional) {
        let guessScore = scoreGuessMissing(qChars, wChars, qSkel, row, lang);
        if (guessScore > 0 && effectiveVowelOptional && !effectiveGuessMissing) {
          // Vowel-optional only mode: only allow candidates whose skeleton matches or is a tight vowel-stripped match
          const isVowelStripped =
            row.skeleton === qSkel ||
            (qSkel.length >= 3 && row.skeleton.startsWith(qSkel));
          if (!isVowelStripped) {
            // Check if only vowels were skipped in the word
            let qi = 0;
            let wi = 0;
            let skippedConsonant = false;
            while (qi < qChars.length && wi < wChars.length) {
              if (qChars[qi] === wChars[wi]) {
                qi++;
                wi++;
              } else {
                const ch = wChars[wi];
                if (!isEnglishVowel(ch) && !(wi > 0 && wChars[wi - 1] === ch)) {
                  skippedConsonant = true;
                  break;
                }
                wi++;
              }
            }
            if (skippedConsonant || qi < qChars.length) {
              guessScore = -1;
            }
          }
        }
        if (guessScore <= 0 && lang === 'banglish' && qPhonChars.length >= 2) {
          const wPhonChars = Array.from(normalizeBanglishKey(row.wordLower));
          guessScore = scoreGuessMissing(qPhonChars, wPhonChars, qSkel, row, lang);
        }
        if (guessScore > 0) {
          scored.push({ word: row.word, score: guessScore });
        } else if (
          qSkel.length >= (lang === 'en' ? 3 : 2) &&
          row.skeleton === qSkel
        ) {
          scored.push({ word: row.word, score: 1350 + row.freq * freqScale });
        }
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const result: string[] = [];
  const seenOut = new Set<string>();
  const pushOut = (rawWord: string) => {
    const cased = applyTypedCase(rawWord, trimmed, lang);
    const dedupKey = lang === 'en' ? cased.toLowerCase() : cased;
    if (cased && !seenOut.has(dedupKey)) {
      seenOut.add(dedupKey);
      result.push(cased);
    }
  };
  for (const item of scored) {
    pushOut(item.word);
    if (result.length >= limit) break;
  }

  // Always include curated exact match or algorithmic transliteration fallback for Banglish
  if (lang === 'banglish') {
    const quick = getBanglishQuickSuggestions(trimmed, 4);
    for (const qWord of quick) {
      if (result.length >= limit && result.length >= 2) break;
      pushOut(qWord);
    }
    const live = transliterateBanglishToBengali(trimmed);
    if (live && result.length < limit) {
      pushOut(live);
    }
  }

  if (result.length < 4 && candidates.size > 0 && qChars.length <= 2) {
    for (const row of candidates.values()) {
      if (row.wordLower.startsWith(q)) {
        pushOut(row.word);
        if (result.length >= limit) break;
      }
    }
  }

  return result;
}

export function queryWordSuggestionsSync(
  lang: SuggestionLang,
  typedWord: string,
  guessMissingLetters = true,
  limit = 10,
  vowelOptional = true
): string[] {
  const effectiveGuessMissing = Boolean(guessMissingLetters);
  const effectiveVowelOptional = lang === 'en' ? Boolean(vowelOptional) : false;
  const nativeConn = getNativeImeConnection();
  const hasNative = Boolean(nativeConn?.queryWordSuggestions || nativeConn?.queryWordSuggestionsEx);
  const db = dbCache[lang];
  const cacheKey = `${lang}|${typedWord}|${effectiveGuessMissing ? 1 : 0}|${effectiveVowelOptional ? 1 : 0}|${limit}|${hasNative ? 'n' : db ? 'd' : 'f'}`;
  const cached = suggestionQueryCache.get(cacheKey);
  if (cached) {
    // Refresh insertion order for LRU behavior
    suggestionQueryCache.delete(cacheKey);
    suggestionQueryCache.set(cacheKey, cached);
    return cached;
  }

  const writeCache = (res: string[]): string[] => {
    if (suggestionQueryCache.size >= MAX_SUGGESTION_CACHE) {
      const oldestKey = suggestionQueryCache.keys().next().value;
      if (oldestKey !== undefined) {
        suggestionQueryCache.delete(oldestKey);
      }
    }
    suggestionQueryCache.set(cacheKey, res);
    return res;
  };

  // 1. Prefer native Android SQLite database query inside IME WebView (except Banglish which uses banglish.db)
  if (lang !== 'banglish' && (nativeConn?.queryWordSuggestionsEx || nativeConn?.queryWordSuggestions)) {
    try {
      const raw = nativeConn.queryWordSuggestionsEx
        ? nativeConn.queryWordSuggestionsEx(
            lang,
            typedWord,
            effectiveGuessMissing,
            effectiveVowelOptional,
            limit
          )
        : nativeConn.queryWordSuggestions!(lang, typedWord, effectiveGuessMissing, limit);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const base = parsed.filter((x): x is string => typeof x === 'string');
          return writeCache(mergeUserWordsIntoSuggestions(lang, typedWord, base, limit));
        }
      }
    } catch {
      // fallback to JS SQLite
    }
  }

  // 2. Query SQL.js loaded English.db / bengali.db
  if (db) {
    try {
      const base = queryDatabaseDirect(
        db,
        lang,
        typedWord,
        effectiveGuessMissing,
        limit,
        effectiveVowelOptional
      );
      return writeCache(mergeUserWordsIntoSuggestions(lang, typedWord, base, limit));
    } catch {
      // fallback below
    }
  } else {
    void ensureSuggestionDbLoaded(lang);
  }

  // 3. Instant warm startup fallback while .db initializes (~40ms)
  if (lang === 'banglish') {
    return writeCache(
      mergeUserWordsIntoSuggestions(lang, typedWord, getBanglishQuickSuggestions(typedWord, limit), limit)
    );
  }
  const quickPool = lang === 'bn' ? BENGALI_QUICK_FALLBACK : ENGLISH_QUICK_FALLBACK;
  const trimmed = typedWord.trim();
  if (!trimmed) return writeCache(quickPool.slice(0, limit));
  const q = lang === 'en' ? trimmed.toLowerCase() : normalizeBengaliQuery(trimmed);
  const qChars = Array.from(q);
  const qNoHasant = lang === 'bn' ? stripBengaliHasantForMatch(q) : '';
  const qSkel = lang === 'en' ? englishSkeleton(q) : bengaliSkeleton(q);

  const scored = quickPool
    .map((word) => {
      const wordLower = lang === 'en' ? word.toLowerCase() : normalizeBengaliQuery(word);
      if (wordLower === q) return { word, score: 5000 };
      if (lang === 'bn' && effectiveGuessMissing && qNoHasant.length >= 2) {
        const wNoHasant = stripBengaliHasantForMatch(wordLower);
        if (wNoHasant === qNoHasant) return { word, score: 3850 };
        if (wordLower.startsWith(q)) return { word, score: 2600 };
        if (wNoHasant.startsWith(qNoHasant)) return { word, score: 2400 };
      } else if (wordLower.startsWith(q)) {
        return { word, score: 2600 };
      }
      if (effectiveGuessMissing && qChars.length >= 2) {
        const wSkel = lang === 'en' ? englishSkeleton(word) : bengaliSkeleton(word);
        const s = scoreGuessMissing(
          qChars,
          Array.from(wordLower),
          qSkel,
          {
            word,
            wordLower,
            skeleton: wSkel,
            freq: 900,
          },
          lang
        );
        if (s > 0) return { word, score: s };
        if (qSkel.length >= (lang === 'en' ? 3 : 2) && wSkel === qSkel) {
          return { word, score: 1350 + 900 * 0.55 };
        }
      }
      return { word, score: -1 };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => applyTypedCase(x.word, trimmed, lang));

  return writeCache(mergeUserWordsIntoSuggestions(lang, typedWord, scored.slice(0, limit), limit));
}
