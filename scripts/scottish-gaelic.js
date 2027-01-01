const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const LETTERS = /^[a-zàáèéìòóù]+$/;

module.exports = {
  'scottish-gaelic/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/LibreOffice/dictionaries/79195b017e6d70151337856c59e7d13d311d6630/gd_GB/gd_GB',
          // "-eigin" means "some" and can be attached to every noun, but it is usually written with a hyphen.
          isWantedAffix: ({ add }) => !/^e?igin$/.test(add),
        }),
      () => getWiktionaryWords({ language: 'Scottish Gaelic' }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}
