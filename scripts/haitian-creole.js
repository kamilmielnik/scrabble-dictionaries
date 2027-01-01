const { getBibleWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

// "C" is only a part of "ch" and "u" is only a part of "ou" and "ui". Words with other letters are written the French way.
const HAITIAN_WORD = /^(?!.*c(?!h))[abcdeèfghijklmnoòprstuvwyzàâ]+$/;

module.exports = {
  'haitian-creole/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://addons.mozilla.org/firefox/downloads/file/4270317/haitian_creole_spell_checker-0.8.3resigned1.xpi',
        }),
      () =>
        getWiktionaryWords({
          language: 'Haitian Creole',
          otherEditions: [{ edition: 'fr', language: 'Créole haïtien' }],
        }),
      () => getBibleWords('hat-hat'),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && HAITIAN_WORD.test(word),
  });
}
