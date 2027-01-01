const { toBopomofo } = require('./bopomofo');
const { getChineseWords } = require('./cedict');
const { saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

module.exports = {
  'chinese/cc-cedict-pinyin.txt': updatePinyin,
  'chinese/cc-cedict-zhuyin.txt': updateZhuyin,
};

async function updatePinyin(dictionary) {
  const words = (await getChineseWords())
    .filter((syllables) => syllables.every(toBopomofo))
    .map((syllables) => syllables.join('').replaceAll('ü', 'v'));

  saveWords(dictionary, words);
}

async function updateZhuyin(dictionary) {
  const words = (await getChineseWords())
    .map((syllables) => syllables.map(toBopomofo))
    .filter((syllables) => syllables.every(Boolean))
    .map((syllables) => syllables.join(''));

  saveWords(dictionary, words);
}

function saveWords(dictionary, words) {
  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}
