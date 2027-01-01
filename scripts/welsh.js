const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const LETTERS = /^[a-zàáâäèéêëìíîïòóôöùúûüẁẃŵẅỳýŷÿ]+$/;

module.exports = {
  'welsh/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/cy/index',
        }),
      () =>
        getWiktionaryWords({
          language: 'Welsh',
          otherEditions: [{ edition: 'ru', hasForms: false, language: 'Валлийский' }],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word, 'w') && LETTERS.test(word),
  });
}
