const { updateTextDictionary } = require('./lib');

module.exports = {
  'german/german.txt': updateGerman,
};

async function updateGerman(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: 'https://raw.githubusercontent.com/hippler/german-wordlist/master/words.txt',
  });
}
