const { getHunspellWords } = require('./hunspell');
const { getText, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const NOUNS_URL =
  'https://raw.githubusercontent.com/Harrix/Russian-Nouns/6f0ae9f0619cf0401c6935b7cbba1165bf4c7f19/dist/russian_nouns.txt';
// Words ended with "ъ" only before the spelling reform of 1918.
const RUSSIAN_WORD = /^[а-яё]*[а-щы-яё]$/;
// Grave and acute. Dictionaries use them to show stress.
const STRESS_MARKS = ['\u0300', '\u0301'];
const POLISH_EDITION = { edition: 'pl', hasForms: false, language: 'język rosyjski' };
const INFLECTION_TAGS = [
  ['accusative', 'dative', 'genitive', 'instrumental', 'locative', 'nominative'],
  ['partitive', 'plural', 'prepositional', 'vocative'],
].flat();

module.exports = {
  'russian/nouns-wiktionary.txt': updateNounsWiktionary,
  'russian/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateNounsWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      async () => (await getText(NOUNS_URL)).split(/\r?\n/),
      () =>
        getWiktionaryWords({
          language: 'Russian',
          hasForms: false,
          isWantedEntry: isBaseNoun,
          otherEditions: [POLISH_EDITION],
          script: 'Cyrillic',
        }),
    ],
    isWantedWord: isRussianWord,
  });
}

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/ru/index',
        }),
      () =>
        getWiktionaryWords({
          language: 'Russian',
          ignoredMarks: STRESS_MARKS,
          inflectsNewWords: true,
          otherEditions: [POLISH_EDITION],
          script: 'Cyrillic',
        }),
    ],
    isWantedWord: isRussianWord,
  });
}

// Nouns that are used only in the plural have a tag of their own.
function isBaseNoun({ pos, senses = [] }) {
  const isInflected = ({ tags = [] }) => {
    return tags.includes('form-of') && INFLECTION_TAGS.some((tag) => tags.includes(tag));
  };

  return pos === 'noun' && !senses.some(isInflected);
}

function isRussianWord(word) {
  return isPlayableWord(word) && hasVowel(word) && RUSSIAN_WORD.test(word);
}
