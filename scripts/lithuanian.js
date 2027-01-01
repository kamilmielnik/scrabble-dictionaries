const { getBibleWords, getSubtitleWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const SOURCE_URL =
  'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/lt/index';
const LETTERS = /^[a-ząčęėįšųūž]+$/;
// Grave, acute and tilde. Dictionaries use them to show stress. A stressed "i" has also a dot above.
const STRESS_MARKS = ['\u0300', '\u0301', '\u0303'];
const DOT_ABOVE_I = /i\u0307/g;
// Participles of the future and past frequentative tenses, e.g. "-siantis", "-simas" and "-davęs". They are rarely used.
const RARE_PARTICIPLE = /^(?:si(?:ą|an)|sim(?!e$|ės$)|dav(?:ę|us))/;
const PARTICLE = /^(?:ne|be|te)|si$/;

module.exports = {
  'lithuanian/ispell-lt-wiktionary.txt': updateIspellLtWiktionary,
};

async function updateIspellLtWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [getCommonWords, getAttestedWords, getWiktionaryWordsWithoutStress],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

// Particles ("ne", "be", "te"), reflexive prefixes ("si") and rare participles would take over 300 MB.
function getCommonWords() {
  return getHunspellWords({
    url: SOURCE_URL,
    isWantedAffix: ({ type, add }) => (type === 'PFX' ? !PARTICLE.test(add) : !RARE_PARTICIPLE.test(add)),
  });
}

// Correct words with any of the affixes, if they are known to be used.
async function getAttestedWords() {
  const attestedWords = new Set([...(await getSubtitleWords('lt')), ...(await getBibleWords('lit-lit'))]);
  return getHunspellWords({ url: SOURCE_URL, attestedWords });
}

async function getWiktionaryWordsWithoutStress() {
  const words = await getWiktionaryWords({
    language: 'Lithuanian',
    ignoredMarks: STRESS_MARKS,
    inflectsNewWords: true,
    otherEditions: [
      { edition: 'pl', language: 'język litewski' },
      { edition: 'ru', hasForms: false, language: 'Литовский' },
    ],
  });
  return words.map((word) => word.normalize('NFD').replace(DOT_ABOVE_I, 'i').normalize('NFC'));
}
