const { getJapaneseWords } = require('./jmdict');
const { saveDictionary } = require('./lib');
const { toRomaji } = require('./romaji');
const { isPlayableWord } = require('./words');

module.exports = {
  'japanese-romaji/jmdict.txt': updateJmdict,
};

async function updateJmdict(dictionary) {
  const words = (await getJapaneseWords()).map(toRomaji).filter(Boolean);
  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}
