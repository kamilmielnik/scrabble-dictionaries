const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const LETTERS = /^[абвгдѓежзѕијклљмнњопрстќуфхцчџшѐѝ]+$/;
// The spell checker accepts many short abbreviations and foreign words, so short words are taken only from Wiktionary.
const MAX_SHORT_WORD_LENGTH = 3;

module.exports = {
  'macedonian/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/mk/index',
          isWantedWord: (word) => word.length > MAX_SHORT_WORD_LENGTH,
        }),
      () =>
        getWiktionaryWords({
          language: 'Macedonian',
          inflectsNewWords: true,
          otherEditions: [
            { edition: 'pl', language: 'język macedoński' },
            { edition: 'ru', language: 'Македонский' },
          ],
          script: 'Cyrillic',
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word, 'р') && LETTERS.test(word),
  });
}
