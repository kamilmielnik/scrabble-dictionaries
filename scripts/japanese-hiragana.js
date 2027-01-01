const { getJapaneseWords } = require('./jmdict');
const { saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

module.exports = {
  'japanese-hiragana/jmdict.txt': updateJmdict,
};

async function updateJmdict(dictionary) {
  const words = await getJapaneseWords();
  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}
