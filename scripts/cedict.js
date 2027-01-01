const { getText, readCompressedLines } = require('./lib');
const { removeMarks } = require('./words');

const DICTIONARY_URL = 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz';
const ENTRY = /^([^#\s]\S*) (\S+) \[([^\]]+)\]/;
const TONE = /[1-5]$/;

const PHRASES_URL =
  'https://raw.githubusercontent.com/mozillazg/phrase-pinyin-data/99b9fa87503f6598c94dd7c083c170b71675410b/large_pinyin.txt';
const PHRASE = /^(\p{Script=Han}{2,4}): (.+)$/u;
// It makes adverbs, so it is mostly in parts of sentences.
const ADVERB_PARTICLE = '地';
const TONE_MARKS = ['\u0300', '\u0301', '\u0304', '\u030c'];

module.exports = {
  getChineseWords,
  getChineseWordsAndPhrases,
};

// Returns pronunciations of words as lists of pinyin syllables, without tones.
async function getChineseWords() {
  const entries = await getEntries();
  return entries.filter(({ isProperNoun }) => !isProperNoun).map(({ syllables }) => syllables);
}

// The list of phrases has also literary words and idioms. It does not tell proper nouns from other words.
async function getChineseWordsAndPhrases() {
  const entries = await getEntries();
  const words = entries.filter(({ isProperNoun }) => !isProperNoun);
  const properNouns = new Set(entries.filter(({ isProperNoun }) => isProperNoun).flatMap(({ spellings }) => spellings));
  words.flatMap(({ spellings }) => spellings).forEach((spelling) => properNouns.delete(spelling));

  const phrases = (await getText(PHRASES_URL))
    .split(/\r?\n/)
    .flatMap((line) => {
      const [, spelling, pinyin] = line.match(PHRASE) ?? [];
      return spelling ? [{ spelling, pinyin }] : [];
    })
    .filter(({ spelling }) => !spelling.includes(ADVERB_PARTICLE) && !properNouns.has(spelling))
    .map(({ pinyin }) => removeMarks(pinyin.trim(), TONE_MARKS).split(/\s+/));

  return [...words.map(({ syllables }) => syllables), ...phrases];
}

// Every line has the traditional and simplified spelling and pinyin, which is capitalized in proper nouns.
async function getEntries() {
  const entries = [];

  await readCompressedLines({
    url: DICTIONARY_URL,
    command: 'gzip',
    onLine: (line) => {
      const [, traditional, simplified, pinyin] = line.match(ENTRY) ?? [];

      if (pinyin) {
        entries.push({
          isProperNoun: pinyin !== pinyin.toLowerCase(),
          spellings: [traditional, simplified],
          syllables: pinyin.split(' ').map((syllable) => syllable.replace(TONE, '').replace('u:', 'ü')),
        });
      }
    },
  });

  return entries;
}
