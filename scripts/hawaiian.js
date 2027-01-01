const { getHunspellWords } = require('./hunspell');
const { getText, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord } = require('./words');

const OKINA = 'ʻ';
// All words end with a vowel. Consonants that are not in the alphabet are used in borrowed words, e.g. "silikone".
const HAWAIIAN_WORD = /^[a-zāēīōūʻ]*[aeiouāēīōū]$/;
const QUOTED_FIELD = /"(?:[^"]|"")*"/g;
const WORD_LISTS_URL =
  'https://raw.githubusercontent.com/jonthysell/HawSpell/d314fe213690c57b657ce58f44418e306d2595fa/src/wordlists';
const COMBINED_DICTIONARY_URL =
  'https://raw.githubusercontent.com/MitchTalmadge/Hawaiian-Word-List/90334510c5746b021a3b4fa63e71020cd007a6fa/hawaiian-words.csv';

module.exports = {
  'hawaiian/dictionaries.txt': updateDictionaries,
};

async function updateDictionaries(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () => getWordList('PukuiElbert.txt'),
      () => getWordList('MamakaKaiao.txt'),
      getCombinedDictionaryWords,
      () =>
        getWiktionaryWords({
          language: 'Hawaiian',
          extraLetters: OKINA,
          otherEditions: [{ edition: 'pl', language: 'język hawajski' }],
        }),
      () =>
        getHunspellWords({
          url: 'https://addons.mozilla.org/firefox/downloads/file/4270314/hawaiian_spell_checker-0.3.2resigned1.xpi',
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && HAWAIIAN_WORD.test(word),
  });
}

// Dots show how words are divided into parts. Proper nouns are capitalized.
async function getWordList(filename) {
  const file = await getText(`${WORD_LISTS_URL}/${filename}`);
  return file
    .replace(/[·.]/g, '')
    .split(/\r?\n/)
    .filter((word) => word === word.toLowerCase());
}

// Every row has a headword and its definition. Headwords with the same spelling have numbers. Definitions in quotes can
// have several lines, so they are removed first.
async function getCombinedDictionaryWords() {
  const file = await getText(COMBINED_DICTIONARY_URL);
  return file
    .replace(QUOTED_FIELD, '')
    .split('\n')
    .map((row) =>
      row
        .split(',')[0]
        .replace(/[₀-₉0-9.]/g, '')
        .trim(),
    )
    .filter((word) => word === word.toLowerCase());
}
