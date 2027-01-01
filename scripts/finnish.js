const { updateTextDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

module.exports = {
  'finnish/kotus.txt': updateKotus,
};

// Proper nouns and abbreviations are capitalized.
async function updateKotus(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: 'https://raw.githubusercontent.com/hugovk/everyfinnishword/d4df6e4efdce54c10197cf151a5cd0638d99860a/kaikkisanat.txt',
    getWord: (word) => (word === word.toLowerCase() ? word : ''),
    isWantedWord: (word) => isPlayableWord(word),
  });
}
