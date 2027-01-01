const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const APOSTROPHE = "'";
const LETTERS = /^[a-zàáâêïñôùûü']+$/;

module.exports = {
  'breton/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/br/index',
          isWantedWord,
        }),
      () =>
        getWiktionaryWords({
          language: 'Breton',
          extraLetters: APOSTROPHE,
          otherEditions: [
            { edition: 'es', language: 'Bretón' },
            { edition: 'fr', language: 'Breton' },
            { edition: 'ru', language: 'Бретонский' },
            {
              edition: 'br',
              categories: {
                adj: /^Anvioù-gwan_brezhonek$/,
                noun: /^Anvioù(?:-kadarn|_divoutin)_brezhonek$/,
                verb: /^Verboù_brezhonek$/,
                other: /^(?:Adverboù|Araogennoù|Estlammadelloù|Furmoù_.*|Stagelloù_.*)_brezhonek$/,
              },
            },
          ],
        }),
    ],
    isWantedWord,
  });
}

// "C'h" is a letter. Other apostrophes are in elided words attached to the next ones, e.g. "d'an".
function isWantedWord(word) {
  return isPlayableWord(word.replaceAll("c'h", 'h')) && hasVowel(word) && LETTERS.test(word);
}
