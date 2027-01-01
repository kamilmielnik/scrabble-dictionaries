const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

// Grave, acute, circumflex, macron, double grave, inverted breve and dot below. Dictionaries use them to show the accent.
const MARKS = ['\u0300', '\u0301', '\u0302', '\u0304', '\u030f', '\u0311', '\u0323'];
const LETTERS = /^[a-zöüćčđšž]+$/;

module.exports = {
  'slovenian/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/sl/index',
        }),
      () =>
        getWiktionaryWords({
          language: 'Slovene',
          ignoredMarks: MARKS,
          otherEditions: [
            { edition: 'fr', language: 'Slovène' },
            { edition: 'pl', hasForms: false, language: 'język słoweński' },
            { edition: 'ru', language: 'Словенский' },
          ],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word, 'lr') && LETTERS.test(word),
  });
}
