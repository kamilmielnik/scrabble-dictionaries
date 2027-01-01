const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

// The Vietnamese alphabet does not have "f", "j", "w" and "z".
const LETTERS = /^[abcdeghiklmnopqrstuvxyàáâãèéêìíòóôõùúýăđĩũơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]+$/;
const TONE_ON_SECOND_VOWEL = /(?<!q)(o[ae]|uy)([\u0300\u0301\u0303\u0309\u0323])$/;

module.exports = {
  'vietnamese/hunspell-wiktionary.txt': updateHunspellWiktionary,
};

async function updateHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      async () => (await getSyllables()).flatMap((syllable) => [syllable, moveTone(syllable)]),
      () =>
        getWiktionaryWords({
          language: 'Vietnamese',
          otherEditions: [{ edition: 'vi', hasForms: false, language: 'Tiếng Việt' }],
        }),
    ],
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

function getSyllables() {
  return getHunspellWords({
    url: 'https://raw.githubusercontent.com/wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/vi/index',
  });
}

// There are two accepted ways to place tone marks, e.g. "hoá" and "hóa". The source has only the first one.
function moveTone(word) {
  return word.normalize('NFD').replace(TONE_ON_SECOND_VOWEL, ([first, second, tone]) => first + tone + second);
}
