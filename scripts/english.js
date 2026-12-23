const { getText, saveDictionary, updateTextDictionary } = require('./lib');

const SOURCE_URL =
  'https://raw.githubusercontent.com/kord/scrabble-lookup/f19fc4766ab630fcb3fbbf6200bcf46aa057b21b/data';

module.exports = updateEnglish;

async function updateEnglish() {
  await updateTextDictionary({ language: 'english', filename: 'twl06.txt', url: `${SOURCE_URL}/twl06.txt` });
  await updateTextDictionary({ language: 'english', filename: 'sowpods.txt', url: `${SOURCE_URL}/sowpods.txt` });
  await updateCsw24();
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
