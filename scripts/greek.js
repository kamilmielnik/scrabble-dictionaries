const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

// Without breathings and other accents of the old orthography.
const LETTERS = /^[α-ωάέήίόύώϊϋΐΰ]+$/;

// Polytonic, old, outdated and not simplified spellings.
const UNWANTED_GLOSS = /(?:πολυτονική|παλι[όο]τερη|παλαιότερη|παρωχημένη|μη απλοποιημένη) γραφή του/;
const MIN_FORM_LENGTH = 3;

module.exports = {
  'greek/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/el/index',
        }),
      () =>
        getWiktionaryWords({
          language: 'Greek',
          otherEditions: [{ edition: 'el', language: 'Greek', isWantedEntry: hasCurrentSpelling, isWantedForm }],
          script: 'Greek',
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

function hasCurrentSpelling({ senses = [] }) {
  return senses.length === 0 || !senses.every(({ glosses = [] }) => UNWANTED_GLOSS.test(glosses[0]));
}

// Some entries have endings instead of whole forms. Forms without tags are often endings or misspellings.
function isWantedForm({ form, tags = [] }) {
  return tags.length > 0 && form.length >= MIN_FORM_LENGTH;
}
