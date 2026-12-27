const { getText, saveDictionary } = require('./lib');

const SOURCE_URL = 'https://raw.githubusercontent.com/mideind/Netskrafl/master/resources';

const MIN_WORD_LENGTH = 2;
const MAX_WORD_LENGTH = 15;

module.exports = {
  'icelandic/netskrafl.txt': updateNetskrafl,
};

// Netskrafl builds its dictionary the same way: from the main list, additions to it, and known errors in it.
async function updateNetskrafl(dictionary) {
  const main = await getLines(`${SOURCE_URL}/ordalisti.full.sorted.txt`);
  const added = await getLines(`${SOURCE_URL}/ordalisti.add.txt`);
  const removed = new Set(await getLines(`${SOURCE_URL}/ordalisti.remove.txt`));
  const words = [...main, ...added].filter((word) => hasPlayableLength(word) && !removed.has(word));

  saveDictionary({ dictionary, file: words.join('\n') });
}

async function getLines(url) {
  const file = await getText(url);
  return file.split('\n').map((line) => line.trim());
}

function hasPlayableLength(word) {
  return word.length >= MIN_WORD_LENGTH && word.length <= MAX_WORD_LENGTH;
}
