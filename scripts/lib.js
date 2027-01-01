const { spawn } = require('child_process');
const { https } = require('follow-redirects');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createInterface } = require('readline');
const { buffer } = require('stream/consumers');
const { pipeline } = require('stream/promises');
const { setTimeout: sleep } = require('timers/promises');
const unzipper = require('unzipper');
const locales = require('./locales');
const { updateWordCount } = require('./readme');
const { extractWords } = require('./words');

const ROOT = path.join(__dirname, '..');
const MAX_WORD_COUNT_DROP = 0.95;
const DOWNLOAD_TIMEOUT = 900_000;
// Servers that stop responding are not worth waiting for the whole timeout.
const INACTIVITY_TIMEOUT = 30_000;
const MAX_DOWNLOAD_ATTEMPTS = 3;
const RETRY_DELAY = 5_000;

module.exports = {
  assertNotEmpty,
  getText,
  getZipEntries,
  readCompressedLines,
  saveDictionary,
  updateDictionary,
  updateMergedDictionary,
  updateTextDictionary,
};

async function updateDictionary({ dictionary, url, encoding, isWantedEntry }) {
  const files = await getZipEntries(url, isWantedEntry, encoding);
  saveDictionary({ dictionary, file: files.join('\n') });
}

async function updateTextDictionary({ dictionary, url, getWord = (line) => line, isWantedWord }) {
  const file = await getText(url);
  saveDictionary({ dictionary, file: file.split('\n').map(getWord).join('\n'), isWantedWord });
}

// Every source is a function that returns words. They run one by one, because some of them need a lot of memory.
// Words that depend on the ones from the other sources are fixed or removed by `cleanWords`.
async function updateMergedDictionary({ dictionary, sources, cleanWords = (words) => words, isWantedWord }) {
  const words = new Set();

  for (const getWords of sources) {
    const sourceWords = Array.from(await getWords());
    assertNotEmpty(sourceWords, `a source of ${dictionary}`);

    for (const word of sourceWords) {
      words.add(word);
    }
  }

  saveDictionary({ dictionary, file: cleanWords(Array.from(words)).join('\n'), isWantedWord });
}

// Other sources would hide that one of them is broken.
function assertNotEmpty(words, source) {
  if (words.length === 0) {
    throw new Error(`No words from ${source}`);
  }
}

function saveDictionary({ dictionary, file, isWantedWord }) {
  const language = path.dirname(dictionary);
  const words = extractWords(file, locales[language], isWantedWord);
  assertWordCount(dictionary, words.length);
  fs.writeFileSync(path.join(ROOT, dictionary), words.join('\n'));
  updateWordCount(dictionary, words.length);
  console.log(`Saved ${words.length} words to ${dictionary}`);
}

// Protects dictionaries from being overwritten when a source is broken, e.g. empty or replaced with an error page.
function assertWordCount(dictionary, count) {
  const filePath = path.join(ROOT, dictionary);
  const previousCount = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8').split('\n').length : 0;

  if (count === 0 || count < previousCount * (1 - MAX_WORD_COUNT_DROP)) {
    throw new Error(`Refusing to save: word count would change from ${previousCount} to ${count}`);
  }
}

async function getText(url, encoding = 'utf8') {
  return download(url, async (response) => (await buffer(response)).toString(encoding));
}

async function getZipEntries(url, isWantedEntry, encoding = 'utf8') {
  return withDownloadedFile(url, (filename) => readZipEntries(filename, isWantedEntry, encoding));
}

// Some files are larger than 1 GB when decompressed, so they are processed line by line.
async function readCompressedLines({ url, command, encoding = 'utf8', onLine }) {
  await withDownloadedFile(url, async (filename) => {
    const decompression = spawn(command, ['--decompress', '--stdout', filename]);
    const exitCode = new Promise((resolve, reject) => {
      decompression.on('error', reject);
      decompression.on('close', resolve);
    });

    decompression.stdout.setEncoding(encoding);
    createInterface({ input: decompression.stdout, crlfDelay: Infinity }).on('line', onLine);

    if ((await exitCode) !== 0) {
      throw new Error(`Cannot decompress ${url}`);
    }
  });
}

async function withDownloadedFile(url, readFile) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'scrabble-dictionaries-'));

  try {
    const filename = path.join(tmpDir, 'download');
    await downloadFile(url, filename);
    return await readFile(filename);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

async function downloadFile(url, filename) {
  await download(url, (response) => pipeline(response, fs.createWriteStream(filename)));
}

// Large downloads are sometimes interrupted by the server.
async function download(url, readResponse) {
  for (let attempt = 1; ; ++attempt) {
    try {
      return await tryDownload(url, readResponse);
    } catch (error) {
      if (attempt === MAX_DOWNLOAD_ATTEMPTS) {
        throw error;
      }

      console.log(`${error.message}, trying again`);
      await sleep(RETRY_DELAY);
    }
  }
}

async function tryDownload(url, readResponse) {
  console.log(`Downloading ${url}`);
  const inactivity = new AbortController();
  const timer = setTimeout(() => inactivity.abort(), INACTIVITY_TIMEOUT);
  const signal = AbortSignal.any([inactivity.signal, AbortSignal.timeout(DOWNLOAD_TIMEOUT)]);

  try {
    const response = await get(url, signal);
    response.on('data', () => timer.refresh());
    return await readResponse(response);
  } catch (error) {
    throw new Error(`Cannot download ${url}: ${getFailureReason(error, signal, inactivity.signal)}`, { cause: error });
  } finally {
    clearTimeout(timer);
  }
}

function getFailureReason(error, signal, inactivitySignal) {
  if (inactivitySignal.aborted) {
    return `no response for ${INACTIVITY_TIMEOUT / 1000} seconds`;
  }

  return signal.aborted ? `timed out after ${DOWNLOAD_TIMEOUT / 1000} seconds` : error.message;
}

function get(url, signal) {
  return new Promise((resolve, reject) => {
    https
      .get(url, { signal }, (response) => {
        if (typeof response.statusCode === 'undefined' || response.statusCode >= 400) {
          response.resume();
          reject(new Error(`HTTP ${response.statusCode}`));
          return;
        }

        if (new URL(response.responseUrl).protocol !== 'https:') {
          response.resume();
          reject(new Error(`refusing insecure redirect to ${response.responseUrl}`));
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
    files.push(new TextDecoder(encoding).decode(buffer));
  }

  return files;
}
