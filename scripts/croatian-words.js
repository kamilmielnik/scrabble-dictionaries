const { getInflectionalLexiconWords } = require('./clarin');
const { getHunspellWords } = require('./hunspell');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const LEXICON_URL =
  'https://www.clarin.si/repository/xmlui/bitstream/handle/11356/1232/hrLex_v1.3.gz?sequence=1&isAllowed=y';
const HUNSPELL_URL =
  'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/hr/index';
const LETTERS = /^[a-zčćđšž]+$/;
const MAX_SHORT_WORD_LENGTH = 3;
// Grave, macron, double grave and inverted breve.
const TONE_MARKS = ['\u0300', '\u0304', '\u030f', '\u0311'];
// It is also a part of "ć".
const ACUTE_TONE_MARK = /(?<!c)\u0301/g;

module.exports = {
  getCroatianWords,
};

async function getCroatianWords() {
  return [...(await getInflectionalLexiconWords(LEXICON_URL)), ...(await getSpellCheckerWords())];
}

// The spell checker has many short abbreviations and foreign words, so another source has to have the short words too.
async function getSpellCheckerWords() {
  const wiktionaryWords = new Set(await getWiktionaryWordsWithoutTones());
  const words = await getHunspellWords({
    url: HUNSPELL_URL,
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word, 'r') && LETTERS.test(word),
  });

  return words.filter((word) => word.length > MAX_SHORT_WORD_LENGTH || wiktionaryWords.has(word));
}

async function getWiktionaryWordsWithoutTones() {
  const words = await getWiktionaryWords({ language: 'Serbo-Croatian', ignoredMarks: TONE_MARKS });
  return words.map((word) => word.normalize('NFD').replace(ACUTE_TONE_MARK, '').normalize('NFC'));
}
