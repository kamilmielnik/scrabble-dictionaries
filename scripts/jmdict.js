const { readCompressedLines } = require('./lib');

const URL = 'https://www.edrdg.org/pub/Nihongo/JMdict_e.gz';
const READING = /<reb>(.+)<\/reb>/;
const READING_INFO = /<re_inf>&(.+);<\/re_inf>/;
const SENSE = '<sense>';
const MISCELLANEOUS_INFO = /<misc>&(.+);<\/misc>/;
const PART_OF_SPEECH = /<pos>&(.+);<\/pos>/;
const KATAKANA = /[\u30a1-\u30f6]/g;
const KATAKANA_OFFSET = 0x60;

// Irregular, search-only.
const UNWANTED_READINGS = new Set(['ik', 'sk']);

// Counters, expressions, prefixes, suffixes.
const UNWANTED_PARTS_OF_SPEECH = new Set(['ctr', 'exp', 'n-pref', 'n-suf', 'pref', 'suf']);

const NAME_TYPES = new Set([
  'char',
  'company',
  'dei',
  'doc',
  'ev',
  'fict',
  'given',
  'group',
  'organization',
  'person',
  'place',
  'product',
  'serv',
  'ship',
  'surname',
  'unclass',
  'work',
]);

module.exports = {
  getJapaneseWords,
};

// Returns readings of words in hiragana.
async function getJapaneseWords() {
  const words = [];
  let entry = createEntry();

  await readCompressedLines({
    url: URL,
    command: 'gzip',
    onLine: (line) => {
      const reading = line.match(READING)?.[1];
      const readingInfo = line.match(READING_INFO)?.[1];
      const partOfSpeech = line.match(PART_OF_SPEECH)?.[1];
      const miscellaneousInfo = line.match(MISCELLANEOUS_INFO)?.[1];

      if (reading) {
        entry.readings.push(reading);
      } else if (UNWANTED_READINGS.has(readingInfo)) {
        entry.readings.pop();
      } else if (partOfSpeech) {
        entry.partsOfSpeech.push(partOfSpeech);
      } else if (line === SENSE) {
        entry.senses.push({ isName: false });
      } else if (NAME_TYPES.has(miscellaneousInfo)) {
        entry.senses.at(-1).isName = true;
      } else if (line === '</entry>') {
        if (isWantedEntry(entry)) {
          words.push(...entry.readings.map(toHiragana));
        }

        entry = createEntry();
      }
    },
  });

  return words;
}

function createEntry() {
  return { partsOfSpeech: [], readings: [], senses: [] };
}

function isWantedEntry({ partsOfSpeech, senses }) {
  return partsOfSpeech.some((pos) => !UNWANTED_PARTS_OF_SPEECH.has(pos)) && senses.some(({ isName }) => !isName);
}

function toHiragana(reading) {
  return reading.replace(KATAKANA, (character) => String.fromCharCode(character.charCodeAt(0) - KATAKANA_OFFSET));
}
