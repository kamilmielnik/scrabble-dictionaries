const { getHunspellWords } = require('./hunspell');
const { getText, saveDictionary, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const LETTERS = /^[a-zàáâäåæçèéêëíîïñóôöøüû]+$/;

module.exports = {
  'swedish/saol.txt': updateSaol,
  'swedish/dsso-wiktionary.txt': updateDssoWiktionary,
};

// Proper nouns and abbreviations are capitalized.
async function updateSaol(dictionary) {
  const file = await getText(
    'https://raw.githubusercontent.com/Torbacka/wordlist/383e912ee11564d2acc57cf77840e24ae88f4457/SAOL13_AND_14.txt',
  );

  const words = file.split(/\r?\n/).filter((word) => word === word.toLowerCase());
  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}

async function updateDssoWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/sv/index',
        }),
      () =>
        getWiktionaryWords({
          language: 'Swedish',
          inflectsNewWords: true,
          otherEditions: [
            { edition: 'pl', hasForms: false, language: 'język szwedzki' },
            { edition: 'ru', language: 'Шведский' },
          ],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}
