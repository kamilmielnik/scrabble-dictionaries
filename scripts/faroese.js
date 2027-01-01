const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord, isRomanNumeral } = require('./words');

const LETTERS = /^[a-záäåæéíðóöøúüý]+$/;

module.exports = {
  'faroese/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/fo/index',
        }),
      () =>
        getWiktionaryWords({
          language: 'Faroese',
          otherEditions: [
            { edition: 'pl', language: 'język farerski' },
            { edition: 'ru', hasForms: false, language: 'Фарерский' },
          ],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word) && !isRomanNumeral(word),
  });
}
