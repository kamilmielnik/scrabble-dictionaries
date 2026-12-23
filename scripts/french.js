const { updateTextDictionary } = require('./lib');

module.exports = updateFrench;

async function updateFrench() {
  await updateTextDictionary({
    language: 'french',
    filename: 'ods9.txt',
    url: 'https://raw.githubusercontent.com/xavave/Sharp-Scrabble-Solver/5ec94d67d599abbd5d5a71defef03c790b875dbf/dico-sources/liste_alpha_ODS9.txt',
  });
}
