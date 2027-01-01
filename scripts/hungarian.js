const { getSubtitleWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getUnimorphWords } = require('./unimorph');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const INFLECTION = /^(?:is:|$)/;
const RARE_INFLECTION = /POSSESSEE|FAMILIAR|WISH/;

const SOURCE = {
  url: 'https://raw.githubusercontent.com/LibreOffice/dictionaries/79195b017e6d70151337856c59e7d13d311d6630/hu_HU/hu_HU',
  hasByteFlags: true,
};
const UNIMORPH_URL = 'https://raw.githubusercontent.com/unimorph/hun/20d5e04211bbab3dd689c99637356a8eab7c5fd7/hun';
const LETTERS = /^[a-záéíóöőúüű]+$/;

module.exports = {
  'hungarian/hunspell-unimorph-wiktionary.txt': updateHunspellUnimorphWiktionary,
};

async function updateHunspellUnimorphWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () => getHunspellWords({ ...SOURCE, isWantedAffix: isCommonSuffix }),
      getAttestedWords,
      () => getUnimorphWords(UNIMORPH_URL),
      () =>
        getWiktionaryWords({
          language: 'Hungarian',
          inflectsNewWords: true,
          otherEditions: [
            { edition: 'pl', language: 'język węgierski' },
            { edition: 'ru', hasForms: false, language: 'Венгерский' },
          ],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

// Words with any of the suffixes, if they are known to be used.
async function getAttestedWords() {
  const attestedWords = await getSubtitleWords('hu');
  return getHunspellWords({ ...SOURCE, attestedWords });
}

// All combinations of suffixes would make over 40 million words, which would take over 600 MB. These are the common
// ones: a single suffix, a plural with a case, and a possessive in the accusative.
function isCommonSuffix({ description }) {
  const [first, second, ...others] = description.replace(/ \+$/, '').split(' ');

  if (!INFLECTION.test(first) || RARE_INFLECTION.test(description) || others.length > 0) {
    return false;
  }

  return !second || first === 'is:PLUR' || (first.startsWith('is:POSS_') && second === 'is:ACC');
}
