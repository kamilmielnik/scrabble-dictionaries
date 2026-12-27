const { updateDictionary } = require('./lib');

module.exports = {
  'norwegian/nsf2026.txt': updateNsf2026,
};

async function updateNsf2026(dictionary) {
  await updateDictionary({
    dictionary,
    url: 'https://www2.scrabbleforbundet.no/wp-content/uploads/2026/09/nsf2026.txt-1.zip',
    isWantedEntry: (entry) => entry.path === 'nsf2026.txt',
  });
}
