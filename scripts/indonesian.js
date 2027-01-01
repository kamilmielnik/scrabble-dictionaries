const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary, updateTextDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord } = require('./words');

// "Y" is always a consonant, e.g. in "yg", which is an abbreviation of "yang".
const LETTERS = /^(?=.*[aeiou])[a-z]+$/;
// Pronouns and particles attached to words.
const CLITICS = [/^(?:kau|ku)/, /(?:kah|ku|lah|mu|nya|pun|tah)$/];

module.exports = {
  'indonesian/kbbi.txt': updateKbbi,
  'indonesian/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateKbbi(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: 'https://raw.githubusercontent.com/damzaky/kumpulan-kata-bahasa-indonesia-KBBI/9d884f0879619d63347f109781661d6faa9e9d78/list_1.0.0.txt',
    isWantedWord,
  });
}

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getHunspellWords({
          url: 'https://addons.mozilla.org/firefox/downloads/file/4270194/kamus_pengecek_ejaan_bahasa_in-1.1.3resigned1.xpi',
        }),
      () => getWiktionaryWords({ language: 'Indonesian' }),
      getNativeWiktionaryWords,
    ],
    isWantedWord,
  });
}

// The Indonesian edition has many words with attached pronouns and particles, which could be attached to every word.
async function getNativeWiktionaryWords() {
  const words = new Set(await getWiktionaryWords({ edition: 'id', language: 'Bahasa Indonesia' }));
  const hasClitic = (word) => {
    return CLITICS.some((clitic) => clitic.test(word) && words.has(word.replace(clitic, '')));
  };

  return Array.from(words).filter((word) => !hasClitic(word));
}

function isWantedWord(word) {
  return isPlayableWord(word) && LETTERS.test(word);
}
