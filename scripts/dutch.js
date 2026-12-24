const { updateTextDictionary } = require('./lib');

module.exports = {
  'dutch/opentaal.txt': updateOpenTaal,
};

async function updateOpenTaal(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: 'https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/master/wordlist.txt',
    // Words with capital letters are proper nouns, abbreviations and Roman numerals.
    getWord: (line) => (/\p{Lu}/u.test(line) ? '' : line),
  });
}
