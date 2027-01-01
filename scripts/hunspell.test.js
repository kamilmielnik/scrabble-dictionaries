const { describe, expect, test } = require('bun:test');
const { checkHunspell, expandHunspell, isUnlikelyAbbreviation } = require('./hunspell');

describe('expandHunspell', () => {
  test('returns words without affixes', () => {
    expect(expand([], ['dog', 'cat'])).toEqual(['cat', 'dog']);
  });

  test('adds suffixes to words that match their conditions', () => {
    const aff = ['SFX S Y 2', 'SFX S y ies [^aeiou]y', 'SFX S 0 s [^y]'];
    expect(expand(aff, ['dog/S', 'pony/S', 'cat'])).toEqual(['cat', 'dog', 'dogs', 'ponies', 'pony']);
  });

  test('does not strip letters that the word does not have', () => {
    expect(expand(['SFX S Y 1', 'SFX S ab x .'], ['cb/S'])).toEqual(['cb']);
  });

  test('combines prefixes with suffixes only when both allow it', () => {
    const suffix = ['SFX S Y 1', 'SFX S 0 s .'];
    expect(expand(['PFX R Y 1', 'PFX R 0 re .', ...suffix], ['do/RS'])).toEqual(['do', 'dos', 'redo', 'redos']);
    expect(expand(['PFX R N 1', 'PFX R 0 re .', ...suffix], ['do/RS'])).toEqual(['do', 'dos', 'redo']);
  });

  test('adds a second suffix', () => {
    const aff = ['SFX A Y 1', 'SFX A 0 er/B .', 'SFX B Y 1', 'SFX B 0 s .'];
    expect(expand(aff, ['work/A'])).toEqual(['work', 'worker', 'workers']);
  });

  test('skips forbidden words, stems and parts of compounds', () => {
    const aff = ['FORBIDDENWORD F', 'NEEDAFFIX N', 'ONLYINCOMPOUND C', 'SFX S Y 1', 'SFX S 0 s .'];
    expect(expand(aff, ['cat/S', 'cats/F', 'stem/NS', 'part/C'])).toEqual(['cat', 'stems']);
  });

  test('skips words with capital letters', () => {
    expect(expand([], ['Warsaw', 'NATO', 'dog'])).toEqual(['dog']);
  });

  test('supports numeric flags, long flags and aliases', () => {
    expect(expand(['FLAG num', 'SFX 10 Y 1', 'SFX 10 0 s .'], ['dog/10'])).toEqual(['dog', 'dogs']);
    expect(expand(['FLAG long', 'SFX Aa Y 1', 'SFX Aa 0 s .'], ['dog/Aa'])).toEqual(['dog', 'dogs']);
    expect(expand(['AF 1', 'AF S', 'SFX S Y 1', 'SFX S 0 s .'], ['dog/1'])).toEqual(['dog', 'dogs']);
  });

  test('skips unwanted affixes', () => {
    const aff = ['PFX N Y 1', 'PFX N 0 un .', 'SFX S Y 1', 'SFX S 0 s .'];
    expect(expand(aff, ['do/NS'], { isWantedAffix: ({ add }) => add !== 'un' })).toEqual(['do', 'dos']);
  });

  test('changes stems before adding affixes', () => {
    const aff = ['SFX S Y 2', 'SFX S 0 la [^a]', 'SFX S 0 ra a'];
    expect(expand(aff, ['tá/S'], { getStem: (word) => word.replace('á', 'a') })).toEqual(['ta', 'tara']);
  });

  test('passes descriptions of affixes, which can be replaced with their numbers', () => {
    const aff = ['AM 2', 'AM is:PLUR', 'AM is:POSS', 'SFX S Y 2', 'SFX S 0 s . 1', 'SFX S 0 x . 2'];
    const isWantedAffix = ({ description }) => description === 'is:PLUR';
    expect(expand(aff, ['dog/S'], { isWantedAffix })).toEqual(['dog', 'dogs']);
  });

  test('skips short entries that are likely abbreviations', () => {
    const aff = ['SFX S Y 1', 'SFX S 0 s .'];
    const words = ['dog/S', 'cca', 'než', 'dogma'];
    expect(expand(aff, words, { isWantedEntry: isUnlikelyAbbreviation })).toEqual(['dog', 'dogma', 'dogs', 'než']);
  });

  test('skips unwanted entries', () => {
    const isWantedEntry = ({ description }) => description.startsWith('po:');
    expect(expand([], ['dog po:noun', 'cat\tpo:noun', 'xyz'], { isWantedEntry })).toEqual(['cat', 'dog']);
  });
});

describe('checkHunspell', () => {
  const aff = [
    ['FLAG long', 'NEEDAFFIX Na', 'FORBIDDENWORD Fo'],
    ['PFX Re Y 1', 'PFX Re 0 re .', 'PFX No N 1', 'PFX No 0 non .'],
    [
      'SFX Er Y 2',
      'SFX Er 0 er/Ss [^e]',
      'SFX Er e er/Ss e',
      'SFX Ss Y 2',
      'SFX Ss y ies [^aeiou]y',
      'SFX Ss 0 s [^y]',
    ],
  ].flat();
  const dic = ['work/ReErSs', 'make/ErNo', 'pony/Ss', 'stem/NaSs', 'works/Fo', 'Warsaw/Ss'];

  test('returns only correct words', () => {
    expect(check(aff, dic, ['ponies', 'ponys', 'reworkers', 'nonmakers', 'xyz'])).toEqual(['ponies', 'reworkers']);
  });

  test('skips forbidden words, stems and words with capital letters', () => {
    expect(check(aff, dic, ['works', 'stem', 'stems', 'Warsaw', 'warsaw'])).toEqual(['stems']);
  });

  test('accepts the same words that expandHunspell generates', () => {
    const words = expand(aff, dic);
    const incorrectWords = words.flatMap((word) => [`${word}s`, `re${word}`, `non${word}`, word.slice(1)]);
    const candidates = [...words, ...incorrectWords.filter((word) => !words.includes(word))];
    expect(check(aff, dic, candidates)).toEqual(words);
  });
});

function check(aff, dic, words) {
  return Array.from(checkHunspell(aff.join('\n'), [dic.length, ...dic].join('\n'), words)).sort();
}

function expand(aff, dic, options) {
  return Array.from(expandHunspell(aff.join('\n'), [dic.length, ...dic].join('\n'), options)).sort();
}
