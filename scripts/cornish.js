const { getText, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

// The standard spelling has no letters with diacritics, unlike the older ones.
const STANDARD_LETTERS = /^[a-z]+$/;

const GERLYVER_URL =
  'https://raw.githubusercontent.com/giellalt/lang-cor/fa006f83e79f6bd67e834bf5d5f851123b5085e2/src/fst/morphology/incoming/GerlyverAkademi_kw_en_20_12_01.csv';
const WORD_COLUMN = 5;
const PART_OF_SPEECH_COLUMN = 6;
const UNWANTED_PARTS_OF_SPEECH = new Set(['idiom', 'prfx', 'sffx']);
// The soft mutation. "G" is left out, because it changes in several ways.
const MUTATION = /^(?:b|ch|d(?!h)|gw|k|m|p|t(?!h))/;
const MUTATED_LETTERS = { b: 'v', ch: 'j', d: 'dh', gw: 'w', k: 'g', m: 'v', p: 'b', t: 'd' };

module.exports = {
  'cornish/wiktionary-gerlyver.txt': updateWiktionaryGerlyver,
};

async function updateWiktionaryGerlyver(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getWiktionaryWords({
          language: 'Cornish',
          otherEditions: [
            { edition: 'fr', language: 'Cornique', isWantedWord: isInStandardSpelling },
            { edition: 'pl', language: 'język kornijski', isWantedWord: isInStandardSpelling },
          ],
        }),
      getGerlyverWords,
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word),
  });
}

// Gerlyver Kernewek is the dictionary of Akademi Kernewek, which sets the standard spelling of Cornish.
async function getGerlyverWords() {
  const [, ...rows] = (await getText(GERLYVER_URL)).split('\n').map((line) => line.split('\t'));
  return rows
    .filter((row) => !UNWANTED_PARTS_OF_SPEECH.has(row[PART_OF_SPEECH_COLUMN]))
    .map((row) => (row[WORD_COLUMN] ?? '').replace(/\([^)]*\)/g, '').trim())
    .filter((word) => word === word.toLowerCase())
    .flatMap((word) => [word, mutate(word)]);
}

function mutate(word) {
  return word.replace(MUTATION, (letters) => MUTATED_LETTERS[letters]);
}

function isInStandardSpelling(word) {
  return STANDARD_LETTERS.test(word);
}
