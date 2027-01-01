const { countSyllables } = require('./words');

const MAX_ENDING_LENGTH = 7;
// A change has to be shared by almost all of at least this many words with the same ending.
const MIN_WORDS = 20;
const MIN_SHARE = 0.97;

module.exports = {
  createInflector,
};

// Learns from words with known forms how words with the same ending are inflected, e.g. from Swedish "minister,
// ministern" that "-er" can become "-ern". The longest known ending of a word decides. Returns a function, which returns
// only the forms that are almost certain.
function createInflector(paradigms) {
  const endings = countChanges(paradigms);

  for (const [ending, { count, changes }] of endings) {
    const commonChanges = Array.from(changes).filter(([, occurrences]) => occurrences >= count * MIN_SHARE);
    endings.set(ending, count >= MIN_WORDS ? commonChanges.map(([change]) => change.split('>')) : null);
  }

  return (word) => {
    const changes = getEndings(word)
      .map((ending) => endings.get(ending))
      .find(Boolean);

    return (changes ?? [])
      .filter(([removed]) => word.endsWith(removed))
      .map(([removed, added]) => word.slice(0, word.length - removed.length) + added);
  };
}

function countChanges(paradigms) {
  const endings = new Map();

  for (const [word, forms] of paradigms) {
    const wordChanges = new Set(Array.from(forms, (form) => getChange(word, form)));

    for (const ending of getEndings(word)) {
      const { count, changes } = endings.get(ending) ?? { count: 0, changes: new Map() };

      for (const change of wordChanges) {
        changes.set(change, (changes.get(change) ?? 0) + 1);
      }

      endings.set(ending, { count: count + 1, changes });
    }
  }

  return endings;
}

// Words with one syllable are often inflected in their own way, so their endings are separate. The longest ones go first.
function getEndings(word) {
  const prefix = countSyllables(word) > 1 ? '-' : '';
  const length = Math.min(MAX_ENDING_LENGTH, word.length - 1);
  return Array.from({ length }, (_, index) => prefix + word.slice(index - length));
}

function getChange(word, form) {
  let index = 0;

  while (index < word.length && word[index] === form[index]) {
    ++index;
  }

  return `${word.slice(index)}>${form.slice(index)}`;
}
