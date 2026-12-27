const LETTERS_AND_ELA_GEMINADA = /^(?:\p{L}|l·l)+$/u;

module.exports = {
  compareWords,
  extractWords,
};

function extractWords(file, locale, isWantedWord = isWord) {
  const lines = file.split(/\r?\n/g);
  const words = new Set(
    lines.map((line) => line.trim().toLocaleLowerCase(locale).normalize('NFC')).filter(isWantedWord),
  );

  return Array.from(words).sort(compareWords(locale));
}

function isWord(line) {
  return LETTERS_AND_ELA_GEMINADA.test(line);
}

function compareWords(locale) {
  const { compare } = new Intl.Collator(locale);
  // The collator ignores some characters, e.g. the Persian zero-width non-joiner.
  return (a, b) => compare(a, b) || compareCodeUnits(a, b);
}

function compareCodeUnits(a, b) {
  if (a === b) {
    return 0;
  }

  return a < b ? -1 : 1;
}
