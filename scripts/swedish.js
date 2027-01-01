const { getText, saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

module.exports = {
  'swedish/saol.txt': updateSaol,
};

// Proper nouns and abbreviations are capitalized.
async function updateSaol(dictionary) {
  const file = await getText(
    'https://raw.githubusercontent.com/Torbacka/wordlist/383e912ee11564d2acc57cf77840e24ae88f4457/SAOL13_AND_14.txt',
  );

  const words = file.split(/\r?\n/).filter((word) => word === word.toLowerCase());
  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}
