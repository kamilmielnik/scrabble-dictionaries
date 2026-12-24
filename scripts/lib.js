const { https } = require('follow-redirects');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { text } = require('stream/consumers');
const { pipeline } = require('stream/promises');
const unzipper = require('unzipper');
const locales = require('./locales');
const { extractWords } = require('./words');

const ROOT = path.join(__dirname, '..');
const MAX_WORD_COUNT_DROP = 0.95;

module.exports = {
  getText,
  saveDictionary,
  updateDictionary,
  updateTextDictionary,
};

async function updateDictionary({ language, filename, url, encoding, isWantedEntry }) {
  const files = await downloadZipEntries(url, isWantedEntry, encoding);
  saveDictionary({ language, filename, file: files.join('\n') });
}

async function updateTextDictionary({ language, filename, url, getWord = (line) => line, isWantedWord }) {
  const file = await getText(url);
  saveDictionary({ language, filename, file: file.split('\n').map(getWord).join('\n'), isWantedWord });
}

function saveDictionary({ language, filename, file, isWantedWord }) {
  const words = extractWords(file, locales[language], isWantedWord);
  const filePath = path.join(ROOT, language, filename);
  assertWordCount(filePath, words.length);
  fs.writeFileSync(filePath, words.join('\n'));
  updateWordCount(`${language}/${filename}`, words.length);
  console.log(`Saved ${words.length} words to ${language}/${filename}`);
}

// Protects dictionaries from being overwritten when a source is broken, e.g. empty or replaced with an error page.
function assertWordCount(filePath, count) {
  const previousCount = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8').split('\n').length : 0;

  if (count === 0 || count < previousCount * (1 - MAX_WORD_COUNT_DROP)) {
    throw new Error(`Refusing to save ${filePath}: word count would change from ${previousCount} to ${count}`);
  }
}

function updateWordCount(dictionary, count) {
  const readmePath = path.join(ROOT, 'README.md');
  const readme = fs.readFileSync(readmePath, 'utf8');
  const lines = readme.split('\n').map((line) => {
    return line.includes(`](${dictionary})`) ? line.replace(/\| [\d,]+ \|/, `| ${count.toLocaleString('en')} |`) : line;
  });

  fs.writeFileSync(readmePath, lines.join('\n'));
}

async function getText(url) {
  return text(await get(url));
}

async function downloadZipEntries(url, isWantedEntry, encoding = 'utf8') {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'scrabble-dictionaries-'));

  try {
    const zipFilename = path.join(tmpDir, 'archive.zip');
    await downloadFile(url, zipFilename);
    return await readZipEntries(zipFilename, isWantedEntry, encoding);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function downloadFile(url, filename) {
  const response = await get(url);
  await pipeline(response, fs.createWriteStream(filename));
}

function get(url) {
  console.log(`Downloading ${url}`);

  return new Promise((resolve, reject) => {
    https
      .get(url, (response) => {
        if (typeof response.statusCode === 'undefined' || response.statusCode >= 400) {
          response.resume();
          reject(new Error(`Cannot download ${url}: HTTP ${response.statusCode}`));
          return;
        }

        if (new URL(response.responseUrl).protocol !== 'https:') {
          response.resume();
          reject(new Error(`Refusing insecure redirect from ${url} to ${response.responseUrl}`));
          return;
        }

        resolve(response);
      })
      .on('error', reject);
  });
}

async function readZipEntries(zipFilename, isWantedEntry, encoding) {
  const directory = await unzipper.Open.file(zipFilename);
  const files = [];

  for (const entry of directory.files.filter(isWantedEntry)) {
    const buffer = await entry.buffer();
    files.push(buffer.toString(encoding));
  }

  return files;
}
