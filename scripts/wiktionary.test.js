const { beforeEach, describe, expect, mock, test } = require('bun:test');
const lib = require('./lib');

const files = new Map();

mock.module('./lib', () => ({
  ...lib,
  readCompressedLines: async ({ url, onLine }) => {
    files.get(url).forEach(onLine);
  },
}));

const { getWiktionaryWords } = require('./wiktionary');

describe('getWiktionaryWords', () => {
  beforeEach(() => files.clear());

  test('returns words and their forms without proper nouns, phrases and abbreviations', async () => {
    addEdition('dictionary', [
      { word: 'kot', pos: 'noun', forms: [{ form: 'kota' }, { form: 'pl-decl', tags: ['inflection-template'] }] },
      { word: 'Kraków', pos: 'name' },
      { word: 'krakowski kot', pos: 'noun' },
      { word: 'np', pos: 'adv', senses: [{ tags: ['abbreviation'] }] },
    ]);

    expect(await getWiktionaryWords({ language: 'Polish' })).toEqual(['kot', 'kota']);
  });

  test('leaves out forms of misspelled words, also when links have marks', async () => {
    addEdition('dictionary', [
      { word: 'калач', pos: 'noun', senses: [{}] },
      { word: 'колач', pos: 'noun', senses: [{ tags: ['misspelling'] }] },
      { word: 'колачи', pos: 'noun', senses: [{ form_of: [{ word: 'кола́ч' }] }] },
    ]);

    const options = { ignoredMarks: ['\u0301'], language: 'Polish', script: 'Cyrillic' };
    expect(await getWiktionaryWords(options)).toEqual(['калач']);
  });

  test('adds words from other editions, unless the English one says that they are misspelled', async () => {
    addEdition('dictionary', [
      { word: 'kot', pos: 'noun' },
      { word: 'kod', pos: 'noun', senses: [{ tags: ['misspelling'] }] },
    ]);
    addEdition('frwiktionary', [
      { word: 'kod', pos: 'noun' },
      { word: 'pies', pos: 'noun', forms: [{ form: 'psa' }] },
    ]);

    const otherEditions = [{ edition: 'fr', language: 'Polish' }];
    expect(await getWiktionaryWords({ language: 'Polish', otherEditions })).toEqual(['kot', 'pies', 'psa']);
  });

  test('adds pages from categories of editions that have no language', async () => {
    addEdition('dictionary', [{ word: 'kot', pos: 'noun' }]);
    addTables('pl', {
      linktarget: ["(1,14,'polski_(rzeczownik)'),", "(2,14,'angielski'),", "(3,0,'polski_(rzeczownik)');"],
      categorylinks: ["(10,'','2020-01-01','','page',1,1),", "(11,'','2020-01-01','','page',1,2);"],
      page: ["(10,0,'pies',0,1,0.5),", "(11,0,'dog',0,1,0.5),", "(12,0,'inny',0,1,0.5);"],
    });

    const otherEditions = [{ edition: 'pl', categories: { noun: /^polski_/ } }];
    expect(await getWiktionaryWords({ language: 'Polish', otherEditions })).toEqual(['kot', 'pies']);
  });

  test('inflects words from other editions like the ones from the English edition', async () => {
    const stems = Array.from('bcdfghjklmnpqrstvwxz', (letter) => `${letter}astan`);
    addEdition(
      'dictionary',
      stems.map((stem) => ({
        word: `${stem}a`,
        pos: 'noun',
        forms: ['y', 'ami', 'ach'].map((ending) => ({ form: stem + ending, source: 'declension' })),
      })),
    );
    addEdition('frwiktionary', [{ word: 'montana', pos: 'noun' }]);

    const otherEditions = [{ edition: 'fr', language: 'Polish' }];
    const words = await getWiktionaryWords({ inflectsNewWords: true, language: 'Polish', otherEditions });
    expect(words.slice(-4)).toEqual(['montana', 'montany', 'montanami', 'montanach']);
  });

  test('fails when an edition has no words', async () => {
    addEdition('dictionary', [{ word: 'Kraków', pos: 'name' }]);
    expect(getWiktionaryWords({ language: 'Polish' })).rejects.toThrow('No words');
  });
});

function addEdition(directory, entries) {
  const url = `https://kaikki.org/${directory}/Polish/kaikki.org-dictionary-Polish.jsonl.gz`;
  files.set(
    url,
    entries.map((entry) => JSON.stringify(entry)),
  );
}

function addTables(edition, tables) {
  for (const [table, lines] of Object.entries(tables)) {
    files.set(
      `https://dumps.wikimedia.org/${edition}wiktionary/latest/${edition}wiktionary-latest-${table}.sql.gz`,
      lines,
    );
  }
}
