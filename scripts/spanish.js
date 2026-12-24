const { updateDictionary, updateTextDictionary } = require('./lib');

const FILE_SOURCE_URL =
  'https://raw.githubusercontent.com/falquiboy/scrabble-words-validator/65631db381292bd7d2d64a52746226d13bab2ea0';

const DIGRAPHS = { Ç: 'CH', K: 'LL', W: 'RR' };

module.exports = updateSpanish;

async function updateSpanish() {
  await updateTextDictionary({
    language: 'spanish',
    filename: 'file-2017.txt',
    url: `${FILE_SOURCE_URL}/spanish_words_normalized.txt`,
    getWord: expandDigraphs,
  });

  await updateTextDictionary({
    language: 'spanish',
    filename: 'file-2027-rc1.txt',
    url: `${FILE_SOURCE_URL}/scripts/lexicon/FILE2027-RC1.txt`,
    // The source writes digraphs in brackets, e.g. "CABA[LL]O".
    getWord: (line) => line.replace(/[[\]]/g, ''),
  });

  await updateDictionary({
    language: 'spanish',
    filename: 'fise-2.txt',
    url: 'https://www.redeletras.com/diccionario/',
    encoding: 'latin1',
    isWantedEntry: (entry) => entry.path.endsWith('.txt'),
  });
}

// The source writes each digraph as a single letter that is not used in the Spanish edition of the game.
function expandDigraphs(line) {
  return line.replace(/[ÇKW]/g, (letter) => DIGRAPHS[letter]);
}
