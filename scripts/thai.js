const { updateTextDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

const LETTER_WITH_MARKS = /^\p{L}\p{M}+$/u;
// Letters that are no longer used and the abbreviation sign.
const UNWANTED_CHARACTERS = /[ฃฅฯ]/;

const SOURCE_URL =
  'https://raw.githubusercontent.com/PyThaiNLP/pythainlp/47b12eff7c8fb7e807230e69534e00ff723df779/pythainlp/corpus';

module.exports = {
  'thai/royal-institute.txt': updateRoyalInstitute,
};

async function updateRoyalInstitute(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: `${SOURCE_URL}/orst_words_th.txt`,
    isWantedWord,
  });
}

// Marks have their own tiles, so a single letter with a mark is a word, e.g. "ดี".
function isWantedWord(word) {
  return (isPlayableWord(word) || LETTER_WITH_MARKS.test(word)) && !UNWANTED_CHARACTERS.test(word);
}
