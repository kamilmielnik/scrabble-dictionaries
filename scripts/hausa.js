const { getBibleWords, getNewsWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { saveDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord, removeMarks } = require('./words');

const APOSTROPHE = "'";
const APOSTROPHES = "'’‘`ʼ";
// Tones and vowel length are marked only in dictionaries.
const MARKS = ['\u0300', '\u0301', '\u0302', '\u0303', '\u0304', '\u0306'];
// Hausa has no "p", "q", "v" and "x". The apostrophe is a letter, but not at the end of a word.
const HAUSA_WORD = /^[abcdefghijklmnorstuwyzɓɗƙƴ']*[abcdefghijklmnorstuwyzɓɗƙƴ]$/;
const HOOKED_LETTER = /[ɓɗƙƴ]/;
const HOOKED_LETTERS = /[ɓɗƙƴ]/g;
const PLAIN_LETTERS = { ɓ: 'b', ɗ: 'd', ƙ: 'k', ƴ: 'y' };
// They are in quotations and names in news.
const ENGLISH_WORDS = new Set(
  'by code contact developer final form improve internet it league message oak of on processor quarter responded server status submission taken the this was'.split(
    ' ',
  ),
);

module.exports = {
  'hausa/hunspell-texts.txt': updateHunspellTexts,
};

async function updateHunspellTexts(dictionary) {
  const edited = await getEditedWords();
  const news = await getNewsWords('hau', { normalize });

  saveDictionary({
    dictionary,
    file: [...edited, ...withoutMisspelledWords(news, edited)].join('\n'),
    isWantedWord: isHausaWord,
  });
}

async function getEditedWords() {
  const hunspellWords = await getHunspellWords({
    url: 'https://addons.mozilla.org/firefox/downloads/file/4270316/hausa_spelling_dictionary-0.2.3resigned1.xpi',
    getWord: fixHookedLetters,
    isWantedWord: isHausaWord,
  });
  const wiktionaryWords = await getWiktionaryWords({
    language: 'Hausa',
    extraLetters: APOSTROPHES,
    ignoredMarks: MARKS,
    otherEditions: [
      { edition: 'de', language: 'Hausa' },
      { edition: 'fr', language: 'Haoussa' },
    ],
  });
  const bibleWords = await getBibleWords('hau-hausa', { extraLetters: APOSTROPHES, normalize });

  return [...hunspellWords, ...wiktionaryWords.map(normalize), ...bibleWords];
}

// Journalists often write "k" instead of "ƙ", "b" instead of "ɓ" and so on.
function withoutMisspelledWords(news, edited) {
  const hookedWords = [...edited, ...news].filter((word) => HOOKED_LETTER.test(word));
  const misspelledWords = new Set(hookedWords.map(withoutHooks));
  return news.filter((word) => !misspelledWords.has(word) && !ENGLISH_WORDS.has(word));
}

function isHausaWord(word) {
  return isPlayableWord(word, APOSTROPHE) && hasVowel(word) && HAUSA_WORD.test(word);
}

// The source writes hooked letters with apostrophes and has punctuation left after some of the words.
function fixHookedLetters(entry) {
  return normalize(entry)
    .trim()
    .replace(/[.,;:!?]+$/, '')
    .replaceAll("k'", 'ƙ')
    .replaceAll("'b", 'ɓ')
    .replaceAll("'d", 'ɗ');
}

// "ʼy" is another way to write "ƴ".
function normalize(text) {
  return removeMarks(text, MARKS)
    .replace(/[’‘`ʼ]/g, APOSTROPHE)
    .replace(/(?<!k)'y/g, 'ƴ');
}

function withoutHooks(word) {
  return word.replace(HOOKED_LETTERS, (letter) => PLAIN_LETTERS[letter]);
}
