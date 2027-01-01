const { getCroatianWords } = require('./croatian-words');
const { saveDictionary } = require('./lib');

module.exports = {
  'croatian/hrlex-hunspell.txt': updateHrLexHunspell,
};

async function updateHrLexHunspell(dictionary) {
  const words = await getCroatianWords();
  saveDictionary({ dictionary, file: words.join('\n') });
}
