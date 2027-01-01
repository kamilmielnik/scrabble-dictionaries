const SYLLABLE = /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])?(.*)$/;
const PALATAL_INITIALS = ['j', 'q', 'x'];
const SIBILANT_INITIALS = ['zh', 'ch', 'sh', 'r', 'z', 'c', 's'];
const RHOTIC_SUFFIX = 'r';

const INITIALS = {
  b: 'ㄅ',
  p: 'ㄆ',
  m: 'ㄇ',
  f: 'ㄈ',
  d: 'ㄉ',
  t: 'ㄊ',
  n: 'ㄋ',
  l: 'ㄌ',
  g: 'ㄍ',
  k: 'ㄎ',
  h: 'ㄏ',
  j: 'ㄐ',
  q: 'ㄑ',
  x: 'ㄒ',
  zh: 'ㄓ',
  ch: 'ㄔ',
  sh: 'ㄕ',
  r: 'ㄖ',
  z: 'ㄗ',
  c: 'ㄘ',
  s: 'ㄙ',
};

const FINALS = {
  a: 'ㄚ',
  o: 'ㄛ',
  e: 'ㄜ',
  ai: 'ㄞ',
  ei: 'ㄟ',
  ao: 'ㄠ',
  ou: 'ㄡ',
  an: 'ㄢ',
  en: 'ㄣ',
  ang: 'ㄤ',
  eng: 'ㄥ',
  i: 'ㄧ',
  ia: 'ㄧㄚ',
  ie: 'ㄧㄝ',
  iao: 'ㄧㄠ',
  iu: 'ㄧㄡ',
  ian: 'ㄧㄢ',
  in: 'ㄧㄣ',
  io: 'ㄧㄛ',
  iang: 'ㄧㄤ',
  ing: 'ㄧㄥ',
  iong: 'ㄩㄥ',
  u: 'ㄨ',
  ua: 'ㄨㄚ',
  uo: 'ㄨㄛ',
  uai: 'ㄨㄞ',
  ui: 'ㄨㄟ',
  uan: 'ㄨㄢ',
  un: 'ㄨㄣ',
  uang: 'ㄨㄤ',
  ong: 'ㄨㄥ',
  ü: 'ㄩ',
  üe: 'ㄩㄝ',
  üan: 'ㄩㄢ',
  ün: 'ㄩㄣ',
};

// Finals are spelled differently in syllables that have no initial.
const SYLLABLES_WITHOUT_INITIAL = {
  a: 'a',
  ai: 'ai',
  an: 'an',
  ang: 'ang',
  ao: 'ao',
  e: 'e',
  ei: 'ei',
  en: 'en',
  eng: 'eng',
  o: 'o',
  ou: 'ou',
  wa: 'ua',
  wai: 'uai',
  wan: 'uan',
  wang: 'uang',
  wei: 'ui',
  wen: 'un',
  weng: 'ong',
  wo: 'uo',
  wu: 'u',
  ya: 'ia',
  yan: 'ian',
  yang: 'iang',
  yao: 'iao',
  ye: 'ie',
  yi: 'i',
  yin: 'in',
  ying: 'ing',
  yo: 'io',
  yong: 'iong',
  you: 'iu',
  yu: 'ü',
  yuan: 'üan',
  yue: 'üe',
  yun: 'ün',
};

module.exports = {
  toBopomofo,
};

// Returns undefined for anything that is not a syllable of Standard Chinese.
function toBopomofo(syllable) {
  if (syllable === 'er' || syllable === RHOTIC_SUFFIX) {
    return 'ㄦ';
  }

  if (Object.hasOwn(SYLLABLES_WITHOUT_INITIAL, syllable)) {
    return FINALS[SYLLABLES_WITHOUT_INITIAL[syllable]];
  }

  const [, initial, final] = syllable.match(SYLLABLE);

  if (!initial) {
    return undefined;
  }

  if (final === 'i' && SIBILANT_INITIALS.includes(initial)) {
    return INITIALS[initial];
  }

  const fullFinal = PALATAL_INITIALS.includes(initial) ? final.replace(/^u/, 'ü') : final;
  return Object.hasOwn(FINALS, fullFinal) ? INITIALS[initial] + FINALS[fullFinal] : undefined;
}
