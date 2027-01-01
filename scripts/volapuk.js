const { getText, updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord } = require('./words');

const VODABUK_URL =
  'https://raw.githubusercontent.com/maxelbo/vodabuk/91b3f2d12b02a49fba74c20d19fbe6b2d130feca/db/data/dictionaryData.json';
const UNWANTED_CATEGORY = /^(?:cas|pref|suf|phr)/;
const LETTERS = /^[abcdefghijklmnoprstuvxyzäöü]+$/;

module.exports = {
  'volapuk/wiktionary-vodabuk.txt': updateWiktionaryVodabuk,
};

async function updateWiktionaryVodabuk(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getWiktionaryWords({
          language: 'Volapük',
          inflectsNewWords: true,
          otherEditions: [
            { edition: 'fr', language: 'Volapük réformé' },
            { edition: 'pl', language: 'volapük' },
            { edition: 'ru', language: 'Волапюк' },
            {
              edition: 'vo',
              categories: {
                adj: /^Ladyeks_in_Volapük$/,
                noun: /^Subsats_in_Volapük$/,
                verb: /^Värbs_in_Volapük$/,
                other: /^(?:Konyuns|Ladvärbs|Linteleks|Pönops|Präpods)_in_Volapük$/,
              },
            },
          ],
        }),
      getVodabukWords,
    ],
    isWantedWord: (word) => isPlayableWord(word) && LETTERS.test(word),
  });
}

async function getVodabukWords() {
  const entries = JSON.parse(await getText(VODABUK_URL));
  return entries
    .filter(({ category }) => !UNWANTED_CATEGORY.test(category ?? ''))
    .map(({ word }) => word.trim())
    .filter((word) => word === word.toLowerCase());
}
