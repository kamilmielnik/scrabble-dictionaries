const { readCompressedLines, saveDictionary } = require('./lib');
const { hasVowel, isPlayableWord, isRomanNumeral } = require('./words');

module.exports = {
  'portuguese/natura.txt': updateNatura,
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

function isWantedWord(word) {
  return isPlayableWord(word) && hasVowel(word) && !isRomanNumeral(word);
}
