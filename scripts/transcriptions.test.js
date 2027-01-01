const { describe, expect, test } = require('bun:test');
const { toRomaji } = require('./romaji');

describe('toRomaji', () => {
  test('converts hiragana', () => {
    expect(['とうきょう', 'ゆーす', 'まっちゃ', 'きって', 'うぃすきー', 'しぇふ'].map(toRomaji)).toEqual([
      'toukyou',
      'yuusu',
      'matcha',
      'kitte',
      'wisukii',
      'shefu',
    ]);
  });

  test('converts small vowels', () => {
    expect(['まぁ', 'ねぇちゃん', 'じゃぁ', 'ふぁ', 'ふぁぁ', 'ぴぇ', 'ちぇ'].map(toRomaji)).toEqual([
      'maa',
      'neechan',
      'jaa',
      'fa',
      'faa',
      'pye',
      'che',
    ]);
  });

  test('returns undefined for words that cannot be romanized', () => {
    expect(['あっ', 'ーあ', 'abc'].map(toRomaji)).toEqual([undefined, undefined, undefined]);
  });
});
