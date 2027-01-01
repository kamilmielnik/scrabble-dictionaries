const { getJapaneseWords } = require('./jmdict');
const { saveDictionary } = require('./lib');
const { toRomaji } = require('./romaji');
const { isPlayableWord } = require('./words');

module.exports = {
  'japanese/jmdict-hiragana.txt': updateHiragana,
  'japanese/jmdict-romaji.txt': updateRomaji,
};

async function updateHiragana(dictionary) {
  saveWords(dictionary, await getJapaneseWords());
}

async function updateRomaji(dictionary) {
  saveWords(dictionary, (await getJapaneseWords()).map(toRomaji).filter(Boolean));
}

function saveWords(dictionary, words) {
  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}
