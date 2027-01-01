const { getText, updateMergedDictionary } = require('./lib');
const { getUnimorphWords } = require('./unimorph');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord, removeMarks } = require('./words');

const UNIMORPH_URL = 'https://raw.githubusercontent.com/unimorph/ang/825a9e35208fd8fcbc340bd8129d69012386e048/ang';
const BOSWORTH_TOLLER_URL =
  'https://raw.githubusercontent.com/loco-lab/OEDict/f2be366e8227fcda19c997ad136623eca1f17bae/oe_bt.csv';
// Acute, macron, breve and dot above. Editors write them to show pronunciation, e.g. "ċēosan".
const MARKS = ['\u0301', '\u0304', '\u0306', '\u0307'];
const LETTERS = /^[a-zæðœþ]+$/;

module.exports = {
  'anglo-saxon/wiktionary-bosworth-toller.txt': updateWiktionaryBosworthToller,
};

async function updateWiktionaryBosworthToller(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () => getWiktionaryWords({ language: 'Old English', ignoredMarks: MARKS }),
      async () => (await getUnimorphWords(UNIMORPH_URL)).map((word) => removeMarks(word, MARKS)),
      getBosworthTollerWords,
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

// Every line has an identifier, a definition and a headword, which can have a few spellings. Hyphens show how words are divided into parts.
async function getBosworthTollerWords() {
  const file = await getText(BOSWORTH_TOLLER_URL);
  return file
    .split(/\r?\n/)
    .flatMap((line) => line.split('@').at(-1).split(','))
    .map((headword) => headword.trim())
    .filter((headword) => headword === headword.toLowerCase() && !headword.startsWith('-') && !headword.endsWith('-'))
    .map((headword) => removeMarks(headword.replaceAll('-', ''), MARKS));
}
