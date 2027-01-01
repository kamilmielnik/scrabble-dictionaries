const { toBopomofo } = require('./bopomofo');
const { getChineseWords } = require('./cedict');
const { saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

module.exports = {
  'zhuyin/cc-cedict.txt': updateCcCedict,
};

async function updateCcCedict(dictionary) {
  const words = (await getChineseWords())
    .map((syllables) => syllables.map(toBopomofo))
    .filter((syllables) => syllables.every(Boolean))
    .map((syllables) => syllables.join(''));

  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}
