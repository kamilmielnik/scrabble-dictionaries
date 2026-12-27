const { updateTextDictionary } = require('./lib');

module.exports = {
  'persian/moteradef-motezad.txt': updateMoteradefMotezad,
  'persian/persian.txt': updatePersian,
};

async function updateMoteradefMotezad(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: 'https://raw.githubusercontent.com/MansourM/persian-to-persian-dictionary/main/moteradef-motezad/dictionary-words-only.txt',
    // Compounds written with a zero-width non-joiner are kept on purpose.
    isWantedWord: (word) => word.length > 0,
  });
}

async function updatePersian(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: 'https://raw.githubusercontent.com/MansourM/persian-to-persian-dictionary/main/moein/words.txt',
    // Multi-word expressions, abbreviations and diacritics are kept on purpose.
    isWantedWord: (word) => word.length > 0,
  });
}
