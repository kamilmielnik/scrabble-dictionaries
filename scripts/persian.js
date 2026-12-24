const { updateTextDictionary } = require('./lib');

module.exports = {
  'persian/persian.txt': updatePersian,
};

async function updatePersian(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: 'https://raw.githubusercontent.com/MansourM/persian-to-persian-dictionary/main/moein/words.txt',
    // Multi-word expressions, abbreviations and diacritics are kept on purpose.
    isWantedWord: (word) => word.length > 0,
  });
}
