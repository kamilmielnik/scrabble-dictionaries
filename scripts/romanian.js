const { updateDictionary } = require('./lib');

module.exports = {
  'romanian/loc-4.0.txt': (dictionary) => updateLoc(dictionary, '4.0'),
  'romanian/loc-4.1.txt': (dictionary) => updateLoc(dictionary, '4.1'),
  'romanian/loc-5.0.txt': (dictionary) => updateLoc(dictionary, '5.0'),
  'romanian/loc-6.0.txt': (dictionary) => updateLoc(dictionary, '6.0'),
  'romanian/loc-reduse-4.0.txt': (dictionary) => updateLocReduse(dictionary, '4.0'),
  'romanian/loc-reduse-4.1.txt': (dictionary) => updateLocReduse(dictionary, '4.1'),
  'romanian/loc-reduse-5.0.txt': (dictionary) => updateLocReduse(dictionary, '5.0'),
  'romanian/loc-reduse-6.0.txt': (dictionary) => updateLocReduse(dictionary, '6.0'),
};

async function updateLoc(dictionary, version) {
  await updateFromArchive(dictionary, `loc-flexiuni-${version}`);
}

async function updateLocReduse(dictionary, version) {
  await updateFromArchive(dictionary, `loc-reduse-${version}`);
}

async function updateFromArchive(dictionary, name) {
  await updateDictionary({
    dictionary,
    url: `https://dexonline.ro/static/download/scrabble/${name}.zip`,
    isWantedEntry: (entry) => entry.path === `${name}.txt`,
  });
}
