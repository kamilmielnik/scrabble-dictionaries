const { getHunspellWords } = require('./hunspell');
const { getText, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord } = require('./words');

const WILLIAMS_URL =
  'https://raw.githubusercontent.com/widged/MaoriDictionary/8e3fb091fe0c78def6b4a02b0405eb43293ed0e1/src/etc/xml/maori_dict.xml';
const HEADWORD = /<word>([^<]+)<\/word>/g;
const LETTERS = /^[aeiouāēīōūghkmnprtw]+$/;

module.exports = {
  'maori/papakupu-williams.txt': updatePapakupuWilliams,
};

async function updatePapakupuWilliams(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://addons.mozilla.org/firefox/downloads/file/4270190/te_papakupu_maori-0.9.9.20080630.3resigned1.xpi',
          name: '/mi',
          encoding: 'iso-8859-4',
        }),
      getWilliamsWords,
      () =>
        getWiktionaryWords({
          language: 'Māori',
          otherEditions: [{ edition: 'ru', language: 'Маори' }],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && LETTERS.test(word),
  });
}

// All headwords are capitalized.
async function getWilliamsWords() {
  const file = await getText(WILLIAMS_URL);
  return Array.from(file.matchAll(HEADWORD), ([, headword]) => headword.trim().toLowerCase());
}
