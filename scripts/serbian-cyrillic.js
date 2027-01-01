const LETTERS = {
  a: 'а',
  b: 'б',
  v: 'в',
  g: 'г',
  d: 'д',
  đ: 'ђ',
  e: 'е',
  ž: 'ж',
  z: 'з',
  i: 'и',
  j: 'ј',
  k: 'к',
  l: 'л',
  m: 'м',
  n: 'н',
  o: 'о',
  p: 'п',
  r: 'р',
  s: 'с',
  t: 'т',
  ć: 'ћ',
  u: 'у',
  f: 'ф',
  h: 'х',
  c: 'ц',
  č: 'ч',
  š: 'ш',
  lj: 'љ',
  nj: 'њ',
  dž: 'џ',
};

const LETTER = /lj|nj|dž|./gu;

// Letters that belong to different parts of a word are not digraphs, e.g. in "injekcija" and "nadživeti".
const SEPARATE_N_AND_J = /(?<=in|kon)j(?=ek[ct]|ug|uk|un[kg])|(?<=^in)j(?=icir)|(?<=van)j(?=ezič)/g;
const SEPARATE_D_AND_Z = /(?<=^(?:na|o|po|pre)d)ž(?=al|anr|ari|eć|iv|nj|up|ur|vak)/g;
const SEPARATOR = '|';

module.exports = {
  toCyrillic,
};

// Returns undefined for words with letters that are not used in Serbian, e.g. "w".
function toCyrillic(word) {
  const letters = word
    .replace(SEPARATE_N_AND_J, `${SEPARATOR}j`)
    .replace(SEPARATE_D_AND_Z, `${SEPARATOR}ž`)
    .match(LETTER)
    .filter((letter) => letter !== SEPARATOR);

  return letters.every((letter) => LETTERS[letter]) ? letters.map((letter) => LETTERS[letter]).join('') : undefined;
}
