const { updateDictionary, updateTextDictionary } = require('./lib');

const DIGRAPHS = { Ç: 'CH', K: 'LL', W: 'RR' };

module.exports = updateSpanish;

async function updateSpanish() {
  await updateTextDictionary({
    language: 'spanish',
    filename: 'file-2017.txt',
    url: 'https://raw.githubusercontent.com/falquiboy/scrabble-words-validator/65631db381292bd7d2d64a52746226d13bab2ea0/spanish_words_normalized.txt',
    getWord: expandDigraphs,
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
