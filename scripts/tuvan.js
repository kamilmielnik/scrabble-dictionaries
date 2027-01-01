const { getText, updateMergedDictionary } = require('./lib');
const { getUnimorphWords } = require('./unimorph');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const UNIMORPH_URL = 'https://raw.githubusercontent.com/unimorph/tyv/4d3cb701d6b47bdd9539b34b0602a7b53c9a0aa9/tyv';
const APERTIUM_URL =
  'https://raw.githubusercontent.com/apertium/apertium-tyv/038f7176dc64284bd3e28d17caebe347290008d7/apertium-tyv.tyv.lexc';
// Every line has a word, its stem and the name of a group of endings. The groups of names start with "NP".
const APERTIUM_ENTRY = /^([а-яёңөү]+):\S+\s+(?!NP|NUM-ROMAN|GUESS)[A-Z\d-]+\s*;/gm;
// The ending is attached to converbs, e.g. "болуптур" is "болуп" and "тур".
const PERFECT_ENDING = /(?<=п)т[ыиуү]р$/;
const LETTERS = /^[а-яёңөү]+$/;

module.exports = {
  'tuvan/unimorph-apertium-wiktionary.txt': updateUnimorphApertiumWiktionary,
};

async function updateUnimorphApertiumWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      async () => (await getUnimorphWords(UNIMORPH_URL)).flatMap((word) => [word, word.replace(PERFECT_ENDING, '')]),
      getApertiumWords,
      () =>
        getWiktionaryWords({
          language: 'Tuvan',
          otherEditions: [{ edition: 'ru', language: 'Тувинский' }],
          script: 'Cyrillic',
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word, 'өү') && LETTERS.test(word),
  });
}

async function getApertiumWords() {
  const file = await getText(APERTIUM_URL);
  return Array.from(file.matchAll(APERTIUM_ENTRY), ([, word]) => word);
}
