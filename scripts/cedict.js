const { readCompressedLines } = require('./lib');

const DICTIONARY_URL = 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz';
const ENTRY = /^[^#\s]\S* \S+ \[([^\]]+)\]/;
const TONE = /[1-5]$/;

module.exports = {
  getChineseWords,
};

// Returns pronunciations of words as lists of pinyin syllables, without tones.
async function getChineseWords() {
  const entries = await getEntries();
  return entries.filter(({ isProperNoun }) => !isProperNoun).map(({ syllables }) => syllables);
}

// Every line has the traditional and simplified spelling and pinyin, which is capitalized in proper nouns.
async function getEntries() {
  const entries = [];

  await readCompressedLines({
    url: DICTIONARY_URL,
    command: 'gzip',
    onLine: (line) => {
      const [, pinyin] = line.match(ENTRY) ?? [];

      if (pinyin) {
        entries.push({
          isProperNoun: pinyin !== pinyin.toLowerCase(),
          syllables: pinyin.split(' ').map((syllable) => syllable.replace(TONE, '').replace('u:', 'ü')),
        });
      }
    },
  });

  return entries;
}
