const { getText, saveDictionary } = require('./lib');

const TLA_URL =
  'https://raw.githubusercontent.com/kkrypt0nn/wordlists/7d99bf082d4413d8dcabeefec1de90858f713997/wordlists/languages/turkish.txt';

// The first Turkish list of this repository. It has over 16,000 words that are missing from the TLA source.
const EXTRA_WORDS_URL =
  'https://raw.githubusercontent.com/kamilmielnik/scrabble-dictionaries/bbc183b5a3fb9f5d522080301a48c7b136d5efa2/turkish/turkish.txt';

module.exports = updateTurkish;

async function updateTurkish() {
  const files = [await getText(TLA_URL), await getText(EXTRA_WORDS_URL)];

  saveDictionary({
    language: 'turkish',
    filename: 'tla.txt',
    // The source writes some dotted "i"s as "i" followed by a combining dot above.
    file: files.join('\n').replaceAll('i\u0307', 'i'),
    // Words with an apostrophe are kept on purpose.
    isWantedWord: (word) => word.length > 1,
  });
}
