const SYLLABLES = {
  あ: 'a',
  い: 'i',
  う: 'u',
  え: 'e',
  お: 'o',
  か: 'ka',
  き: 'ki',
  く: 'ku',
  け: 'ke',
  こ: 'ko',
  が: 'ga',
  ぎ: 'gi',
  ぐ: 'gu',
  げ: 'ge',
  ご: 'go',
  さ: 'sa',
  し: 'shi',
  す: 'su',
  せ: 'se',
  そ: 'so',
  ざ: 'za',
  じ: 'ji',
  ず: 'zu',
  ぜ: 'ze',
  ぞ: 'zo',
  た: 'ta',
  ち: 'chi',
  つ: 'tsu',
  て: 'te',
  と: 'to',
  だ: 'da',
  ぢ: 'ji',
  づ: 'zu',
  で: 'de',
  ど: 'do',
  な: 'na',
  に: 'ni',
  ぬ: 'nu',
  ね: 'ne',
  の: 'no',
  は: 'ha',
  ひ: 'hi',
  ふ: 'fu',
  へ: 'he',
  ほ: 'ho',
  ば: 'ba',
  び: 'bi',
  ぶ: 'bu',
  べ: 'be',
  ぼ: 'bo',
  ぱ: 'pa',
  ぴ: 'pi',
  ぷ: 'pu',
  ぺ: 'pe',
  ぽ: 'po',
  ま: 'ma',
  み: 'mi',
  む: 'mu',
  め: 'me',
  も: 'mo',
  ら: 'ra',
  り: 'ri',
  る: 'ru',
  れ: 're',
  ろ: 'ro',
  や: 'ya',
  ゆ: 'yu',
  よ: 'yo',
  わ: 'wa',
  ゐ: 'i',
  ゑ: 'e',
  を: 'o',
  ん: 'n',
  ゔ: 'vu',
};

const SMALL_VOWELS = { ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゎ: 'a' };
const SMALL_Y_VOWELS = { ゃ: 'a', ゅ: 'u', ょ: 'o' };

// Consonants that these syllables have when a small vowel follows them, e.g. "うぃ" is "wi".
const CONSONANTS_BEFORE_SMALL_VOWELS = { い: 'y', う: 'w', く: 'kw', ぐ: 'gw' };

const CONSONANTS_WITH_Y = ['ch', 'j', 'sh'];
const DOUBLE_CONSONANT = 'っ';
const LONG_VOWEL = 'ー';
const VOWELS = 'aiueo';

module.exports = {
  toRomaji,
};

// Uses the Hepburn romanization, with long vowels written the way they are in kana, e.g. "toukyou" and "yuusu".
// Returns undefined for words that cannot be romanized.
function toRomaji(word) {
  let romaji = '';
  let isDoubled = false;

  for (let index = 0; index < word.length; ++index) {
    const character = word[index];

    if (isLongVowel(character, romaji.at(-1)) && !isDoubled) {
      romaji += romaji.at(-1);
      continue;
    }

    if (character === DOUBLE_CONSONANT && !isDoubled) {
      isDoubled = true;
      continue;
    }

    const syllable = getSyllable(character, word[index + 1]);

    if (!syllable || (isDoubled && VOWELS.includes(syllable[0]))) {
      return undefined;
    }

    if (isDoubled) {
      romaji += syllable.startsWith('ch') ? 't' : syllable[0];
      isDoubled = false;
    }

    romaji += syllable;

    if (isContracted(character, word[index + 1])) {
      ++index;
    }
  }

  return isDoubled ? undefined : romaji;
}

function getSyllable(character, nextCharacter) {
  const syllable = SYLLABLES[character];

  if (!isContracted(character, nextCharacter)) {
    return syllable;
  }

  const consonant = syllable.slice(0, -1);
  const consonantWithY = consonant + (CONSONANTS_WITH_Y.includes(consonant) ? '' : 'y');

  if (SMALL_Y_VOWELS[nextCharacter]) {
    return consonantWithY + SMALL_Y_VOWELS[nextCharacter];
  }

  // E.g. "ぴぇ" is "pye".
  const contractedConsonant = syllable.endsWith('i') ? consonantWithY : consonant;
  return (CONSONANTS_BEFORE_SMALL_VOWELS[character] ?? contractedConsonant) + SMALL_VOWELS[nextCharacter];
}

// Small vowels that are the same as the previous one make it longer, e.g. in "まぁ" (maa).
function isLongVowel(character, previousVowel) {
  return character === LONG_VOWEL
    ? VOWELS.includes(previousVowel)
    : Boolean(previousVowel) && SMALL_VOWELS[character] === previousVowel;
}

function isContracted(character, nextCharacter) {
  const vowel = SYLLABLES[character]?.at(-1);
  return Boolean(vowel && (SMALL_Y_VOWELS[nextCharacter] || (SMALL_VOWELS[nextCharacter] ?? vowel) !== vowel));
}
