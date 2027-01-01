const { readCompressedLines } = require('./lib');
const { hasVowel, isPlayableWord, isRomanNumeral } = require('./words');

const LETTERS = /^[a-zčćđšž]+$/;
const PROPER_NOUN = 'Np';
const ABBREVIATION = 'Y';
const PUNCTUATION = 'Z';
const RESIDUAL = 'X';

module.exports = {
  getInflectionalLexiconWords,
};

// hrLex and srLex list one form per line: form, lemma, morphosyntactic description and more. Some forms have tone marks.
async function getInflectionalLexiconWords(url) {
  const words = new Set();

  await readCompressedLines({
    url,
    command: 'gzip',
    onLine: (line) => {
      const [form, , description] = line.split('\t');

      if (isWantedDescription(description) && isWantedForm(form)) {
        words.add(form);
      }
    },
  });

  return Array.from(words);
}

function isWantedForm(form) {
  return LETTERS.test(form) && isPlayableWord(form) && hasVowel(form, 'r') && !isRomanNumeral(form);
}

function isWantedDescription(description = PUNCTUATION) {
  return ![ABBREVIATION, PROPER_NOUN, PUNCTUATION, RESIDUAL].some((prefix) => description.startsWith(prefix));
}
