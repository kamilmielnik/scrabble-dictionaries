const { getHunspellWords } = require('./hunspell');
const { getText, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord, removeMarks } = require('./words');

const RAKIBOLANA_URL =
  'https://raw.githubusercontent.com/ham28/Rakibolana/a464403720b1d659c936060a7547612ea63b3222/data';
// The Malagasy alphabet does not have the other letters.
const INITIALS = Array.from('abdefghijklmnoprstvz');
const LETTERS = /^[abdefghijklmnoprstvyz]+$/;
const HEADWORD = /^"?([\p{L}\p{M}]+)[,: "(]/u;
// Grave, acute, circumflex and diaeresis. They only show pronunciation and are ignored in the game.
const MARKS = ['\u0300', '\u0301', '\u0302', '\u0308'];

module.exports = {
  'malagasy/rakibolana-hunspell.txt': updateRakibolanaHunspell,
};

async function updateRakibolanaHunspell(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      getRakibolanaWords,
      () =>
        getHunspellWords({
          url: 'https://addons.mozilla.org/firefox/downloads/file/4270310/malagasy_spell_checker-0.3.3resigned1.xpi',
          encoding: 'latin1',
          getWord: withoutMarks,
        }),
      async () =>
        (
          await getWiktionaryWords({
            language: 'Malagasy',
            otherEditions: [
              { edition: 'fr', language: 'Malgache' },
              { edition: 'pl', language: 'język malgaski' },
              { edition: 'ru', language: 'Малагасийский' },
            ],
          })
        ).map(withoutMarks),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

// Rakibolana is a Malagasy monolingual dictionary, split into files by the first letter. All headwords are capitalized.
async function getRakibolanaWords() {
  const words = [];

  for (const initial of INITIALS) {
    const file = await getText(`${RAKIBOLANA_URL}/${initial}.csv`);
    words.push(...file.split('\n').flatMap((line) => line.match(HEADWORD)?.[1] ?? []));
  }

  return words.map((word) => withoutMarks(word.toLowerCase()));
}

function withoutMarks(word) {
  return removeMarks(word, MARKS);
}
