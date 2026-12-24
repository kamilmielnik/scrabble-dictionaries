const fs = require('fs');
const path = require('path');

const README_PATH = path.join(__dirname, '..', 'README.md');
const WORD_COUNT = /\| ([\d,]+) \|/;

module.exports = {
  readWordCount,
  updateWordCount,
};

function readWordCount(dictionary) {
  const row = readLines().find((line) => isDictionaryRow(line, dictionary));
  const match = row?.match(WORD_COUNT);
  return match ? Number(match[1].replaceAll(',', '')) : undefined;
}

function updateWordCount(dictionary, count) {
  const lines = readLines().map((line) => {
    return isDictionaryRow(line, dictionary) ? line.replace(WORD_COUNT, `| ${count.toLocaleString('en')} |`) : line;
  });

  fs.writeFileSync(README_PATH, lines.join('\n'));
}

function readLines() {
  return fs.readFileSync(README_PATH, 'utf8').split('\n');
}

function isDictionaryRow(line, dictionary) {
  return line.includes(`](${dictionary})`);
}
