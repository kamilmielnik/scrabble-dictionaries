const { getText, saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

const SOURCE_URL =
  'https://raw.githubusercontent.com/tirea/fwew/dc0d28cb257ae8f4d023cfedf5c4ca6d8f1f19d0/.fwew/dictionary.txt';
const LANGUAGE = 'en';
const PROPER_NOUN = 'prop.n.';
const NOUN = /\bn\./;
const TRANSITIVE_VERB = /\bvtrm?\./;

// Verbs are inflected with infixes. The dictionary marks their positions, e.g. "t<0><1>ar<2>on".
const INFIX_POSITION = /<\d>/g;
const FIRST_INFIXES = ['eyk', 'äp'];
const SECOND_INFIXES = [
  // Tenses and aspects.
  ['am', 'ay', 'er', 'ol', 'ìm', 'ìy'],
  ['alm', 'aly', 'arm', 'ary', 'ìlm', 'ìly', 'ìrm', 'ìry'],
  // Moods and the active participle.
  ['ilv', 'imv', 'irv', 'iv', 'us'],
].flat();
const PASSIVE_PARTICIPLE_INFIX = 'awn';
// Infixes merge with the same sound that follows them, e.g. "ol" and "ll" in "poltxe".
const MERGED_SOUNDS = [
  [/olll/g, 'ol'],
  [/errr/g, 'er'],
];

const VOWEL_ENDING = /(?:[aeiouäì])$/;
const DIPHTHONG_ENDING = /(?:aw|ay|ew|ey)$/;
const SYLLABIC_CONSONANT_ENDING = /(?:ll|rr)$/;
const IA_ENDING = /ia$/;
const ROUNDED_VOWEL_ENDING = /[ou]$/;

module.exports = {
  'navi/fwew.txt': updateFwew,
};

async function updateFwew(dictionary) {
  const file = await getText(SOURCE_URL);
  const words = file
    .split('\n')
    .map((line) => line.split('\t'))
    .filter(([, language, , , , partOfSpeech]) => language === LANGUAGE && partOfSpeech !== PROPER_NOUN)
    .filter(([, , word]) => word === word.toLowerCase())
    .flatMap(([, , word, , infixes, partOfSpeech]) => [
      word,
      ...inflectVerb(infixes, partOfSpeech),
      ...(NOUN.test(partOfSpeech) ? inflectNoun(word) : []),
    ]);

  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word, "'") });
}

function inflectVerb(infixes, partOfSpeech) {
  if (!infixes.includes('<1>')) {
    return [];
  }

  const secondInfixes = TRANSITIVE_VERB.test(partOfSpeech)
    ? [...SECOND_INFIXES, PASSIVE_PARTICIPLE_INFIX]
    : SECOND_INFIXES;

  return [
    ...FIRST_INFIXES.map((infix) => insertInfix(infixes, '<0>', infix)),
    ...secondInfixes.map((infix) => insertInfix(infixes, '<1>', infix)),
  ];
}

function insertInfix(infixes, position, infix) {
  const word = infixes.replace(position, infix).replace(INFIX_POSITION, '');
  return MERGED_SOUNDS.reduce((result, [sounds, mergedSound]) => result.replace(sounds, mergedSound), word);
}

// Endings of the agentive, patientive, dative, genitive and topical cases. The genitive of "soaia" is "soaiä".
function inflectNoun(word) {
  return getCaseEndings(word).map((ending) => {
    return IA_ENDING.test(word) && ending === 'yä' ? word.replace(IA_ENDING, 'iä') : word + ending;
  });
}

function getCaseEndings(word) {
  if (DIPHTHONG_ENDING.test(word)) {
    return ['ìl', 'ti', 'ur', 'ä', 'ri'];
  }

  if (SYLLABIC_CONSONANT_ENDING.test(word) || !VOWEL_ENDING.test(word)) {
    return ['ìl', 'it', 'ti', 'ur', 'ä', 'ìri'];
  }

  return ['l', 't', 'ti', 'r', 'ru', ROUNDED_VOWEL_ENDING.test(word) ? 'ä' : 'yä', 'ri'];
}
