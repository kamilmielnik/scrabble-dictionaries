const { getText, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord } = require('./words');

// Grave, acute and circumflex. They are written only in dictionaries.
const STRESS_MARKS = ['\u0300', '\u0301', '\u0302'];

// Nouns, verbs, adjectives and inflected verbs.
const WIKTIONARY_CATEGORY =
  /^Bikol_Sentral_(?:nakaaging_porma_kan_berbo|na_lemma|pangngaran|panhiro|panmidbid|simpleng_presenteng_porma_kan_berbo)$/;

const LISBOA_URL =
  'https://raw.githubusercontent.com/LastimosaPeter/bicolang/26b4439c21b5b8eeba2c89f0adc97e319e157864/dist/dataset.json';
const LETTERS = /^[a-zñ]+$/;
// The dictionary is from the 17th century, so many words are spelled the Spanish way, e.g. "quinaua" instead of
// "kinawa". These are the ones that are spelled the same way today.
const ABAKADA_LETTERS = /^[abdeghiklmnoprstuwy]+$/;
const SPANISH_SPELLING = /[aeiou]{2}|(?<![aeiou])y(?![aeiou])/;

module.exports = {
  'bicolano/wiktionary-lisboa.txt': updateWiktionaryLisboa,
};

async function updateWiktionaryLisboa(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getWiktionaryWords({
          language: 'Central Bikol',
          ignoredMarks: STRESS_MARKS,
          otherEditions: [{ edition: 'bcl', categories: { all: WIKTIONARY_CATEGORY }, isWantedWord: isAbakadaWord }],
        }),
      getLisboaWords,
    ],
    isWantedWord: (word) => isPlayableWord(word) && LETTERS.test(word),
  });
}

async function getLisboaWords() {
  const { rows } = JSON.parse(await getText(LISBOA_URL));
  return rows
    .map(([headword]) => headword.trim().toLowerCase())
    .filter((word) => isAbakadaWord(word) && !SPANISH_SPELLING.test(word));
}

function isAbakadaWord(word) {
  return ABAKADA_LETTERS.test(word);
}
