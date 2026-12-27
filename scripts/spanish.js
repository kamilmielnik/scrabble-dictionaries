const { updateDictionary, updateTextDictionary } = require('./lib');

const FILE_SOURCE_URL =
  'https://raw.githubusercontent.com/falquiboy/scrabble-words-validator/65631db381292bd7d2d64a52746226d13bab2ea0';

const DIGRAPHS = { Ç: 'CH', K: 'LL', W: 'RR' };

module.exports = {
  'spanish/file-2017.txt': updateFile2017,
  'spanish/file-2017-dem.txt': updateFile2017Dem,
  'spanish/file-2027-rc1.txt': updateFile2027,
  'spanish/fise-2.txt': updateFise2,
};

async function updateFile2017(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: `${FILE_SOURCE_URL}/spanish_words_normalized.txt`,
    getWord: expandDigraphs,
  });
}

// The source writes each digraph as a single letter that is not used in the Spanish edition of the game.
function expandDigraphs(line) {
  return line.replace(/[ÇKW]/g, (letter) => DIGRAPHS[letter]);
}

async function updateFile2017Dem(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: `${FILE_SOURCE_URL}/scripts/lexicon/FILE2017-DEM-FEMELEX-RC4.txt`,
    getWord: removeBrackets,
  });
}

async function updateFile2027(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: `${FILE_SOURCE_URL}/scripts/lexicon/FILE2027-RC1.txt`,
    getWord: removeBrackets,
  });
}

// The source writes digraphs in brackets, e.g. "CABA[LL]O".
function removeBrackets(line) {
  return line.replace(/[[\]]/g, '');
}

async function updateFise2(dictionary) {
  await updateDictionary({
    dictionary,
    url: 'https://www.redeletras.com/diccionario/',
    encoding: 'latin1',
    isWantedEntry: (entry) => entry.path.endsWith('.txt'),
  });
}
