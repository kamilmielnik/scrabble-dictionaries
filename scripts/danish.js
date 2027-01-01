const { getText, saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

const UNNORMED = 'U';
const UNWANTED_LABELS = new Set(['fork', 'prop', 'præfiks', 'romertal', 'suffiks']);
const COMPOUND_LABEL = 'sms';

module.exports = {
  'danish/cor.txt': updateCor,
};

async function updateCor(dictionary) {
  const file = await getText('https://ordregister.dk/files/cor1.5.1.0.tsv');
  const words = file
    .split('\n')
    .map((line) => line.trimEnd().split('\t'))
    .filter(isWantedForm)
    .map(([, , , , form]) => form)
    .filter((form) => form === form.toLowerCase());

  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord: (word) => isPlayableWord(word) });
}

function isWantedForm([, , , grammar, form, normalization]) {
  if (!form || normalization === UNNORMED) {
    return false;
  }

  const labels = grammar.split('.');
  return !UNWANTED_LABELS.has(labels[0]) && !labels.includes(COMPOUND_LABEL);
}
