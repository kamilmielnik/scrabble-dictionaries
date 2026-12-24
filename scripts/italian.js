const { updateTextDictionary } = require('./lib');

module.exports = {
  'italian/zinga.txt': updateZinga,
};

async function updateZinga(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: 'https://raw.githubusercontent.com/scrabblewords/scrabblewords/1170d075c02cb534aa0874c8edb246fc7343da58/words/Italian/ZINGA.txt',
  });
}
