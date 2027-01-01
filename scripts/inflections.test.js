const { describe, expect, test } = require('bun:test');
const { createInflector } = require('./inflections');

const STEMS = Array.from('bcdfghjklmnpqrstvwxz', (letter) => `${letter}astan`);

describe('createInflector', () => {
  test('inflects words like the ones with the same ending', () => {
    const inflect = createInflector(STEMS.map((stem) => [`${stem}a`, [`${stem}y`, `${stem}ami`]]));
    expect(inflect('montana')).toEqual(['montany', 'montanami']);
  });

  test('prefers the longest known ending', () => {
    const inflect = createInflector([
      ...STEMS.map((stem) => [`${stem}er`, [`${stem}ern`]]),
      ...STEMS.map((stem) => [`${stem}r`, [`${stem}rs`]]),
    ]);

    expect(inflect('fontaner')).toEqual(['fontanern']);
    expect(inflect('fontanr')).toEqual(['fontanrs']);
  });

  test('ignores changes that have exceptions', () => {
    const paradigms = STEMS.map((stem, index) => [`${stem}a`, [`${stem}y`, index < 2 ? `${stem}om` : `${stem}am`]]);
    expect(createInflector(paradigms)('montana')).toEqual(['montany']);
  });

  test('ignores endings of only a few words', () => {
    const inflect = createInflector(STEMS.slice(1).map((stem) => [`${stem}a`, [`${stem}y`]]));
    expect(inflect('montana')).toEqual([]);
  });

  test('does not inflect words with one syllable like longer ones', () => {
    const inflect = createInflector(STEMS.map((stem) => [stem, [`${stem}en`]]));
    expect(inflect('montan')).toEqual(['montanen']);
    expect(inflect('stan')).toEqual([]);
  });
});
