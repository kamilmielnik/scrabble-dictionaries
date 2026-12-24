const { getText, saveDictionary, updateTextDictionary } = require('./lib');

const NWL2023_URL =
  'https://raw.githubusercontent.com/scrabblewords/scrabblewords/1170d075c02cb534aa0874c8edb246fc7343da58/words/North-American/NWL2023.txt';

const SOURCE_URL =
  'https://raw.githubusercontent.com/kord/scrabble-lookup/f19fc4766ab630fcb3fbbf6200bcf46aa057b21b/data';

const WOW24_URL = 'https://wordgameplayers.org/wp-content/uploads/2024/03/FINAL-WOW24-Full-Alphabetical.txt';

module.exports = updateEnglish;

async function updateEnglish() {
  await updateTextDictionary({ language: 'english', filename: 'twl06.txt', url: `${SOURCE_URL}/twl06.txt` });
  await updateTextDictionary({ language: 'english', filename: 'sowpods.txt', url: `${SOURCE_URL}/sowpods.txt` });
  await updateTextDictionary({ language: 'english', filename: 'csw22.txt', url: `${SOURCE_URL}/CSW22.txt` });
  await updateCsw24();
  await updateTextDictionary({ language: 'english', filename: 'wow24.txt', url: WOW24_URL });

  await updateTextDictionary({
    language: 'english',
    filename: 'nwl2023.txt',
    url: NWL2023_URL,
    // Every word is followed by its definition.
    getWord: (line) => line.split(' ')[0],
  });
}

// The source has the complete CSW22 and the changes made to it in CSW24.
async function updateCsw24() {
  const csw22 = await getLines(`${SOURCE_URL}/CSW22.txt`);
  const added = await getLines(`${SOURCE_URL}/csw-diffs/csw24.added.txt`);
  const removed = new Set(await getLines(`${SOURCE_URL}/csw-diffs/csw24.removed.txt`));
  const words = [...csw22, ...added].filter((word) => !removed.has(word));

  saveDictionary({ language: 'english', filename: 'csw24.txt', file: words.join('\n') });
}

async function getLines(url) {
  const file = await getText(url);
  return file.split(/\r?\n/);
}
