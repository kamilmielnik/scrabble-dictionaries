const { updateTextDictionary } = require('./lib');

module.exports = updatePersian;

async function updatePersian() {
  await updateTextDictionary({
    language: 'persian',
    filename: 'persian.txt',
    url: 'https://raw.githubusercontent.com/MansourM/persian-to-persian-dictionary/main/moein/words.txt',
    // Multi-word expressions, abbreviations and diacritics are kept on purpose.
    isWantedWord: (word) => word.length > 0,
  });
}
