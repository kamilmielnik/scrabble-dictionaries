const { getText } = require('./lib');

const BIBLES_URL = 'https://raw.githubusercontent.com/BibleNLP/ebible/2bde52b4c2cfd7056cf4ed07c48969647df79744/corpus';
const NEWS_URL =
  'https://raw.githubusercontent.com/masakhane-io/masakhane-ner/ba5843cd08aa491d5f96a5e809e71eb9ec461391/MasakhaNER2.0/data';
const SUBTITLES_URL =
  'https://raw.githubusercontent.com/hermitdave/FrequencyWords/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018';
const NEWS_FILES = ['train.txt', 'dev.txt', 'test.txt'];
// Rare words in news are often misspelled.
const MIN_NEWS_OCCURRENCES = 5;

module.exports = {
  getBibleWords,
  getNewsWords,
  getSubtitleWords,
};

// Bibles are carefully edited, so they are a good source of inflected forms. Words with capital letters are left out,
// because most of them are proper nouns.
async function getBibleWords(translation, { extraLetters = '', minOccurrences = 1, normalize = keepText } = {}) {
  const text = normalize(await getText(`${BIBLES_URL}/${translation}.txt`));
  const letter = `[\\p{L}\\p{M}${extraLetters}]`;
  // Parts of words with hyphens are not always words.
  const words = text.match(new RegExp(`(?<!${letter}|${letter}-)${letter}+(?!${letter}|-${letter})`, 'gu'));
  return getCommonWords(words, minOccurrences);
}

// MasakhaNER has news articles in African languages. Every line has a word and its label. "O" means "not a name".
async function getNewsWords(language, { minOccurrences = MIN_NEWS_OCCURRENCES, normalize = keepText } = {}) {
  const words = [];

  for (const filename of NEWS_FILES) {
    for (const line of (await getText(`${NEWS_URL}/${language}/${filename}`)).split('\n')) {
      const [word, label] = line.split(' ');

      if (label === 'O') {
        words.push(normalize(word));
      }
    }
  }

  return getCommonWords(words, minOccurrences);
}

// Subtitles have many misspelled words, names and foreign words, so they can be used only to choose from correct words,
// e.g. when a spell checker accepts too many of them. Every line has a word and the number of its occurrences.
async function getSubtitleWords(language) {
  const file = await getText(`${SUBTITLES_URL}/${language}/${language}_full.txt`);
  return new Set(file.split('\n').map((line) => line.split(' ')[0].normalize('NFC')));
}

function getCommonWords(words, minOccurrences) {
  const occurrences = new Map();

  for (const word of words) {
    occurrences.set(word, (occurrences.get(word) ?? 0) + 1);
  }

  return Array.from(occurrences.keys()).filter((word) => {
    return occurrences.get(word) >= minOccurrences && word === word.toLowerCase();
  });
}

function keepText(text) {
  return text;
}
