const fs = require('fs');
const path = require('path');
const { getText, updateDictionary } = require('./lib');

const DOWNLOAD_PAGE_URL = 'https://sjp.pl/sl/growy/';
const README_PATH = path.join(__dirname, '..', 'polish', 'README.md');

module.exports = updatePolish;

async function updatePolish() {
  const { date, url } = await findRelease();

  await updateDictionary({
    language: 'polish',
    filename: 'sjp.txt',
    url,
    isWantedEntry: (entry) => entry.path === 'slowa.txt',
  });

  updateReleaseDate(date);
}

// The archive name contains its release date, so it changes with every release.
async function findRelease() {
  const page = await getText(DOWNLOAD_PAGE_URL);
  const match = page.match(/href="(sjp-(\d{4})(\d{2})(\d{2})\.zip)"/);

  if (!match) {
    throw new Error(`Cannot find the dictionary archive on ${DOWNLOAD_PAGE_URL}`);
  }

  const [, filename, year, month, day] = match;
  return { date: `${year}-${month}-${day}`, url: new URL(filename, DOWNLOAD_PAGE_URL).href };
}

function updateReleaseDate(date) {
  const readme = fs.readFileSync(README_PATH, 'utf8');
  fs.writeFileSync(README_PATH, readme.replace(/^- Release: .*$/m, `- Release: ${date}`));
}
