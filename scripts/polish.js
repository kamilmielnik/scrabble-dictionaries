const { getText, updateDictionary } = require('./lib');

const DOWNLOAD_PAGE_URL = 'https://sjp.pl/sl/growy/';

module.exports = updatePolish;

async function updatePolish() {
  await updateDictionary({
    language: 'polish',
    filename: 'sjp.txt',
    url: await findArchiveUrl(),
    isWantedEntry: (entry) => entry.path === 'slowa.txt',
  });
}

// The archive name contains its release date, so it changes with every release.
async function findArchiveUrl() {
  const page = await getText(DOWNLOAD_PAGE_URL);
  const match = page.match(/href="(sjp-\d+\.zip)"/);

  if (!match) {
    throw new Error(`Cannot find the dictionary archive on ${DOWNLOAD_PAGE_URL}`);
  }

  return new URL(match[1], DOWNLOAD_PAGE_URL).href;
}
