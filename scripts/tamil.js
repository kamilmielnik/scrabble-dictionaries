const { getBibleWords } = require('./corpora');
const { getHunspellWords } = require('./hunspell');
const { getText, readCompressedLines, saveDictionary } = require('./lib');
const { getWiktionaryWords } = require('./wiktionary');
const { isPlayableWord } = require('./words');

const TAMIL_LEXICON_URL =
  'https://raw.githubusercontent.com/rprabhu/TamilDictionary/f3bb907b4652d29f3f848de8117d7db31f417125/json';
const TAMIL_LEXICON_VOLUMES = 24;
const TEXT_WORDS_URL =
  'https://raw.githubusercontent.com/KaniyamFoundation/all_tamil_words/a8eeb4b0cea35c515f17224e669c774d535fed46/words_and_frequency.tar.bz2';

// Vowels, consonants with an optional sign of a vowel, and aytham.
const TAMIL_WORD = /^(?:[அ-ஔஃ]|[க-ஹ][\u0bbe-\u0bcd]?)+$/;
// Consonants added to the end of a word because of the next one, e.g. "அந்தப் பெண்".
const LINKING_CONSONANT = /[கசதப]\u0bcd$/;
const LINKING_CONSONANT_LENGTH = 2;

const MIN_TEXT_OCCURRENCES = 5;
const MIN_STEM_LENGTH = 3;
const MAX_REMOVED_LENGTH = 3;
const MAX_ADDED_LENGTH = 14;
// An ending is common when this many different words have it.
const MIN_WORDS_WITH_ENDING = 50;

module.exports = {
  'tamil/dictionaries-texts.txt': updateDictionariesTexts,
};

async function updateDictionariesTexts(dictionary) {
  const knownWords = await getKnownWords();
  const textWords = await getTextWords(knownWords);
  const words = [...knownWords, ...getInflectedWords(knownWords, textWords)];
  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: isTamilWord });
}

async function getKnownWords() {
  const words = [
    ...(await getHunspellWords({
      url: 'https://addons.mozilla.org/firefox/downloads/file/4270186/tamil_spell_checker_for_firefo-0.4.3resigned1.xpi',
    })),
    ...(await getWiktionaryWords({
      language: 'Tamil',
      otherEditions: [{ edition: 'ta', categories: { all: /^தமிழ்$/ } }],
      script: 'Tamil',
    })),
    ...(await getLexiconWords()),
  ].filter(isTamilWord);
  const knownWords = new Set(words);

  return new Set(words.filter((word) => !knownWords.has(removeLinkingConsonant(word))));
}

// The Tamil Lexicon of the University of Madras. Every volume is an object with headwords and their definitions.
async function getLexiconWords() {
  const words = [];

  for (let volume = 1; volume <= TAMIL_LEXICON_VOLUMES; ++volume) {
    const url = `${TAMIL_LEXICON_URL}/v${String(volume).padStart(2, '0')}.json`;
    words.push(...Object.keys(JSON.parse(await getText(url))));
  }

  return words.map((word) => word.trim().normalize('NFC'));
}

// Rare words in texts are often misspelled, but not in the Bible. Known words are left out.
async function getTextWords(knownWords) {
  const occurrences = new Map();

  await readCompressedLines({
    url: TEXT_WORDS_URL,
    command: 'bzip2',
    onLine: (line) => {
      const [text, count] = line.split(',');
      const word = text.trim().normalize('NFC');

      // The archive has headers of files between the lines.
      if (isTamilWord(word) && Number(count) > 0) {
        const baseWord = getBaseWord(word);
        occurrences.set(baseWord, (occurrences.get(baseWord) ?? 0) + Number(count));
      }
    },
  });

  const bibleWords = new Set((await getBibleWords('tam-tam2017')).filter(isTamilWord).map(getBaseWord));
  const words = Array.from(occurrences.keys()).filter((word) => {
    return occurrences.get(word) >= MIN_TEXT_OCCURRENCES && !bibleWords.has(word);
  });

  return [...bibleWords, ...words].filter((word) => !knownWords.has(word));

  function getBaseWord(word) {
    return knownWords.has(word) ? word : (removeLinkingConsonant(word) ?? word);
  }
}

// Tamil words have hundreds of inflected forms, which no source lists. Texts have them, but also names, foreign words and
// misspellings, so only known words with endings that many other words have are wanted.
function getInflectedWords(knownWords, textWords) {
  const removedEndings = getRemovedEndings(knownWords);
  const stemsByEnding = new Map();

  for (const word of textWords) {
    for (const { ending, stem } of getPossibleEndings(word, removedEndings)) {
      if (!stemsByEnding.has(ending)) {
        stemsByEnding.set(ending, new Set());
      }

      stemsByEnding.get(ending).add(stem);
    }
  }

  return textWords.filter((word) => {
    return getPossibleEndings(word, removedEndings).some(({ ending }) => {
      return stemsByEnding.get(ending).size >= MIN_WORDS_WITH_ENDING;
    });
  });
}

// Words can lose their last letters when an ending is added, e.g. "மரம்" and "மரத்தை". Returns the lost letters for every
// beginning of a known word.
function getRemovedEndings(knownWords) {
  const removedEndings = new Map();

  for (const word of knownWords) {
    for (let length = 0; length <= MAX_REMOVED_LENGTH && word.length - length >= MIN_STEM_LENGTH; ++length) {
      const stem = word.slice(0, word.length - length);
      removedEndings.set(stem, [...(removedEndings.get(stem) ?? []), word.slice(stem.length)]);
    }
  }

  return removedEndings;
}

function getPossibleEndings(word, removedEndings) {
  const endings = [];

  for (let length = Math.max(MIN_STEM_LENGTH, word.length - MAX_ADDED_LENGTH); length < word.length; ++length) {
    const stem = word.slice(0, length);
    const added = word.slice(length);

    for (const removed of removedEndings.get(stem) ?? []) {
      if (removed[0] !== added[0]) {
        endings.push({ ending: `${removed}>${added}`, stem: stem + removed });
      }
    }
  }

  return endings;
}

function removeLinkingConsonant(word) {
  return LINKING_CONSONANT.test(word) ? word.slice(0, -LINKING_CONSONANT_LENGTH) : undefined;
}

function isTamilWord(word) {
  return isPlayableWord(word) && TAMIL_WORD.test(word);
}
