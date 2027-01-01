const { getText, updateMergedDictionary, updateTextDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord } = require('./words');

const LETTER_WITH_MARKS = /^\p{L}\p{M}+$/u;
// Letters that are no longer used and the abbreviation sign.
const UNWANTED_CHARACTERS = /[ฃฅฯ]/;

// Abbreviations and obsolete, incorrect or nonstandard spellings.
const UNWANTED_GLOSS =
  /^(?:อักษรย่อ|คำย่อ|รูปเลิกใช้|รูปล้าสมัย|รูปโบราณ|รูปสะกดผิด|รูปสะกดเลิกใช้|รูปเจตนาสะกดผิด|การสะกดไม่มาตรฐาน)ของ/;

const SOURCE_URL =
  'https://raw.githubusercontent.com/PyThaiNLP/pythainlp/47b12eff7c8fb7e807230e69534e00ff723df779/pythainlp/corpus';

module.exports = {
  'thai/royal-institute.txt': updateRoyalInstitute,
  'thai/pythainlp-wiktionary.txt': updatePyThaiNlpWiktionary,
};

async function updateRoyalInstitute(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: `${SOURCE_URL}/orst_words_th.txt`,
    isWantedWord,
  });
}

async function updatePyThaiNlpWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      async () => (await getText(`${SOURCE_URL}/words_th.txt`)).split(/\r?\n/),
      () =>
        getWiktionaryWords({
          language: 'Thai',
          otherEditions: [
            { edition: 'th', language: 'ไทย', isWantedEntry: isCurrentWord, isWantedForm: isAbstractNoun },
          ],
          script: 'Thai',
        }),
    ],
    isWantedWord,
  });
}

function isCurrentWord({ senses = [] }) {
  return senses.length === 0 || !senses.every(({ glosses = [] }) => UNWANTED_GLOSS.test(glosses[0]));
}

// Other forms have no tags and most of them are obsolete spellings.
function isAbstractNoun({ tags = [] }) {
  return tags.includes('abstract-noun') || tags.includes('noun-from-adj');
}

// Marks have their own tiles, so a single letter with a mark is a word, e.g. "ดี".
function isWantedWord(word) {
  return (isPlayableWord(word) || LETTER_WITH_MARKS.test(word)) && !UNWANTED_CHARACTERS.test(word);
}
