const { getSubtitleWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const SOURCE_URL =
  'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/gl/index';
// Words have a part of speech, and stems of irregular verbs have a base form. Other entries are mostly language codes.
const DESCRIBED_ENTRY = /^(?:po|st):/;
// Names, abbreviations, symbols, names of keys, and parts of phrases, which are marked as n-grams.
const UNWANTED_ENTRY = /^po:(?:abreviatura|antropónimo|nome|sigla|símbolo|tecla|topónimo)|n-grama/;

// Wiktionary has also words in the reintegrationist spelling, which is similar to the Portuguese one.
const OFFICIAL_SPELLING = /^(?!.*(?:ss|umh|m$))[abcdefghilmnñopqrstuvxzáéíïóúü]+$/;

module.exports = {
  'galician/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [getCommonWords, getAttestedWords, getBaseForms],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word),
  });
}

// Verbs can have several pronouns attached. All of the combinations would take over 200 MB.
function getCommonWords() {
  return getHunspellWords({
    url: SOURCE_URL,
    isWantedAffix: ({ description }) => !/pa:pronome/.test(description),
    isWantedEntry,
  });
}

// Verbs with pronouns that are known to be used.
async function getAttestedWords() {
  const attestedWords = await getSubtitleWords('gl');
  return getHunspellWords({ url: SOURCE_URL, isWantedEntry, attestedWords });
}

function isWantedEntry({ description }) {
  return DESCRIBED_ENTRY.test(description) && !UNWANTED_ENTRY.test(description);
}

async function getBaseForms() {
  const words = await getWiktionaryWords({
    language: 'Galician',
    hasForms: false,
    isWantedEntry: ({ senses = [] }) => !senses.some(({ tags = [] }) => tags.includes('form-of')),
    otherEditions: [
      { edition: 'es', language: 'Gallego' },
      { edition: 'ru', language: 'Галисийский' },
    ],
  });

  return words.filter((word) => OFFICIAL_SPELLING.test(word));
}
