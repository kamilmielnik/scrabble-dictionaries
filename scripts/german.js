const { updateTextDictionary } = require('./lib');

module.exports = updateGerman;

async function updateGerman() {
  await updateTextDictionary({
    language: 'german',
    filename: 'german.txt',
    url: 'https://raw.githubusercontent.com/hippler/german-wordlist/master/words.txt',
  });
}
