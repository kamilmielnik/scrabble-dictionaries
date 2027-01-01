const fs = require('fs');
const path = require('path');
const { getText, saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

const ENGLISH_DICTIONARY = path.join(__dirname, '..', 'english', 'csw24.txt');
const SOURCE_URL =
  'https://raw.githubusercontent.com/open-dict-data/ipa-dict/972cd67dd5f96bc5660e28070cde26e3928abcd7/data/en_US.txt';
const STRESS_MARKS = /[ˈˌ]/g;
const SIBILANT = /[szʃʒ]$/;
const VOICELESS = /[pfθtkʃs]$/;
const ALVEOLAR_STOP = /[td]$/;
// Verbs like "cub" double the consonant, so "cubing" comes from "cube".
const SILENT_E = /^[^aeiou]*(?:qu)?[aeiouy][b-df-hj-np-tvz]$/;
const DOUBLED_CONSONANT = /([b-df-hj-np-tv-z])\1$/;

module.exports = {
  'ipa-english/ipa-dict.txt': updateIpaDict,
};

// The source has many proper nouns, so only pronunciations of words from an English dictionary are used.
async function updateIpaDict(dictionary) {
  const englishWords = new Set(fs.readFileSync(ENGLISH_DICTIONARY, 'utf8').split('\n'));
  const pronunciations = await getPronunciations();
  const words = [];

  for (const word of englishWords) {
    words.push(...(pronunciations.get(word) ?? getInflectedPronunciations(word, englishWords, pronunciations)));
  }

  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}

async function getPronunciations() {
  const file = await getText(SOURCE_URL);
  const lines = file.split('\n').map((line) => line.split('\t'));
  return new Map(
    lines
      .filter(([, pronunciations]) => pronunciations)
      .map(([word, pronunciations]) => [word, pronunciations.split(',').map(getWord)]),
  );
}

// "ɫ" is a variant of "l" and has no tile. Neither does "ɝ", which sounds the same as "əɹ".
function getWord(pronunciation) {
  return pronunciation.trim().replaceAll('/', '').replace(STRESS_MARKS, '').replaceAll('ɫ', 'l').replaceAll('ɝ', 'əɹ');
}

// The source does not have many of the regular plurals and verb forms, but they are always pronounced the same way.
function getInflectedPronunciations(word, englishWords, pronunciations) {
  const { addEnding, baseWords } = getInflection(word);
  const baseWord = baseWords.find((candidate) => englishWords.has(candidate) && pronunciations.has(candidate));
  return baseWord ? pronunciations.get(baseWord).map(addEnding) : [];
}

function getInflection(word) {
  if (word.endsWith('ing')) {
    return { addEnding: (pronunciation) => `${pronunciation}ɪŋ`, baseWords: getBaseWords(word.slice(0, -3)) };
  }

  if (word.endsWith('ed')) {
    return { addEnding: addPastEnding, baseWords: getBaseWords(word.slice(0, -2)) };
  }

  if (word.endsWith('s') && !word.endsWith('ss')) {
    return { addEnding: addPluralEnding, baseWords: [word.slice(0, -1), ...getBaseWords(word.replace(/e?s$/, ''))] };
  }

  return { addEnding: undefined, baseWords: [] };
}

// Endings change the spelling of words, e.g. in "making", "stopped" and "tries".
function getBaseWords(stem) {
  return [
    ...(SILENT_E.test(stem) ? [`${stem}e`, stem] : [stem, `${stem}e`]),
    ...(stem.endsWith('i') ? [`${stem.slice(0, -1)}y`] : []),
    ...(DOUBLED_CONSONANT.test(stem) ? [stem.slice(0, -1)] : []),
  ];
}

function addPastEnding(pronunciation) {
  if (ALVEOLAR_STOP.test(pronunciation)) {
    return `${pronunciation}ɪd`;
  }

  return pronunciation + (VOICELESS.test(pronunciation) ? 't' : 'd');
}

function addPluralEnding(pronunciation) {
  if (SIBILANT.test(pronunciation)) {
    return `${pronunciation}ɪz`;
  }

  return pronunciation + (VOICELESS.test(pronunciation) ? 's' : 'z');
}
