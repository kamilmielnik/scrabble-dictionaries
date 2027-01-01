const { getHunspellWords, isUnlikelyAbbreviation } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord, isRomanNumeral } = require('./words');

const ETC = 'atď';
const LETTERS = /^[a-záäéêëíóôöúüýčďĺľňŕšťž]+$/;
// The spell checker accepts many short abbreviations and foreign words. These are the ones that are neither.
const SHORT_WORDS = new Set([
  'ah',
  'ba',
  'bam',
  'bim',
  'bla',
  'boa',
  'bum',
  'ech',
  'eh',
  'ehm',
  'ej',
  'fit',
  'fuj',
  'ha',
  'haf',
  'hip',
  'hoc',
  'hop',
  'huh',
  'jaj',
  'joj',
  'juj',
  'moa',
  'nik',
  'oh',
  'oho',
  'oj',
  'paf',
  'puf',
  'sem',
  'tak',
  'uch',
  'uh',
  'ver',
  'zas',
]);

module.exports = {
  'slovak/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/sk/index',
          isWantedEntry: (entry) => isUnlikelyAbbreviation(entry) || SHORT_WORDS.has(entry.word),
        }),
      () =>
        getWiktionaryWords({
          language: 'Slovak',
          inflectsNewWords: true,
          otherEditions: [{ edition: 'pl', hasForms: false, language: 'język słowacki' }],
        }),
    ],
    isWantedWord: (word) =>
      isPlayableWord(word) && hasVowel(word, 'lr') && LETTERS.test(word) && word !== ETC && !isRomanNumeral(word),
  });
}
