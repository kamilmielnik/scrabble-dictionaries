const { getSubtitleWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const SOURCE_URL =
  'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/lv/index';
const LETTERS = /^[a-zāčēģīķļņōŗšūž]+$/;

module.exports = {
  'latvian/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      getCommonWords,
      getAttestedWords,
      () =>
        getWiktionaryWords({
          language: 'Latvian',
          inflectsNewWords: true,
          otherEditions: [
            { edition: 'fr', language: 'Letton' },
            { edition: 'pl', language: 'język łotewski' },
          ],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

// Negations double the size of the dictionary, to over 100 MB.
function getCommonWords() {
  return getHunspellWords({ url: SOURCE_URL, isWantedAffix: ({ type, add }) => type !== 'PFX' || add !== 'ne' });
}

// Negations that are known to be used.
async function getAttestedWords() {
  const attestedWords = await getSubtitleWords('lv');
  return getHunspellWords({ url: SOURCE_URL, attestedWords });
}
