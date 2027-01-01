const { getText, saveDictionary } = require('./lib');
const { hasVowel, isPlayableWord } = require('./words');

module.exports = {
  'estonian/ekilex.txt': updateEkilex,
};

async function updateEkilex(dictionary) {
  const file = await getText(
    'https://raw.githubusercontent.com/KristjanPikhof/Estonian-Wordlist-Enriched-Ekilex/5f9504f0d86d0280bbb20f1e2c77e9688eef7c90/data/est_inflected_forms.tsv',
  );
  const words = file
    .split('\n')
    .slice(1)
    .flatMap((line) => line.trim().split('\t')[1]?.split(',') ?? [])
    .filter((word) => word === word.toLowerCase());

  saveDictionary({
    dictionary,
    file: words.join('\n'),
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word),
  });
}
