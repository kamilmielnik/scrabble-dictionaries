const { updateTextDictionary } = require('./lib');

module.exports = {
  'german/german.txt': (dictionary) => updateGerman(dictionary, 'words.txt'),
  'german/german-original-spelling.txt': (dictionary) => updateGerman(dictionary, 'words'),
};

async function updateGerman(dictionary, filename) {
  await updateTextDictionary({
    dictionary,
    url: `https://raw.githubusercontent.com/hippler/german-wordlist/master/${filename}`,
  });
}
