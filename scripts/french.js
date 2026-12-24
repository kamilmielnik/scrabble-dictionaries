const { getText, saveDictionary, updateTextDictionary } = require('./lib');

const ODS4_URL =
  'https://raw.githubusercontent.com/scrabblewords/scrabblewords/1170d075c02cb534aa0874c8edb246fc7343da58/words/French/ODS4.txt';

const ODS5_URL =
  'https://raw.githubusercontent.com/scrabblewords/scrabblewords/1170d075c02cb534aa0874c8edb246fc7343da58/words/French/ODS5.txt';

const ODS6_URL =
  'https://raw.githubusercontent.com/xavave/Sharp-Scrabble-Solver/5ec94d67d599abbd5d5a71defef03c790b875dbf/Dawg/Resources/dico_dawgODS6.txt';

const ODS7_URL =
  'https://raw.githubusercontent.com/xavave/Sharp-Scrabble-Solver/5ec94d67d599abbd5d5a71defef03c790b875dbf/DawgBuilder/ODS7.txt';

const ODS8_URL =
  'https://raw.githubusercontent.com/Thecoolsim/French-Scrabble-ODS8/417bd2673e4ba688666301ffc44850939c60aa4b/French%20ODS%20dictionary.txt';

const ODS9_URL =
  'https://raw.githubusercontent.com/xavave/Sharp-Scrabble-Solver/5ec94d67d599abbd5d5a71defef03c790b875dbf/dico-sources/liste_alpha_ODS9.txt';

module.exports = {
  'french/ods4.txt': (dictionary) => updateTextDictionary({ dictionary, url: ODS4_URL }),
  'french/ods5.txt': (dictionary) => updateTextDictionary({ dictionary, url: ODS5_URL }),
  'french/ods6.txt': updateOds6,
  'french/ods7.txt': (dictionary) => updateTextDictionary({ dictionary, url: ODS7_URL }),
  'french/ods8.txt': (dictionary) => updateTextDictionary({ dictionary, url: ODS8_URL }),
  'french/ods9.txt': (dictionary) => updateTextDictionary({ dictionary, url: ODS9_URL }),
};

async function updateOds6(dictionary) {
  const file = await getText(ODS6_URL);
  saveDictionary({ dictionary, file: readWordGraph(file).join('\n') });
}

// The source is a word graph. After 2 lines of headers there is one node per line, e.g. "L4-S12#" is a node with
// the letter L leading to the 4th node and the letter S leading to the 12th one. "#" marks the end of a word.
function readWordGraph(file) {
  const nodes = file.split(/\r?\n/).slice(2);
  const words = [];

  function visit(index, prefix) {
    const node = nodes[index - 1];

    if (node.endsWith('#')) {
      words.push(prefix);
    }

    for (const [, letter, nextIndex] of node.matchAll(/([A-Z])(\d+)/g)) {
      visit(Number(nextIndex), prefix + letter);
    }
  }

  visit(1, '');
  return words;
}
