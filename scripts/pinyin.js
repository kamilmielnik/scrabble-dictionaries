const { toBopomofo } = require('./bopomofo');
const { getChineseWords, getChineseWordsAndPhrases } = require('./cedict');
const { saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

module.exports = {
  'pinyin/cc-cedict.txt': updateCcCedict,
  'pinyin/cc-cedict-phrases.txt': updateCcCedictPhrases,
};

async function updateCcCedict(dictionary) {
  savePinyin(dictionary, await getChineseWords());
}

async function updateCcCedictPhrases(dictionary) {
  savePinyin(dictionary, await getChineseWordsAndPhrases());
}

function savePinyin(dictionary, chineseWords) {
  const words = chineseWords
    .filter((syllables) => syllables.every(toBopomofo))
    .map((syllables) => syllables.join('').replaceAll('ü', 'v'));

  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}
