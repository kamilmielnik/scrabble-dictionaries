const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord } = require('./words');

// "Y" is always a consonant, e.g. in "yg", which is an abbreviation of "yang".
const LETTERS = /^(?=.*[aeiou])[a-z]+$/;

module.exports = {
  'malay/myeja-wiktionary.txt': updateMyEjaWiktionary,
};

async function updateMyEjaWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://addons.mozilla.org/firefox/downloads/file/3844976/myeja_generasi_kedua-1.0.xpi',
        }),
      () =>
        getWiktionaryWords({
          language: 'Malay',
          otherEditions: [{ edition: 'ru', hasForms: false, language: 'Малайский' }],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && LETTERS.test(word),
  });
}
