const { getHunspellWords } = require('./hunspell');
const { readCompressedLines, saveDictionary, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord, isRomanNumeral } = require('./words');

const LETTERS = /^[a-záâãàçéêíóôõúü]+$/;

module.exports = {
  'portuguese/natura.txt': updateNatura,
  'portuguese/vero-wiktionary.txt': updateVeroWiktionary,
};

async function updateNatura(dictionary) {
  const words = [];

  await readCompressedLines({
    url: 'https://natura.di.uminho.pt/download/sources/Dictionaries/wordlists/LATEST/wordlist-ao-latest.txt.xz',
    command: 'xz',
    encoding: 'latin1',
    onLine: (word) => {
      if (word === word.toLowerCase()) {
        words.push(word);
      }
    },
  });

  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord });
}

async function updateVeroWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://raw.githubusercontent.com/LibreOffice/dictionaries/79195b017e6d70151337856c59e7d13d311d6630/pt_BR/pt_BR',
        }),
      async () => (await getWiktionaryWords({ language: 'Portuguese' })).filter((word) => LETTERS.test(word)),
    ],
    isWantedWord,
  });
}

function isWantedWord(word) {
  return isPlayableWord(word) && hasVowel(word) && !isRomanNumeral(word);
}
