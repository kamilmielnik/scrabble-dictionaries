const { getSubtitleWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const SOURCE_URL =
  'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/eu/index';
const LETTERS = /^[a-zçñü]+$/;
// Flags of suffixes that can be attached only to other suffixes.
const MIN_SECOND_SUFFIX_FLAG = 360;
const MAX_SECOND_SUFFIX_FLAG = 999;
// Suffixes of participles and verbal nouns, e.g. "-tu" and "-tze", have one of these flags.
const VERB_FLAGS = ['365', '368'];
const VERB_SUFFIX = /^(?:ak?|ko|ta|tako)$/;

module.exports = {
  'basque/xuxen-wiktionary.txt': updateXuxenWiktionary,
};

async function updateXuxenWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      getCommonWords,
      getAttestedWords,
      () =>
        getWiktionaryWords({
          language: 'Basque',
          inflectsNewWords: true,
          otherEditions: [
            { edition: 'fr', language: 'Basque' },
            { edition: 'pl', language: 'język baskijski' },
            { edition: 'ru', language: 'Баскский' },
          ],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

function getCommonWords() {
  return getHunspellWords({ url: SOURCE_URL, isWantedAffix: isCommonAffix });
}

// Suffixes can be attached to other suffixes. All of the combinations would take several gigabytes.
function isCommonAffix({ add, flag, flags }) {
  if (flags.size > 0) {
    return VERB_FLAGS.some((verbFlag) => flags.has(verbFlag));
  }

  const isSecondSuffix = Number(flag) >= MIN_SECOND_SUFFIX_FLAG && Number(flag) <= MAX_SECOND_SUFFIX_FLAG;
  return !isSecondSuffix || VERB_SUFFIX.test(add);
}

// Words with any of the suffixes, if they are known to be used.
async function getAttestedWords() {
  const attestedWords = await getSubtitleWords('eu');
  return getHunspellWords({ url: SOURCE_URL, attestedWords });
}
