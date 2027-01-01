const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

module.exports = {
  'afrikaans/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://addons.mozilla.org/firefox/downloads/file/4270199/afrikaans_spell_checker-20110323.3resigned1.xpi',
          encoding: 'latin1',
        }),
      () =>
        getWiktionaryWords({
          language: 'Afrikaans',
          otherEditions: [{ edition: 'nl', language: 'Afrikaans' }],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word),
  });
}
