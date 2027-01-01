const { getNewsWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { saveDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord, removeMarks } = require('./words');

const TONE_MARKS = ['\u0300', '\u0301', '\u0302', '\u030c'];
// Syllables end with a vowel or a nasal "n". The plural ending "-w" is the only other consonant that ends words.
const BAMBARA_WORD = /^[abcdeɛfghijklmnɲŋoɔprstuwyz]*[aeɛioɔu]n?w?$/;

const PLURAL_SUFFIX = 'w';
const VERB_FLAG = 'V';
const VERB_SUFFIXES = new Set(['baga', 'bali', 'la', 'len', 'li', 'na', 'nen', 'ni', 'ra', 'ta', 'tɔ']);

// Journalists often skip the hooks of these letters.
const PLAIN_LETTERS = { ɛ: 'e', ɲ: 'n', ŋ: 'n', ɔ: 'o' };
const LETTER_WITH_HOOK = /[ɛɲŋɔ]/g;

const SOURCE = {
  url: 'https://addons.mozilla.org/firefox/downloads/file/4028460/bambarabamanakan-2.6.xpi',
  // Tones are not written on the tiles. They have to be removed first, because conditions of affixes ignore them.
  getStem: removeTones,
};

module.exports = {
  'bambara/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  const attestedWords = new Set(await getNewsWords('bam', { minOccurrences: 1, normalize: removeTones }));
  const words = [
    ...(await getHunspellWords({ ...SOURCE, isWantedAffix })),
    ...(await getHunspellWords({ ...SOURCE, attestedWords })),
    ...(await getWiktionaryWords({
      language: 'Bambara',
      ignoredMarks: TONE_MARKS,
      otherEditions: [{ edition: 'fr', language: 'Bambara' }],
    })),
  ];
  const newsWords = await getNewsWords('bam', { normalize: removeTones });

  saveDictionary({
    dictionary,
    file: [...words, ...withoutMissingHooks(newsWords, words)].join('\n'),
    isWantedWord: (word) => isPlayableWord(word) && BAMBARA_WORD.test(word),
  });
}

function withoutMissingHooks(words, correctWords) {
  const wordsWithHooks = [...words, ...correctWords].filter((word) => removeHooks(word) !== word);
  const misspelledWords = new Set(wordsWithHooks.map(removeHooks));
  return words.filter((word) => !misspelledWords.has(word));
}

function removeHooks(word) {
  return word.replace(LETTER_WITH_HOOK, (letter) => PLAIN_LETTERS[letter]);
}

function removeTones(word) {
  return removeMarks(word, TONE_MARKS);
}

// Other affixes can be attached to almost any word, so most of the words they make are not in use.
function isWantedAffix({ add, flag }) {
  return add === PLURAL_SUFFIX || (flag === VERB_FLAG && VERB_SUFFIXES.has(add));
}
