const { readCompressedLines } = require('./lib');

// Every line of the tables is a row. Commas and quotes can be a part of titles.
const CATEGORY = /^\((\d+),14,'(.*)'\)[,;]$/;
const CATEGORY_LINK = /^\((\d+),.*,(\d+)\)[,;]$/;
const PAGE = /^\((\d+),0,'(.*?)',[01],/;
const ESCAPED_CHARACTER = /\\(.)/g;

module.exports = {
  getCategoryPages,
};

// Many editions of Wiktionary are not published by Kaikki.org. Their database dumps have titles of pages with names of
// categories, e.g. "Verboù_brezhonek" (Breton verbs), but not the content of the pages. Returns titles of pages, which
// are in a category that matches the pattern, for every given pattern.
async function getCategoryPages({ edition, categories }) {
  const patterns = Object.entries(categories);
  const pages = new Map(patterns.map(([name]) => [name, new Set()]));
  const namesByCategory = new Map();
  const namesByPage = new Map();

  await readTable(edition, 'linktarget', CATEGORY, ([, category, title]) => {
    const names = patterns.filter(([, pattern]) => pattern.test(unescape(title))).map(([name]) => name);

    if (names.length > 0) {
      namesByCategory.set(category, names);
    }
  });

  await readTable(edition, 'categorylinks', CATEGORY_LINK, ([, page, category]) => {
    const names = namesByCategory.get(category);

    if (names) {
      namesByPage.set(page, [...(namesByPage.get(page) ?? []), ...names]);
    }
  });

  await readTable(edition, 'page', PAGE, ([, page, title]) => {
    for (const name of namesByPage.get(page) ?? []) {
      pages.get(name).add(unescape(title));
    }
  });

  return pages;
}

async function readTable(edition, table, row, onRow) {
  await readCompressedLines({
    url: `https://dumps.wikimedia.org/${edition}wiktionary/latest/${edition}wiktionary-latest-${table}.sql.gz`,
    command: 'gzip',
    onLine: (line) => {
      const match = line.match(row);

      if (match) {
        onRow(match);
      }
    },
  });
}

function unescape(text) {
  return text.replace(ESCAPED_CHARACTER, '$1');
}
