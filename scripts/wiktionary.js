const { createInflector } = require('./inflections');
const { assertNotEmpty, readCompressedLines } = require('./lib');
const { getCategoryPages } = require('./wiktionary-categories');
const { removeMarks } = require('./words');

const UNWANTED_PARTS_OF_SPEECH = new Set([
  'abbrev',
  'affix',
  'character',
  'circumfix',
  'combining_form',
  'infix',
  'interfix',
  'letter',
  'name',
  'phrase',
  'prefix',
  'proverb',
  'punct',
  'romanization',
  'root',
  'suffix',
  'symbol',
  'typographic variant',
]);

// In the English and French editions. The other ones do not have such entries.
const UNWANTED_GLOSS = new RegExp(
  [
    '^(?:pre-|obsolete |archaic |superseded ).*\\bspelling\\b',
    '^(?:ancienne orthographe|(?:orthographe|variante orthographique) (?:ancienne|par contrainte typographique))\\b',
  ].join('|'),
  'i',
);
const SPELLING_TAGS = ['alt-of', 'alternative'];
const UNWANTED_SPELLING_TAGS = ['H-system', 'X-system', 'archaic', 'dated', 'obsolete', 'traditional'];
// Canonical forms have marks that show pronunciation, e.g. stress.
const UNWANTED_FORM_TAGS = new Set([
  'Mistralian',
  'abbreviation',
  'archaic',
  'canonical',
  'class',
  'dated',
  'inflection-template',
  'misspelling',
  'obsolete',
  'romanization',
  'table-tags',
  'virtual',
]);

const INFLECTED_PARTS_OF_SPEECH = new Set(['adj', 'noun', 'verb']);
// Fewer forms are not a complete inflection table.
const MIN_FORMS = 3;

// It marks numerals and abbreviations in Old Church Slavonic.
const TITLO = '\u0483';

module.exports = {
  getWiktionaryWords,
};

// The English edition is the main one. Other editions have words that it lacks, but they do not always say that a spelling
// is outdated, so the English edition has the final say. Every edition can have options of its own. Editions that are not
// published by Kaikki.org have categories instead of a language. Other editions often lack inflected forms, so they can
// be created the way words from the English edition are inflected.
async function getWiktionaryWords({ inflectsNewWords = false, otherEditions = [], ...options }) {
  const { lemmas, unwantedWords, words } = await getEdition({ ...options, hasLemmas: inflectsNewWords });
  const inflect = inflectsNewWords ? createWiktionaryInflector(lemmas) : () => [];

  for (const edition of otherEditions) {
    const getOtherEdition = edition.categories ? getCategoryEdition : getEdition;
    const other = await getOtherEdition({ ...options, ...edition, hasLemmas: inflectsNewWords });
    const newLemmas = other.lemmas.filter(({ word }) => !words.has(word) && !unwantedWords.has(word));

    for (const word of [...other.words, ...newLemmas.flatMap(inflect)]) {
      if (!unwantedWords.has(word)) {
        words.add(word);
      }
    }
  }

  return Array.from(words);
}

function createWiktionaryInflector(lemmas) {
  const inflectors = new Map();

  for (const partOfSpeech of INFLECTED_PARTS_OF_SPEECH) {
    const inflectedLemmas = lemmas.filter(({ forms, pos }) => pos === partOfSpeech && forms.size >= MIN_FORMS);
    inflectors.set(partOfSpeech, createInflector(inflectedLemmas.map(({ forms, word }) => [word, forms])));
  }

  return ({ forms, pos, word }) => (forms.size < MIN_FORMS ? inflectors.get(pos)(word) : []);
}

// Categories are named after parts of speech, e.g. "noun", or in any other way if their words cannot be inflected.
async function getCategoryEdition({ categories, edition, ...spelling }) {
  const pages = await getCategoryPages({ edition, categories });
  const words = new Set();
  const lemmas = [];

  for (const [pos, titles] of pages) {
    for (const word of getPlainWords(titles, spelling)) {
      words.add(word);

      if (INFLECTED_PARTS_OF_SPEECH.has(pos)) {
        lemmas.push({ forms: new Set(), pos, word });
      }
    }
  }

  assertNotEmpty(Array.from(words), `the ${edition} edition of Wiktionary`);
  return { lemmas, words };
}

