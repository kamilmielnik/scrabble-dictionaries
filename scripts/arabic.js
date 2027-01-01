const { getSubtitleWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { saveDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord } = require('./words');

const SOURCE_URL =
  'https://raw.githubusercontent.com/LibreOffice/dictionaries/79195b017e6d70151337856c59e7d13d311d6630/ar/ar';

// Without vowel marks, the elongation character and Persian letters.
const LETTERS = /^[\u0621-\u063a\u0641-\u064a]+$/;
// Feminine, dual and plural endings.
const ENDING = /^(?:ة|ات|ان|ين|ون|تان|تين)$/;

const ARTICLE = 'ال';
// Vowel marks and the elongation character.
const MARKS = Array.from('\u064b\u064c\u064d\u064e\u064f\u0650\u0651\u0652\u0670\u0640');

module.exports = {
  'arabic/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  const wiktionaryWords = await getWiktionaryWords({ language: 'Arabic', ignoredMarks: MARKS, script: 'Arabic' });
  const words = new Set([...(await getSpellCheckerWords()), ...wiktionaryWords]);

  saveDictionary({
    dictionary,
    file: [...words, ...(await getWordsWithArticle(words))].join('\n'),
    isWantedWord: (word) => isPlayableWord(word) && LETTERS.test(word),
  });
}

async function getSpellCheckerWords() {
  const entries = new Set(await getHunspellWords({ url: SOURCE_URL, isWantedAffix: () => false }));
  const words = await getHunspellWords({
    url: SOURCE_URL,
    // Other affixes are attached particles and pronouns, e.g. "and", "the" or "his".
    isWantedAffix: ({ add, type }) => type === 'SFX' && ENDING.test(add),
  });

  return words.filter((word) => !isWrongDual(word, entries));
}

// Words with the definite article, if they are known to be used.
async function getWordsWithArticle(words) {
  const attestedWords = await getSubtitleWords('ar');
  return Array.from(attestedWords).filter((word) => word.startsWith(ARTICLE) && words.has(word.slice(ARTICLE.length)));
}

// The source has conjugated verbs as separate entries. Some of them have a dual ending added to a feminine plural.
function isWrongDual(word, entries) {
  return entries.has(word) && word.endsWith('نان') && entries.has(word.slice(0, -2)) && entries.has(word.slice(0, -3));
}
