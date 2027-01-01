const { getHunspellWords } = require('./hunspell');
const { updateMergedDictionary } = require('./lib');
const { getUnimorphWords } = require('./unimorph');
const { getWiktionaryWords } = require('./wiktionary');
const { hasVowel, isPlayableWord } = require('./words');

const LETTERS = /^[ա-ֆև]+$/;
// "Sun", "form", "important" and "passenger" with separated letters of "և", but not e.g. "բարեվարք" and "պղնձեվահան".
const SEPARATED_EV = /(?<=(?<![բդգ])ար|(?<!պղն)ձ|կար(?=եվոր)|ուղ(?=եվոր))եվ/g;
// Adverbs, numerals, pronouns, conjunctions, adpositions, particles, interjections and modal words.
const OTHER_PARTS_OF_SPEECH =
  /^Հայերեն_(?:մակբայներ|թվականներ|դերանուններ|շաղկապներ|կապեր|մասնիկներ|ձայնարկություններ|եղանակավորող_բառեր)$/;

module.exports = {
  'armenian/unimorph-hunspell-wiktionary.txt': updateUnimorphHunspellWiktionary,
};

async function updateUnimorphHunspellWiktionary(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [
      () =>
        getUnimorphWords('https://raw.githubusercontent.com/unimorph/hye/8d404710b0451dae1576d3aaf77c91e638eff66b/hye'),
      () =>
        getHunspellWords({
          url: 'https://addons.mozilla.org/firefox/downloads/file/4270201/armenian_spell_checker_diction-0.34.2resigned1.xpi',
        }),
      () =>
        getWiktionaryWords({
          language: 'Armenian',
          inflectsNewWords: true,
          otherEditions: [
            { edition: 'pl', language: 'język ormiański' },
            { edition: 'ru', hasForms: false, language: 'Армянский' },
            {
              edition: 'hy',
              categories: {
                adj: /^Հայերեն_ածականներ$/,
                noun: /^Հայերեն_գոյականներ$/,
                verb: /^Հայերեն_բայեր$/,
                other: OTHER_PARTS_OF_SPEECH,
              },
            },
          ],
          script: 'Armenian',
        }),
    ],
    cleanWords: (words) => withoutClassicalSpelling(words.map(joinEv)),
    isWantedWord: (word) => isPlayableWord(word) && hasVowel(word) && LETTERS.test(word),
  });
}

// The reformed spelling has one letter instead of "եւ".
function joinEv(word) {
  return word.replaceAll('եւ', 'և').replace(SEPARATED_EV, 'և');
}

// Some words are spelled both in the classical and in the reformed way, e.g. "ազատութիւն" and "ազատություն".
function withoutClassicalSpelling(words) {
  const allWords = new Set(words);
  return words.filter((word) => {
    const reformedWord = getReformedSpelling(word);
    return word === reformedWord || !allWords.has(reformedWord);
  });
}

function getReformedSpelling(word) {
  return word
    .replace(/(?<=.)է/g, 'ե')
    .replace(/(?<=.)օ/g, 'ո')
    .replace(/իւ/g, 'յու')
    .replace(/ոյ(?=.)/g, 'ույ')
    .replace(/եա(?=լ|մբ|նց)/g, 'յա')
    .replace(/(?<=...[ցն])այ$/, 'ա');
}
