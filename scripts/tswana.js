const { getBibleWords, getNewsWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { hasVowel, isPlayableWord } = require('./words');

const LETTERS = /^[a-zêôš]+$/;
// Every Tswana word ends this way. English words in news usually do not.
const NATIVE_ENDING = /(?:[aeiouêô]|ng)$/;

module.exports = {
  'tswana/hunspell-texts.txt': updateHunspellTexts,
};

async function updateHunspellTexts(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://addons.mozilla.org/firefox/downloads/file/4270280/tswana_spell_checker-20150904.2resigned1.xpi',
        }),
      // Some of the words that occur only once are misspelled.
      async () => (await getBibleWords('tsn-tsn', { minOccurrences: 2 })).filter(hasNativeEnding),
      async () => (await getNewsWords('tsn')).filter(hasNativeEnding),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

function hasNativeEnding(word) {
  return NATIVE_ENDING.test(word) && word !== 'the';
}
