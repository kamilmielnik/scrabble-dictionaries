const { getInflectionalLexiconWords } = require('./clarin');
const { getCroatianWords } = require('./croatian-words');
const { getHunspellWords } = require('./hunspell');
const { saveDictionary } = require('./lib');
const { toCyrillic } = require('./serbian-cyrillic');
const { isPlayableWord } = require('./words');

const LEXICON_URL =
  'https://www.clarin.si/repository/xmlui/bitstream/handle/11356/1233/srLex_v1.3.gz?sequence=3&isAllowed=y';

module.exports = {
  'serbian/srlex-hunspell-cyrillic.txt': updateSrLexHunspellCyrillic,
  'serbian/srlex-hunspell-latin.txt': updateSrLexHunspellLatin,
};

async function updateSrLexHunspellCyrillic(dictionary) {
  const words = await getSerbianWords();
  saveDictionary({
    dictionary,
    file: words.map(toCyrillic).filter(Boolean).join('\n'),
    isWantedWord: (word) => isPlayableWord(word),
  });
}

async function updateSrLexHunspellLatin(dictionary) {
  const words = await getSerbianWords();
  saveDictionary({ dictionary, file: words.join('\n') });
}

// The spell checker has many surnames written in lowercase, so only words that are known also in Croatian are used.
async function getSerbianWords() {
  const words = await getInflectionalLexiconWords(LEXICON_URL);
  const croatianWords = new Set(await getCroatianWords());
  const hunspellWords = await getHunspellWords({
    url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/sr-Latn/index',
  });

  return [...words, ...hunspellWords.filter((word) => croatianWords.has(word))];
}
