const { getHunspellWords, isUnlikelyAbbreviation } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

// Dialects, Old Czech, the slang of Brno and incorrect words.
const NONSTANDARD_TAG = /^(?:dialectal|incorrectly|Old-Cezch)$|hantec|nářečí/;
const LETTERS = /^[a-záäåçèéêëíñóôöúüýčďěňőřšťůž]+$/;
// The spell checker accepts many short abbreviations and foreign words. These are the ones that are neither.
const SHORT_WORDS = new Set(['bla', 'ehm', 'hoc', 'hou', 'hu', 'juj', 'paf', 'puf', 'uff']);

module.exports = {
  'czech/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/cs/index',
          isWantedEntry: (entry) => isUnlikelyAbbreviation(entry) || SHORT_WORDS.has(entry.word),
        }),
      () =>
        getWiktionaryWords({
          language: 'Czech',
          inflectsNewWords: true,
          otherEditions: [
            { edition: 'cs', language: 'čeština', isWantedEntry: isStandardCzech, isWantedForm: isInflected },
            { edition: 'pl', hasForms: false, language: 'język czeski' },
          ],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word, 'lr') && LETTERS.test(word),
  });
}

// Alternative forms are often dialectal.
function isInflected({ tags = [] }) {
  return !tags.includes('alternative');
}

function isStandardCzech({ senses = [] }) {
  const isNonstandard = ({ raw_tags: rawTags = [], tags = [] }) => {
    return [...rawTags, ...tags].some((tag) => NONSTANDARD_TAG.test(tag));
  };

  return senses.length === 0 || !senses.every(isNonstandard);
}
