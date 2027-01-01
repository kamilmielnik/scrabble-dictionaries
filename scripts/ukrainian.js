const { readCompressedLines, saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

const APOSTROPHE = "'";
const UNWANTED_TAGS = ['abbr', 'bad', 'foreign', 'prop', 'subst'];

module.exports = {
  'ukrainian/vesum.txt': updateVesum,
};

async function updateVesum(dictionary) {
  const words = new Set();
  const isWantedWord = (word) => isPlayableWord(word, APOSTROPHE);

  await readCompressedLines({
    url: 'https://github.com/brown-uk/dict_uk/releases/download/v6.8.6/dict_corp_vis.txt.bz2',
    command: 'bzip2',
    onLine: (line) => {
      const [form, tags = ''] = line.trim().split(' ');

      if (isWantedWord(form) && form === form.toLowerCase() && !hasUnwantedTag(tags)) {
        words.add(form);
      }
    },
  });

  saveDictionary({ dictionary, file: Array.from(words).join('\n'), isWantedWord });
}

function hasUnwantedTag(tags) {
  return tags.split(':').some((tag) => UNWANTED_TAGS.includes(tag));
}
