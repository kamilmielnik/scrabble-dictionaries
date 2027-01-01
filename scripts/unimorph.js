const { getText } = require('./lib');
const { removeMarks } = require('./words');

const PROPER_NOUN = 'PROPN';

module.exports = {
  getUnimorphWords,
};

// UniMorph lists inflected forms of words from Wiktionary, one form per line: lemma, form, grammatical features.
// It does not have words that are not inflected, e.g. conjunctions, so they have to come from another source.
async function getUnimorphWords(url, ignoredMarks = []) {
  const file = await getText(url);

  return file
    .split('\n')
    .map((line) => line.split('\t'))
    .filter(([lemma, form, features]) => form && isLowercase(lemma) && !features?.startsWith(PROPER_NOUN))
    .flatMap(([lemma, form]) => [lemma, form])
    .filter(isLowercase)
    .map((word) => removeMarks(word, ignoredMarks));
}

function isLowercase(word) {
  return word === word.toLowerCase();
}
