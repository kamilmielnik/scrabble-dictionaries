const { getText, updateMergedDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

const SOURCE_URL =
  'https://raw.githubusercontent.com/La-Lojban/sutysisku/2c71205747143ea965749ffc3ac3b48ef5c0a517/data';
// Every language has definitions of different words.
const LANGUAGES = ['en', 'es', 'fr-facile', 'ja', 'jbo', 'ru', 'zh'];
// Without "cmevla", which are names, and obsolete words.
const WANTED_TYPES = new Set(
  [
    ['cmavo', 'experimental cmavo', 'cmavo-compound', 'bu-letteral'],
    ['gismu', 'experimental gismu', "fu'ivla", 'lujvo'],
  ].flat(),
);

module.exports = {
  'lojban/jbovlaste.txt': updateJbovlaste,
};

async function updateJbovlaste(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: LANGUAGES.map((language) => () => getWords(language)),
    isWantedWord: (word) => isPlayableWord(word, "'"),
  });
}

async function getWords(language) {
  const entries = JSON.parse(await getText(`${SOURCE_URL}/parsed-${language}.json`));
  return Object.keys(entries).filter((word) => WANTED_TYPES.has(entries[word].t));
}
