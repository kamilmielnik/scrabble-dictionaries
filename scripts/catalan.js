const { updateTextDictionary } = require('./lib');

module.exports = {
  'catalan/disc.txt': updateDisc,
};

async function updateDisc(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: 'https://raw.githubusercontent.com/jmontane/disc/main/sortida.txt',
    getWord: (line) => line.split('|')[0],
  });
}
