const { updateTextDictionary } = require('./lib');

const ODS7_URL =
  'https://raw.githubusercontent.com/xavave/Sharp-Scrabble-Solver/5ec94d67d599abbd5d5a71defef03c790b875dbf/DawgBuilder/ODS7.txt';

const ODS8_URL =
  'https://raw.githubusercontent.com/Thecoolsim/French-Scrabble-ODS8/417bd2673e4ba688666301ffc44850939c60aa4b/French%20ODS%20dictionary.txt';

const ODS9_URL =
  'https://raw.githubusercontent.com/xavave/Sharp-Scrabble-Solver/5ec94d67d599abbd5d5a71defef03c790b875dbf/dico-sources/liste_alpha_ODS9.txt';

module.exports = {
  'french/ods7.txt': (dictionary) => updateTextDictionary({ dictionary, url: ODS7_URL }),
  'french/ods8.txt': (dictionary) => updateTextDictionary({ dictionary, url: ODS8_URL }),
  'french/ods9.txt': (dictionary) => updateTextDictionary({ dictionary, url: ODS9_URL }),
};
