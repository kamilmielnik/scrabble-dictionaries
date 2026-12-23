const { updateTextDictionary } = require('./lib');

module.exports = updateFrench;

async function updateFrench() {
  await updateTextDictionary({
    language: 'french',
    filename: 'ods8.txt',
    url: 'https://raw.githubusercontent.com/Thecoolsim/French-Scrabble-ODS8/417bd2673e4ba688666301ffc44850939c60aa4b/French%20ODS%20dictionary.txt',
  });

  await updateTextDictionary({
    language: 'french',
    filename: 'ods9.txt',
    url: 'https://raw.githubusercontent.com/xavave/Sharp-Scrabble-Solver/5ec94d67d599abbd5d5a71defef03c790b875dbf/dico-sources/liste_alpha_ODS9.txt',
  });
}
