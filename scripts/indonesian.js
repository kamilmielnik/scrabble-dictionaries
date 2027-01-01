const { updateTextDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

// "Y" is always a consonant, e.g. in "yg", which is an abbreviation of "yang".
const LETTERS = /^(?=.*[aeiou])[a-z]+$/;

module.exports = {
  'indonesian/kbbi.txt': updateKbbi,
};

async function updateKbbi(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: 'https://raw.githubusercontent.com/damzaky/kumpulan-kata-bahasa-indonesia-KBBI/9d884f0879619d63347f109781661d6faa9e9d78/list_1.0.0.txt',
    isWantedWord,
  });
}

function isWantedWord(word) {
  return isPlayableWord(word) && LETTERS.test(word);
}