// Kaikki.org publishes Wiktionary in a machine-readable form, one JSON object per line. Every edition, e.g. "fr", has
// its own names of languages.
async function getEdition({
  edition,
  language,
  hasForms = true,
  hasLemmas = false,
  isWantedEntry = () => true,
  isWantedForm = () => true,
  ...spelling
}) {
  const { ignoredMarks = [] } = spelling;
  const directory = `${edition ? `${edition}wiktionary` : 'dictionary'}/${encodeURIComponent(language)}`;
  const filename = encodeURIComponent(language.replace(/[ -]/g, ''));
  const words = new Set();
  const lemmas = [];
  const headwords = new Set();
  const unwantedEntries = new Set();
  const alternativeForms = new Set();
  const inflectedEntries = new Map();

  await readCompressedLines({
    url: `https://kaikki.org/${directory}/kaikki.org-dictionary-${filename}.jsonl.gz`,
    command: 'gzip',
    onLine: (line) => {
      const entry = JSON.parse(line);
      const word = removeMarks(entry.word, ignoredMarks);

      if (UNWANTED_PARTS_OF_SPEECH.has(entry.pos) || !isWantedEntry(entry)) {
        return;
      }

      if (isAbbreviationOrMisspelling(entry)) {
        unwantedEntries.add(word);
        return;
      }

      const forms = hasForms ? getForms(entry).filter(isWantedForm) : [];
      // Links to words often have marks that titles of entries do not have.
      const baseForms = getBaseForms(entry).map((baseForm) => removeMarks(baseForm, ignoredMarks));

      if (baseForms.length > 0) {
        inflectedEntries.set(word, [...(inflectedEntries.get(word) ?? []), { baseForms, forms }]);
      } else {
        headwords.add(word);
        words.add(word);
        addForms(forms);

        if (hasLemmas) {
          addLemma(entry);
        }
      }
    },
  });

  for (const [word, entries] of inflectedEntries) {
    for (const { baseForms, forms } of entries) {
      if (!baseForms.every((baseForm) => isUnwanted(baseForm))) {
        words.add(word);
        addForms(forms);
      }
    }
  }

  for (const form of alternativeForms) {
    if (!isUnwanted(form)) {
      words.add(form);
    }
  }

  const wantedWords = getPlainWords(words, spelling);
  assertNotEmpty(Array.from(wantedWords), `the ${edition ?? 'en'} edition of Wiktionary for ${language}`);
  const outdatedWords = [...unwantedEntries, ...inflectedEntries.keys()].filter((word) => isUnwanted(word));
  return { lemmas, unwantedWords: getPlainWords(outdatedWords, spelling).difference(wantedWords), words: wantedWords };

  function addLemma({ forms = [], pos, word }) {
    const [plainWord] = getPlainWords([word], spelling);

    if (plainWord && INFLECTED_PARTS_OF_SPEECH.has(pos)) {
      const inflectedForms = getForms({ forms }).filter(({ source }) => source);
      const plainForms = getPlainWords(
        inflectedForms.map(({ form }) => form),
        spelling,
      );
      lemmas.push({ forms: plainForms, pos, word: plainWord });
    }
  }

  function addForms(forms) {
    for (const { form, tags = [] } of forms) {
      (tags.includes('alternative') ? alternativeForms : words).add(removeMarks(form, ignoredMarks));
    }
  }

  // Entries of inflected and alternative forms often do not say that the spelling of the word is outdated.
  function isUnwanted(word, visitedWords = []) {
    if (headwords.has(word) || visitedWords.includes(word)) {
      return false;
    }

    const entries = inflectedEntries.get(word);
    const visited = [...visitedWords, word];
    return entries
      ? entries.every(({ baseForms }) => baseForms.every((baseForm) => isUnwanted(baseForm, visited)))
      : unwantedEntries.has(word);
  }
}

function getPlainWords(entries, { extraLetters = '', ignoredMarks = [], isWantedWord = () => true, script = 'Latin' }) {
  const isInScript = new RegExp(`^[\\p{Script_Extensions=${script}}\\p{M}${extraLetters}]+$`, 'u');
  const plainWords = Array.from(entries)
    .filter((word) => word === word.toLowerCase() && isInScript.test(word) && !word.includes(TITLO))
    .map((word) => removeMarks(word, ignoredMarks))
    .filter(isWantedWord);

  return new Set(plainWords);
}

function isAbbreviationOrMisspelling({ senses = [] }) {
  const isUnwantedSense = ({ glosses = [], tags = [] }) => {
    return (
      tags.includes('misspelling') ||
      (tags.includes('abbreviation') && !tags.includes('contraction')) ||
      isUnwantedSpelling(tags) ||
      UNWANTED_GLOSS.test(glosses[0])
    );
  };

  return senses.length > 0 && senses.every(isUnwantedSense);
}

// Outdated words are wanted, but outdated spellings of other words are not, e.g. "tjempaka" (now "cempaka").
function isUnwantedSpelling(tags) {
  const hasTag = (tag) => tags.includes(tag);
  return SPELLING_TAGS.some(hasTag) && UNWANTED_SPELLING_TAGS.some(hasTag);
}

function getBaseForms({ senses = [] }) {
  const baseForms = senses.map((sense) => sense.form_of?.[0]?.word);
  return baseForms.every(Boolean) ? baseForms : [];
}

function getForms({ forms = [] }) {
  return forms.filter(({ form, tags = [] }) => {
    return form && !tags.some((tag) => UNWANTED_FORM_TAGS.has(tag)) && !isUnwantedSpelling(tags);
  });
}
