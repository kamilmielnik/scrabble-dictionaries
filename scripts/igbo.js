const { getBibleWords, getNewsWords } = require('./corpora');
const { getText, saveDictionary } = require('./lib');
const { isPlayableWord, removeMarks } = require('./words');

const DICTIONARIES_URL =
  'https://raw.githubusercontent.com/nkowaokwu/igbo_api/ba7f1f365e7bb6e923af02faefd301404519f544/src/dictionaries/ig-en';

const TONE_MARKS = ['\u0300', '\u0301', '\u0302', '\u0304', '\u030c'];
const DOTS = ['\u0307', '\u0323'];
const DOTTED_LETTERS = /[ịṅọụ]/g;
const APOSTROPHES = /['’‘ʼ]/;
const PHRASE = /^[\p{Ll}\p{M}\s'’‘ʼ-]+$/u;
// "C" is only a part of "ch". Foreign words are left out when they have sounds that Igbo does not have.
const IGBO_WORD = /^(?!.*(?:c(?!h)|th))[abcdefghijklmnoprstuvwyzịṅọụ]+$/;
const NATIVE_ENDING = /[aeiouịọụm]$/;

module.exports = {
  'igbo/igbo-api-texts.txt': updateIgboApiTexts,
};

async function updateIgboApiTexts(dictionary) {
  const bibleWords = await getBibleWords('ibo-ibo', {
    normalize: (text) => normalize(text).replaceAll('-', ' '),
  });
  const edited = [...(await getHeadwords()), ...(await getCommonWords()), ...bibleWords.flatMap(splitPhrase)].filter(
    isWanted,
  );
  const newsWords = (await getNewsWords('ibo', { normalize })).filter(
    (word) => isWanted(word) && NATIVE_ENDING.test(word),
  );
  const words = [...edited, ...withoutMissingDots(newsWords, edited)];

  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: isWanted });
}

// Many words are given only as parts of phrases. Keys with other characters have remarks in English.
async function getHeadwords() {
  const entries = JSON.parse(await getText(`${DICTIONARIES_URL}/ig-en.json`));
  const variants = Object.values(entries)
    .flat()
    .flatMap(({ stems, variations }) => [...(stems ?? []), ...(variations ?? [])]);

  return [...Object.keys(entries), ...variants]
    .map(normalize)
    .filter((phrase) => PHRASE.test(phrase))
    .flatMap(splitPhrase)
    .filter((word) => NATIVE_ENDING.test(word));
}

// Some of the words are not translated from English.
async function getCommonWords() {
  const entries = JSON.parse(await getText(`${DICTIONARIES_URL}/ig-en_1000_common.json`));

  return Object.entries(entries)
    .filter(([phrase, meanings]) => !meanings.some(({ definitions }) => definitions.includes(phrase)))
    .map(([phrase]) => normalize(phrase))
    .filter((phrase) => PHRASE.test(phrase))
    .flatMap(splitPhrase);
}

// Journalists often skip dots, e.g. they write "ahu" instead of "ahụ".
function withoutMissingDots(words, correctWords) {
  const dotCounts = new Map();

  for (const word of correctWords) {
    const key = removeMarks(word, DOTS);
    dotCounts.set(key, Math.max(dotCounts.get(key) ?? 0, countDots(word)));
  }

  return words.filter((word) => countDots(word) > (dotCounts.get(removeMarks(word, DOTS)) ?? -1));
}

function countDots(word) {
  return word.match(DOTTED_LETTERS)?.length ?? 0;
}

// Vowels can be dropped before an apostrophe, e.g. in "n'ụlọ", so only the last part is a whole word.
function splitPhrase(phrase) {
  return phrase
    .split(/[\s-]+/)
    .map((word) => word.split(APOSTROPHES).at(-1))
    .filter(Boolean);
}

// Tones are not written on the tiles. "Ŋ" and "ñ" are other ways to write "ṅ".
function normalize(text) {
  return removeMarks(text, TONE_MARKS).replace(/[ŋñ]/g, 'ṅ');
}

function isWanted(word) {
  return isPlayableWord(word) && IGBO_WORD.test(word);
}
