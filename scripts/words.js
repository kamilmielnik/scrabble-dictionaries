const LETTERS_AND_ELA_GEMINADA = /^(?:\p{L}|l·l)+$/u;
const LETTERS_AND_MARKS = /^[\p{L}\p{M}]+$/u;
const MARKS = /\p{M}/gu;
const VOWEL = /[aeiouyæøœɔəɛıαεηιουωаеиоуыэюяєіաեէըիոօև]/;
const VOWELS = new RegExp(`${VOWEL.source}+`, 'g');
// Characters that look like other letters, e.g. the micro sign, ligatures and half-width katakana.
const COMPATIBILITY_LETTER = /[ªµºﬀ-ﬆｦ-ﾟ]/;
// Without the ones that are also words in many languages, e.g. "vi" and "xi".
const ROMAN_NUMERAL = /^(?:x*(?:i{2,3}|iv|ix|vi{2,3})|xvi|x{2,}(?:i|v|vi)?)$/;
const MIN_PLAYABLE_LENGTH = 2;

module.exports = {
  compareWords,
  countSyllables,
  extractWords,
  hasVowel,
  isPlayableWord,
  isRomanNumeral,
  removeMarks,
};

function extractWords(file, locale, isWantedWord = isWord) {
  const lines = file.split(/\r?\n/g);
  const words = new Set(
    lines.map((line) => line.trim().toLocaleLowerCase(locale).normalize('NFC')).filter(isWantedWord),
  );

  return Array.from(words).sort(compareWords(locale));
}

function isWord(line) {
  return LETTERS_AND_ELA_GEMINADA.test(line);
}

// Some alphabets have letters that Unicode does not consider letters, e.g. the apostrophe in Ukrainian.
function isPlayableWord(word, extraLetters = '') {
  const letters = Array.from(word.replace(MARKS, ''));
  const isLetter = (character) => LETTERS_AND_MARKS.test(character) || extraLetters.includes(character);
  return letters.length >= MIN_PLAYABLE_LENGTH && letters.every(isLetter) && !COMPATIBILITY_LETTER.test(word);
}

function isRomanNumeral(word) {
  return ROMAN_NUMERAL.test(word);
}

// Spell checkers accept abbreviations, e.g. "km". Most of them have no vowels, unlike words in most languages.
// Some languages have consonants that make syllables on their own, e.g. "r" in the Czech "krk".
function hasVowel(word, syllabicConsonants = '') {
  const letters = Array.from(word.normalize('NFD'));
  return letters.some((letter) => VOWEL.test(letter) || syllabicConsonants.includes(letter));
}

// Vowels next to each other count as one syllable, so the result is not exact.
function countSyllables(word) {
  return word.normalize('NFD').replace(MARKS, '').match(VOWELS)?.length ?? 0;
}

// Removes the given diacritics from letters, e.g. macrons, which are written only in textbooks and dictionaries.
function removeMarks(word, marks) {
  return Array.from(word.normalize('NFD'))
    .filter((character) => !marks.includes(character))
    .join('')
    .normalize('NFC');
}

function compareWords(locale) {
  const { compare } = new Intl.Collator(locale);
  // The collator ignores some characters, e.g. the Persian zero-width non-joiner.
  return (a, b) => compare(a, b) || compareCodeUnits(a, b);
}

function compareCodeUnits(a, b) {
  if (a === b) {
    return 0;
  }

  return a < b ? -1 : 1;
}
