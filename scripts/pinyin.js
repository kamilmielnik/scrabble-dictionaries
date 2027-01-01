const { toBopomofo } = require('./bopomofo');
const { getChineseWords } = require('./cedict');
const { saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

module.exports = {
  'pinyin/cc-cedict.txt': updateCcCedict,
};

async function updateCcCedict(dictionary) {
  const words = (await getChineseWords())
    .filter((syllables) => syllables.every(toBopomofo))
    .map((syllables) => syllables.join('').replaceAll('ü', 'v'));

  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}
