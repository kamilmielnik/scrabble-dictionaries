const { describe, expect, test } = require('bun:test');
const { countSyllables, extractWords, hasVowel, isPlayableWord, isRomanNumeral, removeMarks } = require('./words');

describe('extractWords', () => {
  test('returns no words for an empty file', () => {
    expect(extractWords('', 'en')).toEqual([]);
  });

  test('supports LF and CRLF, trims whitespace and skips empty lines', () => {
    expect(extractWords('aa\r\n  ab \n\n\tad\r\n', 'en')).toEqual(['aa', 'ab', 'ad']);
  });

  test('lowercases and removes duplicates', () => {
    expect(extractWords('AA\naa\nAa', 'en')).toEqual(['aa']);
  });

  test('lowercases dotted and dotless i in Turkish', () => {
    expect(extractWords('IŞIK\nİZMİR', 'tr')).toEqual(['ışık', 'izmir']);
  });

  test('normalizes to NFC', () => {
    expect(extractWords('cafe\u0301\ncaf\u00e9', 'fr')).toEqual(['caf\u00e9']);
  });

  test('sorts according to the collation of the language', () => {
    expect(extractWords('zu\nöl\nob', 'de')).toEqual(['ob', 'öl', 'zu']);
    expect(extractWords('nz\nña\noa', 'es')).toEqual(['nz', 'ña', 'oa']);
    expect(extractWords('lz\nła\nma', 'pl')).toEqual(['lz', 'ła', 'ma']);
  });

  test('sorts words that the collation considers equal in a stable order', () => {
    const words = ['آبریز', 'آب\u200cریز'];
    const isWantedWord = (word) => word.length > 0;
    const expected = extractWords(words.join('\n'), 'fa', isWantedWord);

    expect(expected).toHaveLength(2);
    expect(extractWords(words.toReversed().join('\n'), 'fa', isWantedWord)).toEqual(expected);
  });

  test('drops entries with anything other than letters', () => {
    expect(extractWords("ok\nco-op\nl'eau\ntwo words\nba1o\nabbr.", 'en')).toEqual(['ok']);
  });

  test('keeps ela geminada, but no other use of the middle dot', () => {
    expect(extractWords('COL·LEGI\na·b\nl·l·\n·', 'ca')).toEqual(['col·legi']);
  });

  test('uses a custom filter on normalized words instead of the default one', () => {
    const isWantedWord = (word) => word.length > 1;

    expect(extractWords("A\nADANA'LI\nİki Üç", 'tr', isWantedWord)).toEqual(["adana'lı", 'iki üç']);
  });
});

describe('isPlayableWord', () => {
  test('accepts words of at least 2 letters', () => {
    expect(['a', 'ab', 'a'.repeat(30)].map((word) => isPlayableWord(word))).toEqual([false, true, true]);
  });

  test('does not count diacritics as letters', () => {
    expect(isPlayableWord('น้ำ')).toBe(true);
    expect(isPlayableWord('ก้')).toBe(false);
  });

  test('accepts only letters and given characters', () => {
    expect(isPlayableWord("п'ять")).toBe(false);
    expect(isPlayableWord("п'ять", "'")).toBe(true);
    expect(isPlayableWord('two words')).toBe(false);
  });
});

test('isPlayableWord rejects characters that only look like letters', () => {
  expect(isPlayableWord('µm')).toBe(false);
});

test('hasVowel accepts given syllabic consonants', () => {
  expect(['krk', 'km', 'крв'].map((word) => hasVowel(word, 'rр'))).toEqual([true, false, true]);
});

test('hasVowel recognizes letters with diacritics', () => {
  expect(['km', 'ór', 'øl', 'yt'].map((word) => hasVowel(word))).toEqual([false, true, true, true]);
});

test('removeMarks removes only the given marks', () => {
  expect(removeMarks('ọ́nụ̄', ['\u0301', '\u0304'])).toBe('ọnụ');
});

test('isRomanNumeral does not match words', () => {
  expect(['ii', 'xiv', 'xxi'].map(isRomanNumeral)).toEqual([true, true, true]);
  expect(['mi', 'vi', 'xi'].map(isRomanNumeral)).toEqual([false, false, false]);
});

test('countSyllables counts groups of vowels', () => {
  expect(['krk', 'dom', 'głowa', 'река', 'été'].map(countSyllables)).toEqual([0, 1, 2, 2, 2]);
});
