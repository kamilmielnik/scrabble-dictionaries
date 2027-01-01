const { toBopomofo } = require('./bopomofo');
const { getChineseWords, getChineseWordsAndPhrases } = require('./cedict');
const { saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

module.exports = {
  'zhuyin/cc-cedict.txt': updateCcCedict,
  'zhuyin/cc-cedict-phrases.txt': updateCcCedictPhrases,
};

async function updateCcCedict(dictionary) {
  saveZhuyin(dictionary, await getChineseWords());
}

async function updateCcCedictPhrases(dictionary) {
  saveZhuyin(dictionary, await getChineseWordsAndPhrases());
}

function saveZhuyin(dictionary, chineseWords) {
  const words = chineseWords
    .map((syllables) => syllables.map(toBopomofo))
    .filter((syllables) => syllables.every(Boolean))
    .map((syllables) => syllables.join(''));

  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}
