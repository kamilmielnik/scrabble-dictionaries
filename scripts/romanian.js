const { updateDictionary } = require('./lib');

module.exports = {
  'romanian/loc-4.0.txt': (dictionary) => updateLoc(dictionary, '4.0'),
  'romanian/loc-4.1.txt': (dictionary) => updateLoc(dictionary, '4.1'),
  'romanian/loc-5.0.txt': (dictionary) => updateLoc(dictionary, '5.0'),
  'romanian/loc-6.0.txt': (dictionary) => updateLoc(dictionary, '6.0'),
};

async function updateLoc(dictionary, version) {
  await updateDictionary({
    dictionary,
    url: `https://dexonline.ro/static/download/scrabble/loc-flexiuni-${version}.zip`,
    isWantedEntry: (entry) => entry.path === `loc-flexiuni-${version}.txt`,
  });
}
