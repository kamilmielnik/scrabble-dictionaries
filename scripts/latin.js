const { getHunspellWords } = require('./hunspell');
const { saveDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord, isRomanNumeral } = require('./words');

const BREVE = '\u0306';
const DIAERESIS = '\u0308';
const MACRON = '\u0304';
const LETTERS = /^[a-z]+$/;
// A form of "is", unlike the other Roman numerals.
const II = 'ii';

// Consonants written with "u" and vowels written with "v", e.g. "uideo" and "vrbs" instead of "video" and "urbs".
const MIXED_U_AND_V = [
  /^u[aeiou]|[aeiou]u[aeiou]|[lr]u[aeio]/,
  /^(?:ad|circum|con|in|inter|ob|per|sub|super|trans)u[aeio]/,
  /v(?![aeiouy])|[cfghjkpqtx]v|(?<!circu)mv|^[dst]v|[^aeiou]rv/,
];

// Other editions have some words with "u" instead of "v", e.g. "uel". There are vowels only in words of Greek and modern
// origin, e.g. "nauarchus", "parasceue" and "kauaiensis".
const CONSONANT_U = /^(?!nauarch|.*sceu|.*u(?:ai)?ens(?:[ei]|ium))(?:u[aeiou]|.*[aeiou]u[aeiou])/;

module.exports = {
  'latin/wiktionary-hunspell.txt': updateWiktionaryHunspell,
};

async function updateWiktionaryHunspell(dictionary) {
  const wiktionaryWords = await getWiktionaryWords({
    language: 'Latin',
    ignoredMarks: [BREVE, DIAERESIS, MACRON],
    otherEditions: [
      { edition: 'de', language: 'Latein' },
      { edition: 'fr', language: 'Latin' },
      { edition: 'it', language: 'Latino' },
    ],
  });
  const inflectedWords = wiktionaryWords.filter((word) => !CONSONANT_U.test(word));
  const spellings = new Set(inflectedWords.map(unifyUAndV));
  const otherWords = await getHunspellWords({
    url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/la/index',
    // Affixes include attached conjunctions, e.g. "-que", which can be attached to every word.
    isWantedAffix: () => false,
    isWantedWord: (word) => isPlayableWord(word) && isClassicalSpelling(word) && !spellings.has(unifyUAndV(word)),
  });
  const words = [...inflectedWords, ...otherWords];

  saveDictionary({
    dictionary,
    file: words.join('\n'),
    isWantedWord: (word) => {
      return isPlayableWord(word) && hasVowel(word) && LETTERS.test(word) && (!isRomanNumeral(word) || word === II);
    },
  });
}

// The spell checker accepts every spelling of "u" and "v", but they are separate tiles.
function isClassicalSpelling(word) {
  return !MIXED_U_AND_V.some((pattern) => pattern.test(word));
}

function unifyUAndV(word) {
  return word.replaceAll('v', 'u');
}
