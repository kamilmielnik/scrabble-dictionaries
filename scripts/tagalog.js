const { getBibleWords } = require('./corpora');
const { getText, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const PINOY_DICTIONARY_URL =
  'https://raw.githubusercontent.com/raymelon/tagalog-dictionary-scraper/37b6c0befd023b93dc8b7eee4a866ae6d21a0f14/tagalog_dict.txt';
const DIKSIYONARYO_URL =
  'https://raw.githubusercontent.com/palaganaskurl/diksiyonaryo-ph-scraper/96023945607856a1f08f3b46a8828d81bc738f74/words/tagalog-words-decoded.json';
const ABBREVIATION = 'daglat';
// Words with an origin like "[ Ing ]" have the same spelling as in the other language. Adapted ones have more details,
// e.g. "[ Ing hold up ]". These are the languages of words that are common in Tagalog: Chinese, Spanish and Old Tagalog.
const UNADAPTED_ORIGIN = /^\[\s*(\S+)\s*\]$/;
const COMMON_ORIGINS = new Set(['Chi', 'Esp', 'ST', 'Tag', 'Tsi']);
const NATIVE_LETTERS = /^[abdeghiklmnoprstuwy]+$/;
const LETTERS = /^[a-zñ]+$/;
// Grave, acute and circumflex. They are written only in dictionaries.
const STRESS_MARKS = ['\u0300', '\u0301', '\u0302'];
// "At" and "ay" are attached to other words, e.g. "isa't".
const CONTRACTION = /[\p{L}\p{M}]+['’][\p{L}\p{M}]+/gu;

module.exports = {
  'tagalog/dictionaries-texts.txt': updateDictionariesTexts,
};

async function updateDictionariesTexts(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      async () => (await getText(PINOY_DICTIONARY_URL)).split(/\r?\n/).filter(isCommonNoun),
      getDiksiyonaryoWords,
      () =>
        getWiktionaryWords({
          language: 'Tagalog',
          ignoredMarks: STRESS_MARKS,
          otherEditions: [
            { edition: 'fr', language: 'Tagalog' },
            { edition: 'pl', language: 'język tagalski' },
          ],
        }),
      () => getBibleWords('tgl-tglulb', { normalize: (text) => text.replace(CONTRACTION, ' ') }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

// Chemical elements are capitalized like proper nouns. Other capitalized words are also in the other sources.
function isCommonNoun(word) {
  return word === word.toLowerCase() || word.endsWith('yum');
}

async function getDiksiyonaryoWords() {
  const entries = JSON.parse(await getText(DIKSIYONARYO_URL));
  return Object.keys(entries).filter((word) => word === word.toLowerCase() && isTagalog(word, entries[word]));
}

function isTagalog(word, { etymology, part_of_speech: partOfSpeech }) {
  const [, origin] = etymology.trim().match(UNADAPTED_ORIGIN) ?? [];
  const hasCommonOrigin = origin ? COMMON_ORIGINS.has(origin) : NATIVE_LETTERS.test(word);
  return partOfSpeech !== ABBREVIATION && hasCommonOrigin;
}
