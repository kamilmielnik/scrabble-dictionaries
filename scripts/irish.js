const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const LETTERS = /^[a-záéíóú]+$/;

module.exports = {
  'irish/gaelspell-wiktionary.txt': updateGaelspellWiktionary,
};

async function updateGaelspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/ga/index',
        }),
      () =>
        getWiktionaryWords({
          language: 'Irish',
          otherEditions: [
            { edition: 'fr', language: 'Gaélique irlandais' },
            { edition: 'ru', hasForms: false, language: 'Ирландский' },
          ],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}
