const { getText, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord, removeMarks } = require('./words');

const TREEBANK_URL =
  'https://raw.githubusercontent.com/UniversalDependencies/UD_Old_Church_Slavonic-PROIEL/33c0e6d1baf6cf29beb8a38e8946ae3d6c08f86b';
const TREEBANK_FILES = ['cu_proiel-ud-train.conllu', 'cu_proiel-ud-dev.conllu', 'cu_proiel-ud-test.conllu'];
const PROPER_NOUN = 'PROPN';
// Breathings and other marks above letters, which do not change words.
const MARKS = Array.from('\u0300\u0308\u0311\u0351\u0357\u0484\u0485\u0486\u0487');
// Letters that some of the manuscripts use instead of the standard ones.
const SPELLING_VARIANTS = [
  // Except for prefixes, e.g. in "отъиметъ".
  [/(?<!^(?:от|под|прѣд))ъ[иіїꙇ]|ы/g, 'ꙑ'],
  [/[іїꙇ]/g, 'и'],
  [/[ѹꙋ]/g, 'оу'],
  [/ꙙ/g, 'ѧ'],
  [/(?<=[бвгджзкмпстфхцчшщ])ѩ/g, 'ѧ'],
  [/[ѡѻ]/g, 'о'],
  [/ѿ/g, 'отъ'],
  [/є/g, 'е'],
];
const LETTERS = /^[абвгджзийклмнопрстуфхцчшщъьюѣѥѧѩѫѭѯѱѳѵѕꙃꙑꙗе]+$/;

module.exports = {
  'old-church-slavonic/wiktionary-proiel.txt': updateWiktionaryProiel,
};

async function updateWiktionaryProiel(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [getStandardWiktionaryWords, getTreebankWords],
    isWantedWord: (word) => isPlayableWord(word) && LETTERS.test(word),
  });
}

async function getStandardWiktionaryWords() {
  const words = await getWiktionaryWords({
    language: 'Old Church Slavonic',
    otherEditions: [{ edition: 'fr', language: 'Vieux slave' }],
    script: 'Cyrillic',
  });
  return words.map(standardizeSpelling);
}

// The PROIEL treebank has texts of manuscripts from the 10th and 11th centuries, with every word described.
async function getTreebankWords() {
  const words = [];

  for (const filename of TREEBANK_FILES) {
    for (const line of (await getText(`${TREEBANK_URL}/${filename}`)).split('\n')) {
      const [, form = '', , partOfSpeech] = line.split('\t');

      if (partOfSpeech !== PROPER_NOUN && form === form.toLowerCase()) {
        words.push(standardizeSpelling(form));
      }
    }
  }

  return words;
}

function standardizeSpelling(form) {
  return SPELLING_VARIANTS.reduce(
    (word, [variant, standard]) => word.replace(variant, standard),
    removeMarks(form, MARKS),
  );
}
