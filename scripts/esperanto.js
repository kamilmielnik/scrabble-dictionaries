const { getBibleWords, getSubtitleWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const SOURCE_URL =
  'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/eo/index';
const PREFIXES = ['al', 'de', 'dis', 'ek', 'el', 'en', 'for', 'ge', 'mal', 're'];

const LETTERS = /^[abcĉdefgĝhĥijĵklmnoprsŝtuŭvz]+$/;
const H_SYSTEM = /[cghjs]h/g;
const U_WITHOUT_BREVE = /(?<=[ae])u/g;
const CIRCUMFLEXES = { ch: 'ĉ', gh: 'ĝ', hh: 'ĥ', jh: 'ĵ', sh: 'ŝ' };

module.exports = {
  'esperanto/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      getCommonWords,
      getAttestedWords,
      () => getBibleWords('epo-epo'),
      async () =>
        withoutMissingDiacritics(
          await getWiktionaryWords({
            language: 'Esperanto',
            otherEditions: [
              { edition: 'fr', language: 'Espéranto', isWantedEntry: isWholeWord },
              { edition: 'pl', language: 'esperanto' },
              { edition: 'ru', hasForms: false, language: 'Эсперанто' },
              { edition: 'tr', language: 'Esperanto dili' },
            ],
          }),
        ),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

// Other prefixes, e.g. numbers, can be attached to almost any word. All of the words would take over 100 MB.
function getCommonWords() {
  return getHunspellWords({
    url: SOURCE_URL,
    isWantedAffix: ({ type, add }) => type !== 'PFX' || PREFIXES.includes(add),
  });
}

// Words with any of the prefixes, if they are known to be used.
async function getAttestedWords() {
  const attestedWords = await getSubtitleWords('eo');
  return getHunspellWords({ url: SOURCE_URL, attestedWords });
}

// Forms of "esti" are sometimes shortened to their endings, e.g. "as" instead of "estas".
function isWholeWord({ senses = [] }) {
  return !senses.some(({ tags = [] }) => tags.includes('ellipsis'));
}

// Letters with diacritics used to be typed without them, e.g. "shtalo" instead of "ŝtalo" and "adiaua" instead of "adiaŭa".
function withoutMissingDiacritics(words) {
  const allWords = new Set(words);
  return words.filter((word) => {
    const correctWords = [
      word.replace(H_SYSTEM, (letters) => CIRCUMFLEXES[letters]),
      word.replace(U_WITHOUT_BREVE, 'ŭ'),
    ];
    return !correctWords.some((correctWord) => word !== correctWord && allWords.has(correctWord));
  });
}
