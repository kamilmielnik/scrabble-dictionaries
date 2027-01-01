const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

// Grave and acute. Dictionaries use them to show stress.
const STRESS_MARKS = ['\u0300', '\u0301'];
// Words ended with "ъ" only before the spelling reform of 1945.
const BULGARIAN_WORD = /^[а-ъьюя]*[а-щюя]$/;

module.exports = {
  'bulgarian/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/bg/index',
        }),
      () =>
        getWiktionaryWords({
          language: 'Bulgarian',
          ignoredMarks: STRESS_MARKS,
          inflectsNewWords: true,
          otherEditions: [
            { edition: 'fr', language: 'Bulgare' },
            { edition: 'pl', language: 'język bułgarski' },
            { edition: 'ru', hasForms: false, language: 'Болгарский' },
          ],
          script: 'Cyrillic',
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word, 'ъ') && BULGARIAN_WORD.test(word),
  });
}
