const fs = require('fs');
const path = require('path');
const locales = require('./locales');
const { readWordCount } = require('./readme');
const { compareWords } = require('./words');

const ROOT = path.join(__dirname, '..');
const MAX_REPORTED_PROBLEMS = 10;

process.exitCode = checkAllDictionaries() ? 0 : 1;

function checkAllDictionaries() {
  let allValid = true;

  for (const language of listLanguages()) {
    if (!locales[language]) {
      report(language, ['missing from scripts/locales.js']);
      allValid = false;
      continue;
    }

    for (const filename of listDictionaries(language)) {
      const dictionary = `${language}/${filename}`;
      const content = fs.readFileSync(path.join(ROOT, dictionary), 'utf8');
      const problems = [...checkContent(content, locales[language]), ...checkWordCount(content, dictionary)];
      report(dictionary, problems);
      allValid &&= problems.length === 0;
    }
  }

  return allValid;
}

function listLanguages() {
  const directories = fs
    .readdirSync(ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'node_modules')
    .map((entry) => entry.name)
    .filter((directory) => listDictionaries(directory).length > 0);

  return Array.from(new Set([...Object.keys(locales), ...directories])).sort();
}

function listDictionaries(language) {
  return fs
    .readdirSync(path.join(ROOT, language))
    .filter((filename) => filename.endsWith('.txt'))
    .sort();
}

function checkContent(content, locale) {
  const compare = compareWords(locale);
  const problems = [];

  if (content.startsWith('﻿')) {
    problems.push('starts with a byte order mark');
  }

  if (content.includes('�')) {
    problems.push('contains invalid UTF-8');
  }

  if (content.includes('\r')) {
    problems.push('contains CR characters');
  }

  if (content.endsWith('\n')) {
    problems.push('ends with a trailing line feed');
  }

  const words = content.split('\n');

  words.forEach((word, index) => {
    const line = index + 1;

    if (word === '') {
      problems.push(`line ${line}: empty`);
    } else if (word !== word.trim()) {
      problems.push(`line ${line}: surrounding whitespace`);
    }

    if (word !== word.toLocaleLowerCase(locale)) {
      problems.push(`line ${line}: not lowercase: ${word}`);
    }

    if (word !== word.normalize('NFC')) {
      problems.push(`line ${line}: not NFC-normalized: ${word}`);
    }

    if (index > 0) {
      const order = compare(words[index - 1], word);

      if (order === 0) {
        problems.push(`line ${line}: duplicate: ${word}`);
      } else if (order > 0) {
        problems.push(`line ${line}: out of order: ${words[index - 1]} > ${word}`);
      }
    }
  });

  return problems;
}

function checkWordCount(content, dictionary) {
  const count = content.split('\n').length;
  const readmeCount = readWordCount(dictionary);

  if (typeof readmeCount === 'undefined') {
    return ['missing from the table in README.md'];
  }

  return readmeCount === count ? [] : [`README.md says ${readmeCount} words, but there are ${count}`];
}

function report(name, problems) {
  if (problems.length === 0) {
    console.log(`OK    ${name}`);
    return;
  }

  console.log(`FAIL  ${name} (${problems.length} problems)`);

  for (const problem of problems.slice(0, MAX_REPORTED_PROBLEMS)) {
    console.log(`      ${problem}`);
  }

  if (problems.length > MAX_REPORTED_PROBLEMS) {
    console.log(`      ... and ${problems.length - MAX_REPORTED_PROBLEMS} more`);
  }
}
