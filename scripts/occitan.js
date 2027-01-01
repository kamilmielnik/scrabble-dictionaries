const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const LETTERS = /^[a-zàáçèéíïòóúü]+$/;
const CLASSICAL_SPELLING = 'Occitan en graphie normalisée';
// The classical spelling has "o" instead of "ou", which is left only in diphthongs with a stressed "o".
const OTHER_SPELLING = /(?<![òó])ou/;

// Words have one accent, but some conjugations keep the one of the infinitive, e.g. "téneràs" instead of "tendràs".
const EXTRA_ACCENT = new RegExp(
  [
    '[áéíóú].*[àáèéíòóú]',
    '(?:explòr|fòrç|infèct|injèct|prospèr)è',
    '[àáèéíòóú]u?[^aeiouàáèéíïòóúü]{1,3}er(?:ai|às?|àn|em|etz|i[aáà].*)$',
    'ièri[eè]r',
  ].join('|'),
);

module.exports = {
  'occitan/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/oc/index',
        }),
      () =>
        getWiktionaryWords({
          language: 'Occitan',
          inflectsNewWords: true,
          otherEditions: [
            { edition: 'de', language: 'Okzitanisch' },
            { edition: 'fr', language: 'Occitan', isWantedEntry: isInClassicalSpelling, isWantedWord: isClassicalWord },
            {
              edition: 'oc',
              isWantedWord: isClassicalWord,
              categories: {
                adj: /^Adjectius_en_occitan$/,
                noun: /^Noms_comuns_en_occitan$/,
                verb: /^Vèrbes_en_occitan$/,
                other: /^(?:Advèrbis|Formas_.*|Preposicions|Vèrbes_conjugats)_en_occitan$/,
              },
            },
          ],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word) && !EXTRA_ACCENT.test(word),
  });
}

// Some words are spelled the French way, e.g. the Mistralian "oustau" instead of "ostau".
function isInClassicalSpelling({ categories = [] }) {
  return categories.some((category) => (category.name ?? category) === CLASSICAL_SPELLING);
}

function isClassicalWord(word) {
  return !OTHER_SPELLING.test(word);
}
