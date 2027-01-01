const { getText, updateMergedDictionary } = require('./lib');

const WORD_LIST_URL =
  'https://raw.githubusercontent.com/PanderMusubi/klingon/74525dc980e3dd22267521fb1cc4692e27ee84c4/generated/tlh.dic';
const DICTIONARY_URL =
  'https://raw.githubusercontent.com/De7vID/klingon-assistant-data/62007fec5d29cb13d9189cb2a406287c131bcf56';
const DICTIONARY_FILES = [
  ['mem-01-b.xml', 'mem-02-ch.xml', 'mem-03-D.xml', 'mem-04-gh.xml', 'mem-05-H.xml', 'mem-06-j.xml', 'mem-07-l.xml'],
  ['mem-08-m.xml', 'mem-09-n.xml', 'mem-10-ng.xml', 'mem-11-p.xml', 'mem-12-q.xml', 'mem-13-Q.xml', 'mem-14-r.xml'],
  ['mem-15-S.xml', 'mem-16-t.xml', 'mem-17-tlh.xml', 'mem-18-v.xml', 'mem-19-w.xml', 'mem-20-y.xml', 'mem-21-a.xml'],
  ['mem-22-e.xml', 'mem-23-I.xml', 'mem-24-o.xml', 'mem-25-u.xml', 'mem-27-extra.xml'],
].flat();
const ENTRY = /name="entry_name">([^<]+)<\/column>\s*<column name="part_of_speech">([^<]+)</g;
const WANTED_PART_OF_SPEECH = /^(?:adv|conj|excl|n|ques|v)(?!.*\b(?:hyp|name)\b)/;

// Letters of the pIqaD script, which are in the Private Use Area of Unicode.
const PIQAD_WORD = /^[\uf8d0-\uf8e9]{2,}$/u;
const FIRST_PIQAD_LETTER = 0xf8d0;
// In the order of the pIqaD letters.
const ROMAN_LETTERS = [
  ['a', 'b', 'ch', 'D', 'e', 'gh', 'H', 'I', 'j', 'l', 'm', 'n', 'ng'],
  ['o', 'p', 'q', 'Q', 'r', 'S', 't', 'tlh', 'u', 'v', 'w', 'y', "'"],
].flat();
const ROMAN_LETTER = /ch|gh|ng|tlh|./gu;

module.exports = {
  'klingon/piqad.txt': updatePiqad,
};

async function updatePiqad(dictionary) {
  await updateMergedDictionary({
    dictionary,
    sources: [getWordList, getDictionaryWords],
    isWantedWord: (word) => PIQAD_WORD.test(word),
  });
}

async function getWordList() {
  return (await getText(WORD_LIST_URL)).split('\n').map((line) => line.split('/')[0]);
}

async function getDictionaryWords() {
  const words = [];

  for (const filename of DICTIONARY_FILES) {
    const file = await getText(`${DICTIONARY_URL}/${filename}`);

    for (const [, word, partOfSpeech] of file.matchAll(ENTRY)) {
      if (WANTED_PART_OF_SPEECH.test(partOfSpeech)) {
        words.push(toPiqad(word));
      }
    }
  }

  return words;
}

function toPiqad(word) {
  return word.replace(ROMAN_LETTER, (letter) => {
    const index = ROMAN_LETTERS.indexOf(letter);
    return index === -1 ? letter : String.fromCodePoint(FIRST_PIQAD_LETTER + index);
  });
}
