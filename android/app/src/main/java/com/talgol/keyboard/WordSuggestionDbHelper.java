package com.talgol.keyboard;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public final class WordSuggestionDbHelper {

    private final Context context;
    private SQLiteDatabase englishDb;
    private SQLiteDatabase bengaliDb;
    private SQLiteDatabase userWordsDb;

    public WordSuggestionDbHelper(Context context) {
        this.context = context.getApplicationContext();
    }

    private synchronized SQLiteDatabase getUserWordsDb() {
        if (userWordsDb != null && userWordsDb.isOpen()) return userWordsDb;
        try {
            File outFile = context.getDatabasePath("talgol_user_words.db");
            File parent = outFile.getParentFile();
            if (parent != null && !parent.exists()) {
                parent.mkdirs();
            }
            SQLiteDatabase db = SQLiteDatabase.openOrCreateDatabase(outFile, null);
            db.execSQL(
                    "CREATE TABLE IF NOT EXISTS user_words (" +
                    "lang TEXT NOT NULL, " +
                    "word TEXT NOT NULL, " +
                    "word_lower TEXT NOT NULL, " +
                    "added_at INTEGER NOT NULL DEFAULT 0, " +
                    "PRIMARY KEY (lang, word_lower))"
            );
            userWordsDb = db;
            return db;
        } catch (Exception ignored) {
            return null;
        }
    }

    public synchronized boolean isWordInDictionary(String lang, String rawWord) {
        if (rawWord == null) return true;
        String trimmed = rawWord.trim();
        if (trimmed.isEmpty()) return true;
        boolean isEnglish = !"bn".equalsIgnoreCase(lang);
        String normLang = isEnglish ? "en" : "bn";
        String lookup = isEnglish ? trimmed.toLowerCase(Locale.ROOT) : normalizeBengali(trimmed);

        SQLiteDatabase udb = getUserWordsDb();
        if (udb != null) {
            try (Cursor c = udb.rawQuery(
                    "SELECT 1 FROM user_words WHERE lang = ? AND word_lower = ? LIMIT 1",
                    new String[]{normLang, lookup}
            )) {
                if (c.moveToFirst()) return true;
            } catch (Exception ignored) {
            }
        }

        SQLiteDatabase db = getDb(normLang);
        if (db == null) return true;
        try (Cursor c = db.rawQuery(
                "SELECT 1 FROM words WHERE word_lower = ? LIMIT 1",
                new String[]{lookup}
        )) {
            return c.moveToFirst();
        } catch (Exception ignored) {
            return true;
        }
    }

    public synchronized boolean addUserWord(String lang, String rawWord) {
        if (rawWord == null) return false;
        String trimmed = rawWord.trim();
        if (trimmed.isEmpty()) return false;
        boolean isEnglish = !"bn".equalsIgnoreCase(lang);
        String normLang = isEnglish ? "en" : "bn";
        String word = isEnglish ? trimmed : normalizeBengali(trimmed);
        String lookup = isEnglish ? trimmed.toLowerCase(Locale.ROOT) : word;

        SQLiteDatabase udb = getUserWordsDb();
        if (udb == null) return false;
        try {
            ContentValues values = new ContentValues();
            values.put("lang", normLang);
            values.put("word", word);
            values.put("word_lower", lookup);
            values.put("added_at", System.currentTimeMillis());
            long rowId = udb.insertWithOnConflict("user_words", null, values, SQLiteDatabase.CONFLICT_IGNORE);
            return rowId != -1L;
        } catch (Exception ignored) {
            return false;
        }
    }

    private synchronized SQLiteDatabase getDb(String lang) {
        boolean isBn = "bn".equalsIgnoreCase(lang);
        if (isBn && bengaliDb != null && bengaliDb.isOpen()) return bengaliDb;
        if (!isBn && englishDb != null && englishDb.isOpen()) return englishDb;

        String dbName = isBn ? "bengali.db" : "English.db";
        String assetPath = "public/db/" + dbName;
        File outFile = context.getDatabasePath("talgol_" + dbName);

        try {
            File parent = outFile.getParentFile();
            if (parent != null && !parent.exists()) {
                parent.mkdirs();
            }

            // Always refresh copied asset DB when missing or older than APK
            long apkModified = 0L;
            try {
                apkModified = new File(context.getPackageCodePath()).lastModified();
            } catch (Exception ignored) {
            }

            if (!outFile.exists() || outFile.length() == 0 || (apkModified > 0 && outFile.lastModified() < apkModified)) {
                try (InputStream is = context.getAssets().open(assetPath);
                     FileOutputStream fos = new FileOutputStream(outFile, false)) {
                    byte[] buf = new byte[8192];
                    int n;
                    while ((n = is.read(buf)) != -1) {
                        fos.write(buf, 0, n);
                    }
                    fos.flush();
                }
            }

            SQLiteDatabase db = SQLiteDatabase.openDatabase(
                    outFile.getAbsolutePath(),
                    null,
                    SQLiteDatabase.OPEN_READONLY
            );
            if (isBn) {
                bengaliDb = db;
            } else {
                englishDb = db;
            }
            return db;
        } catch (Exception ignored) {
            return null;
        }
    }

    public synchronized void close() {
        try {
            if (englishDb != null && englishDb.isOpen()) englishDb.close();
        } catch (Exception ignored) {
        }
        try {
            if (bengaliDb != null && bengaliDb.isOpen()) bengaliDb.close();
        } catch (Exception ignored) {
        }
        try {
            if (userWordsDb != null && userWordsDb.isOpen()) userWordsDb.close();
        } catch (Exception ignored) {
        }
        englishDb = null;
        bengaliDb = null;
        userWordsDb = null;
    }

    private static String englishSkeleton(String word) {
        String w = word.toLowerCase(Locale.ROOT);
        if (w.isEmpty()) return "";
        StringBuilder sb = new StringBuilder();
        char prev = 0;
        for (int i = 0; i < w.length(); i++) {
            char c = w.charAt(i);
            if (i > 0 && (c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u')) {
                continue;
            }
            if (sb.length() == 0 || c != prev) {
                sb.append(c);
                prev = c;
            }
        }
        return sb.toString();
    }

    private static String normalizeBengali(String word) {
        if (word == null || word.isEmpty()) return "";
        return word
                .replace("\u09AF\u09BC", "\u09DF")
                .replace("\u09A1\u09BC", "\u09DC")
                .replace("\u09A2\u09BC", "\u09DD");
    }

    private static char foldBengaliCharForMatch(char c) {
        switch (c) {
            case '\u09CE': // ৎ -> ত
                return '\u09A4';
            case '\u09DC': // ড় -> ড
                return '\u09A1';
            case '\u09DD': // ঢ় -> ঢ
                return '\u09A2';
            case '\u09DF': // য় -> য
                return '\u09AF';
            default:
                return c;
        }
    }

    private static String stripBengaliHasantForMatch(String word) {
        String norm = normalizeBengali(word);
        if (norm.isEmpty()) return "";
        StringBuilder sb = new StringBuilder(norm.length());
        for (int i = 0; i < norm.length(); i++) {
            char c = norm.charAt(i);
            if (c == '\u09CD' || c == '\u0981' || c == '\u09BC') continue;
            sb.append(foldBengaliCharForMatch(c));
        }
        return sb.toString();
    }

    private static String bengaliSkeleton(String word) {
        String norm = normalizeBengali(word);
        if (norm.isEmpty()) return "";
        StringBuilder sb = new StringBuilder(norm.length());
        char prev = 0;
        for (int i = 0; i < norm.length(); i++) {
            char c = norm.charAt(i);
            if ((c >= '\u09BE' && c <= '\u09CC') || c == '\u09CD' || c == '\u09D7'
                    || c == '\u0981' || c == '\u0983' || c == '\u09BC') {
                continue;
            }
            char folded = foldBengaliCharForMatch(c);
            if (sb.length() == 0 || folded != prev) {
                sb.append(folded);
                prev = folded;
            }
        }
        return sb.length() > 0 ? sb.toString() : word;
    }

    private static boolean isEnglishVowel(char c) {
        return c == 'a' || c == 'e' || c == 'i' || c == 'o' || c == 'u';
    }

    private static boolean isBengaliKarOrHasanta(char c) {
        return (c >= 0x09BE && c <= 0x09CC) || c == 0x09CD || c == 0x09D7
                || c == 0x0981 || c == 0x0983 || c == 0x09BC;
    }

    private static int[] toCodePoints(String s) {
        int count = s.codePointCount(0, s.length());
        int[] out = new int[count];
        int offset = 0;
        for (int i = 0; i < count; i++) {
            int cp = s.codePointAt(offset);
            out[i] = cp;
            offset += Character.charCount(cp);
        }
        return out;
    }

    private static double scoreGuessMissing(
            int[] qChars,
            int[] wChars,
            String qSkel,
            String wSkel,
            int freq,
            boolean isEnglish
    ) {
        if (qChars.length == 0 || wChars.length < qChars.length) return -1;
        int q0 = isEnglish ? qChars[0] : foldBengaliCharForMatch((char) qChars[0]);
        int w0 = isEnglish ? wChars[0] : foldBengaliCharForMatch((char) wChars[0]);
        if (q0 != w0) return -1;

        int qi = 0;
        int wi = 0;
        int adjacentMatches = 0;
        int prevMatchedWi = -2;
        double skippedCost = 0;

        while (qi < qChars.length && wi < wChars.length) {
            int qc = isEnglish ? qChars[qi] : foldBengaliCharForMatch((char) qChars[qi]);
            int wc = isEnglish ? wChars[wi] : foldBengaliCharForMatch((char) wChars[wi]);
            if (qc == wc) {
                if (wi == prevMatchedWi + 1) {
                    adjacentMatches++;
                }
                prevMatchedWi = wi;
                qi++;
                wi++;
            } else {
                char skipped = (char) wChars[wi];
                if (isEnglish) {
                    if (isEnglishVowel(skipped)) {
                        skippedCost += 2;
                    } else if (wi > 0 && wChars[wi - 1] == wChars[wi]) {
                        skippedCost += 4;
                    } else {
                        skippedCost += 18;
                    }
                } else {
                    if (isBengaliKarOrHasanta(skipped)) {
                        skippedCost += 2;
                    } else if (wi > 0 && foldBengaliCharForMatch((char) wChars[wi - 1]) == foldBengaliCharForMatch(skipped)) {
                        skippedCost += 4;
                    } else {
                        skippedCost += 18;
                    }
                }
                wi++;
            }
        }

        if (qi < qChars.length) return -1;

        int tailLen = wChars.length - prevMatchedWi - 1;
        int qLast = isEnglish ? qChars[qChars.length - 1] : foldBengaliCharForMatch((char) qChars[qChars.length - 1]);
        int wLast = isEnglish ? wChars[wChars.length - 1] : foldBengaliCharForMatch((char) wChars[wChars.length - 1]);
        boolean lastMatches = qLast == wLast;

        double score = 1000.0 + freq * 0.55;
        score += adjacentMatches * 35.0;
        if (lastMatches) score += 140.0;
        if (!qSkel.isEmpty() && wSkel.equals(qSkel)) score += 420.0;
        else if (qSkel.length() >= 2 && wSkel.startsWith(qSkel)) score += 220.0;
        score -= skippedCost;
        score -= tailLen * (lastMatches ? 0.0 : 4.0);
        score -= Math.max(0, wChars.length - qChars.length) * 2.5;
        return score;
    }

    private static String applyTypedCase(String word, String typedRaw, boolean isEnglish) {
        if (!isEnglish || word.isEmpty() || typedRaw.isEmpty()) return word;
        boolean hasLetter = false;
        boolean allUpper = true;
        for (int i = 0; i < typedRaw.length(); i++) {
            char c = typedRaw.charAt(i);
            if (Character.isLetter(c)) {
                hasLetter = true;
                if (!Character.isUpperCase(c)) {
                    allUpper = false;
                    break;
                }
            }
        }
        if (typedRaw.length() >= 2 && hasLetter && allUpper) {
            return word.toUpperCase(Locale.ROOT);
        }
        if (Character.isUpperCase(typedRaw.charAt(0))) {
            return Character.toUpperCase(word.charAt(0)) + word.substring(1);
        }
        return word;
    }

    private static final class Row {
        final String word;
        final String wordLower;
        final String skeleton;
        final int freq;

        Row(String word, String wordLower, String skeleton, int freq) {
            this.word = word;
            this.wordLower = wordLower;
            this.skeleton = skeleton;
            this.freq = freq;
        }
    }

    private static final class ScoredWord implements Comparable<ScoredWord> {
        final String word;
        final double score;

        ScoredWord(String word, double score) {
            this.word = word;
            this.score = score;
        }

        @Override
        public int compareTo(ScoredWord other) {
            return Double.compare(other.score, this.score);
        }
    }

    private static void queryIntoMap(
            SQLiteDatabase db,
            String sql,
            String[] args,
            Map<String, Row> candidates
    ) {
        try (Cursor c = db.rawQuery(sql, args)) {
            while (c.moveToNext()) {
                String word = c.getString(0);
                String wordLower = c.getString(1);
                String skeleton = c.getString(2);
                int freq = c.getInt(3);
                if (word != null && wordLower != null && !candidates.containsKey(wordLower)) {
                    candidates.put(wordLower, new Row(word, wordLower, skeleton != null ? skeleton : "", freq));
                }
            }
        } catch (Exception ignored) {
        }
    }

    public List<String> querySuggestions(String lang, String typedWord, boolean guessMissingLetters, int limit) {
        return querySuggestions(lang, typedWord, guessMissingLetters, limit, guessMissingLetters);
    }

    public List<String> querySuggestions(
            String lang,
            String typedWord,
            boolean guessMissingLetters,
            int limit,
            boolean vowelOptional
    ) {
        SQLiteDatabase db = getDb(lang);
        if (db == null) return Collections.emptyList();

        boolean isEnglish = !"bn".equalsIgnoreCase(lang);
        String trimmed = typedWord == null ? "" : typedWord.trim();
        int safeLimit = Math.max(1, Math.min(20, limit));

        if (trimmed.isEmpty()) {
            List<String> top = new ArrayList<>();
            try (Cursor c = db.rawQuery(
                    "SELECT word FROM words ORDER BY freq DESC LIMIT ?",
                    new String[]{String.valueOf(safeLimit)}
            )) {
                while (c.moveToNext()) {
                    String w = c.getString(0);
                    if (w != null) top.add(w);
                }
            } catch (Exception ignored) {
            }
            return top;
        }

        boolean effectiveGuessMissing = guessMissingLetters;
        boolean effectiveVowelOptional = isEnglish && vowelOptional;
        String q = isEnglish ? trimmed.toLowerCase(Locale.ROOT) : normalizeBengali(trimmed);
        int[] qChars = toCodePoints(q);
        if (qChars.length == 0) return Collections.emptyList();
        String qFirst = new String(Character.toChars(qChars[0]));
        String qLast = new String(Character.toChars(qChars[qChars.length - 1]));
        String qNoHasant = isEnglish ? "" : stripBengaliHasantForMatch(q);
        String qSkel = isEnglish ? englishSkeleton(q) : bengaliSkeleton(q);

        Map<String, Row> candidates = new HashMap<>();

        // Merge user-added dictionary words with high priority
        SQLiteDatabase udb = getUserWordsDb();
        if (udb != null) {
            String normLang = isEnglish ? "en" : "bn";
            try (Cursor c = udb.rawQuery(
                    "SELECT word, word_lower FROM user_words WHERE lang = ? AND word_lower >= ? AND word_lower < ? ORDER BY added_at DESC LIMIT 20",
                    new String[]{normLang, q, q + "\uffff"}
            )) {
                while (c.moveToNext()) {
                    String uw = c.getString(0);
                    String uwl = c.getString(1);
                    if (uw != null && uwl != null && !candidates.containsKey(uwl)) {
                        String uSkel = isEnglish ? englishSkeleton(uwl) : bengaliSkeleton(uwl);
                        candidates.put(uwl, new Row(uw, uwl, uSkel, 1500));
                    }
                }
            } catch (Exception ignored) {
            }
        }

        if (qChars.length == 1) {
            queryIntoMap(
                    db,
                    "SELECT word, word_lower, skeleton, freq FROM words WHERE first_char = ? ORDER BY freq DESC LIMIT 45",
                    new String[]{qFirst},
                    candidates
            );
        } else {
            queryIntoMap(
                    db,
                    "SELECT word, word_lower, skeleton, freq FROM words WHERE word_lower >= ? AND word_lower < ? ORDER BY freq DESC, length(word_lower) ASC LIMIT 60",
                    new String[]{q, q + "\uffff"},
                    candidates
            );
        }

        if ((effectiveGuessMissing || effectiveVowelOptional) && qChars.length >= 2) {
            if (qSkel.length() >= 2) {
                queryIntoMap(
                        db,
                        "SELECT word, word_lower, skeleton, freq FROM words WHERE skeleton >= ? AND skeleton < ? ORDER BY freq DESC, length(word_lower) ASC LIMIT 100",
                        new String[]{qSkel, qSkel + "\uffff"},
                        candidates
                );
            }
            if (isEnglish) {
                queryIntoMap(
                        db,
                        "SELECT word, word_lower, skeleton, freq FROM words WHERE first_char = ? AND last_char = ? AND length(word_lower) >= ? ORDER BY freq DESC LIMIT 600",
                        new String[]{qFirst, qLast, String.valueOf(qChars.length)},
                        candidates
                );
            }
            int firstCharLimit = isEnglish ? 600 : 650;
            queryIntoMap(
                    db,
                    "SELECT word, word_lower, skeleton, freq FROM words WHERE first_char = ? AND length(word_lower) >= ? ORDER BY freq DESC LIMIT ?",
                    new String[]{qFirst, String.valueOf(qChars.length), String.valueOf(firstCharLimit)},
                    candidates
            );
        }

        List<ScoredWord> scored = new ArrayList<>();
        for (Row row : candidates.values()) {
            int[] wChars = toCodePoints(row.wordLower);
            if (row.wordLower.equals(q)) {
                scored.add(new ScoredWord(row.word, 5000.0 + row.freq));
            } else if (!isEnglish && effectiveGuessMissing && qNoHasant.length() >= 2) {
                String wNoHasant = stripBengaliHasantForMatch(row.wordLower);
                if (wNoHasant.equals(qNoHasant)) {
                    scored.add(new ScoredWord(row.word, 3850.0 + row.freq));
                } else if (row.wordLower.startsWith(q)) {
                    double s = 2600.0 + row.freq - Math.max(0, wChars.length - qChars.length) * 8.0;
                    scored.add(new ScoredWord(row.word, s));
                } else if (wNoHasant.startsWith(qNoHasant)) {
                    double s = 2400.0 + row.freq - Math.max(0, wChars.length - qChars.length) * 8.0;
                    scored.add(new ScoredWord(row.word, s));
                } else {
                    double s = scoreGuessMissing(qChars, wChars, qSkel, row.skeleton, row.freq, false);
                    if (s > 0) {
                        scored.add(new ScoredWord(row.word, s));
                    } else if (qSkel.length() >= 2 && row.skeleton.equals(qSkel)) {
                        scored.add(new ScoredWord(row.word, 1350.0 + row.freq * 0.55));
                    }
                }
            } else if (row.wordLower.startsWith(q)) {
                double s = 2600.0 + row.freq - Math.max(0, wChars.length - qChars.length) * 8.0;
                scored.add(new ScoredWord(row.word, s));
            } else if (effectiveVowelOptional && qSkel.length() >= 2 && row.skeleton.equals(qSkel)) {
                scored.add(new ScoredWord(row.word, 2550.0 + row.freq * 0.65));
            } else if ((effectiveGuessMissing || effectiveVowelOptional) && qChars.length >= 2) {
                double s = scoreGuessMissing(qChars, wChars, qSkel, row.skeleton, row.freq, isEnglish);
                if (s > 0 && effectiveVowelOptional && !effectiveGuessMissing) {
                    boolean isVowelStripped = row.skeleton.equals(qSkel)
                            || (qSkel.length() >= 3 && row.skeleton.startsWith(qSkel));
                    if (!isVowelStripped) {
                        int qi = 0;
                        int wi = 0;
                        boolean skippedCons = false;
                        while (qi < qChars.length && wi < wChars.length) {
                            if (qChars[qi] == wChars[wi]) {
                                qi++;
                                wi++;
                            } else {
                                char skipped = (char) wChars[wi];
                                if (!isEnglishVowel(skipped) && !(wi > 0 && wChars[wi - 1] == skipped)) {
                                    skippedCons = true;
                                    break;
                                }
                                wi++;
                            }
                        }
                        if (skippedCons || qi < qChars.length) {
                            s = -1;
                        }
                    }
                }
                if (s > 0) {
                    scored.add(new ScoredWord(row.word, s));
                } else if (qSkel.length() >= (isEnglish ? 3 : 2) && row.skeleton.equals(qSkel)) {
                    scored.add(new ScoredWord(row.word, 1350.0 + row.freq * 0.55));
                }
            }
        }

        Collections.sort(scored);

        List<String> out = new ArrayList<>();
        Set<String> seenOut = new HashSet<>();
        for (ScoredWord item : scored) {
            String cased = applyTypedCase(item.word, trimmed, isEnglish);
            String dedupKey = isEnglish ? cased.toLowerCase(Locale.ROOT) : cased;
            if (seenOut.add(dedupKey)) {
                out.add(cased);
                if (out.size() >= safeLimit) break;
            }
        }
        return out;
    }
}
