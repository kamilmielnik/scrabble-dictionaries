const { getText, getZipEntries, saveDictionary } = require('./lib');
const { isPlayableWord } = require('./words');

// Longer abbreviations are rare.
const MAX_ABBREVIATION_LENGTH = 3;
const PREFIX = 'PFX';
const SUFFIX = 'SFX';

module.exports = {
  checkHunspell,
  expandHunspell,
  getHunspellWords,
  isUnlikelyAbbreviation,
  updateHunspellDictionary,
};

async function updateHunspellDictionary({ dictionary, isWantedWord = isPlayable, ...options }) {
  const words = await getHunspellWords({ ...options, isWantedWord });
  saveDictionary({ dictionary, file: words.join('\n'), isWantedWord });
}

// Some dictionaries accept billions of words. Only correct ones out of the attested words are returned, if they are given.
//
// Spell checkers accept more than game dictionaries, so some affixes have to be left out, e.g. attached pronouns.
async function getHunspellWords({
  url,
  name = '',
  encoding,
  hasByteFlags = false,
  attestedWords,
  getStem,
  getWord = (word) => word,
  isWantedAffix,
  isWantedEntry,
  isWantedWord = isPlayable,
}) {
  const [aff, dic] = await getHunspellFiles({ url, name, encoding, hasByteFlags });
  const options = { getStem, isWantedAffix, isWantedEntry };
  const forms = attestedWords ? checkHunspell(aff, dic, attestedWords, options) : expandHunspell(aff, dic, options);
  const words = new Set();

  for (const form of forms) {
    const word = getWord(form);

    if (isWantedWord(word)) {
      words.add(word);
    }
  }

  return Array.from(words);
}

function isPlayable(word) {
  return isPlayableWord(word);
}

// Many short entries are abbreviations and foreign words. They have no affixes and no diacritics.
function isUnlikelyAbbreviation({ word, flags }) {
  return word.length > MAX_ABBREVIATION_LENGTH || flags.size > 0 || !/^[a-z]+$/.test(word);
}

// The URL is either of an archive or of the files, without their extensions.
async function getHunspellFiles({ url, name, encoding, hasByteFlags }) {
  const extensions = ['.aff', '.dic'];

  if (hasByteFlags) {
    return [decodeByteFlags(await getText(`${url}.aff`, 'latin1')), await getText(`${url}.dic`)];
  }

  if (!url.endsWith('.xpi')) {
    return Promise.all(extensions.map((extension) => getText(url + extension)));
  }

  const files = [];

  for (const extension of extensions) {
    files.push(...(await getZipEntries(url, (entry) => entry.path.endsWith(name + extension), encoding)));
  }

  return files;
}

// Some files are in UTF-8, except for flags, which are single bytes. The given file has every byte as a character.
function decodeByteFlags(aff) {
  return aff
    .replaceAll('\u00a0', '\ue000') // It would be mistaken for a separator.
    .split('\n')
    .map((line) => {
      const [, flag, rest] = line.match(/^([PS]FX \S+)(.*)$/) || [];
      return flag ? flag + Buffer.from(rest, 'latin1').toString('utf8') : line;
    })
    .join('\n');
}

// Generates every word that a Hunspell dictionary accepts, except for compounds, which can be infinitely long.
// Words with capital letters are proper nouns and abbreviations, so they are left out.
function* expandHunspell(
  aff,
  dic,
  { getStem = (word) => word, isWantedAffix = () => true, isWantedEntry = () => true } = {},
) {
  const { entries, forbiddenWords, rules } = parseHunspell(aff, dic, { getStem, isWantedAffix, isWantedEntry });
  const { needAffix } = rules.options;

  for (const { word, flags } of entries) {
    for (const form of expandWord(word, flags)) {
      if (!forbiddenWords.has(form) && form === form.toLowerCase()) {
        yield form;
      }
    }
  }

  function* expandWord(word, flags) {
    if (!flags.has(needAffix)) {
      yield word;
    }

    for (const suffix of getAffixes(SUFFIX, flags, word)) {
      const suffixed = applyAffix(word, suffix);

      if (isComplete(rules, [suffix])) {
        yield suffixed;
      }

      yield* expandPrefixes(word, flags, [suffix], suffixed);

      for (const secondSuffix of getAffixes(SUFFIX, suffix.flags, suffixed)) {
        const suffixes = [suffix, secondSuffix];
        const twiceSuffixed = applyAffix(suffixed, secondSuffix);

        if (isComplete(rules, suffixes)) {
          yield twiceSuffixed;
        }

        yield* expandPrefixes(word, flags, suffixes, twiceSuffixed);
      }
    }

    for (const prefix of getAffixes(PREFIX, flags, word)) {
      if (isComplete(rules, [prefix])) {
        yield applyAffix(word, prefix);
      }

      // A prefix can allow suffixes that the word does not have on its own.
      for (const suffix of getAffixes(SUFFIX, prefix.flags, word)) {
        if (prefix.isCrossProduct && suffix.isCrossProduct && isComplete(rules, [suffix, prefix])) {
          yield applyAffix(applyAffix(word, suffix), prefix);
        }
      }
    }
  }

  function* expandPrefixes(word, flags, suffixes, suffixed) {
    if (!suffixes.every(({ isCrossProduct }) => isCrossProduct)) {
      return;
    }

    const allFlags = new Set([...flags, ...suffixes.flatMap((suffix) => Array.from(suffix.flags))]);

    for (const prefix of getAffixes(PREFIX, allFlags, suffixed)) {
      if (prefix.isCrossProduct && isComplete(rules, [...suffixes, prefix])) {
        yield applyAffix(suffixed, prefix);
      }
    }
  }

  function* getAffixes(type, flags, word) {
    for (const flag of flags) {
      for (const affix of rules.affixes[type].get(flag) || []) {
        const hasStrip = type === PREFIX ? word.startsWith(affix.strip) : word.endsWith(affix.strip);

        if (hasStrip && canApplyAffix(rules, word, affix)) {
          yield affix;
        }
      }
    }
  }
}

// Finds the given words that a Hunspell dictionary accepts. The same words are accepted that `expandHunspell` generates.
function* checkHunspell(aff, dic, words, options) {
  const { entries, forbiddenWords, rules } = parseHunspell(aff, dic, options);
  const { needAffix } = rules.options;
  const allSuffixes = Array.from(rules.affixes[SUFFIX].values()).flat();
  const prefixes = groupBy(Array.from(rules.affixes[PREFIX].values()).flat(), ({ add }) => add);
  const suffixes = groupBy(allSuffixes, ({ add }) => add);
  const suffixesByNextFlag = new Map();
  const entriesByWord = groupBy(entries, ({ word }) => word);

  for (const word of words) {
    if (word === word.toLowerCase() && !forbiddenWords.has(word) && isCorrect(word)) {
      yield word;
    }
  }

  function isCorrect(word) {
    if (getEntries(word).some(({ flags }) => !flags.has(needAffix)) || isCorrectSuffixed(word)) {
      return true;
    }

    return findAffix(prefixes, word, (prefix, unprefixed) => {
      const isCorrectPrefixed = getEntries(unprefixed).some(({ flags }) => flags.has(prefix.flag));
      return (isCorrectPrefixed && isComplete(rules, [prefix])) || isCorrectSuffixed(unprefixed, prefix);
    });
  }

  function isCorrectSuffixed(word, prefix) {
    return findAffix(suffixes, word, (lastSuffix, stem) => {
      if (prefix && !(prefix.isCrossProduct && lastSuffix.isCrossProduct)) {
        return false;
      }

      return isCorrectStem(stem, [lastSuffix], prefix) || isCorrectTwiceSuffixed(stem, lastSuffix, prefix);
    });
  }

  function isCorrectTwiceSuffixed(word, lastSuffix, prefix) {
    const firstSuffixes = getSuffixesBefore(lastSuffix);

    if (firstSuffixes.size === 0 || !canApplyAffix(rules, word, lastSuffix)) {
      return false;
    }

    return findAffix(firstSuffixes, word, (firstSuffix, stem) => {
      const isAllowed = !prefix || firstSuffix.isCrossProduct;
      return isAllowed && isCorrectStem(stem, [firstSuffix, lastSuffix], prefix);
    });
  }

  function isCorrectStem(stem, stemSuffixes, prefix) {
    const [{ flag }] = stemSuffixes;
    const affixes = prefix ? [...stemSuffixes, prefix] : stemSuffixes;

    return getEntries(stem).some(({ flags }) => {
      const isPrefixAllowed =
        !prefix || flags.has(prefix.flag) || stemSuffixes.some((suffix) => suffix.flags.has(prefix.flag));
      // A prefix can allow suffixes that the word does not have on its own.
      const isAllowedByPrefix = stemSuffixes.length === 1 && prefix?.flags.has(flag) && flags.has(prefix.flag);
      return ((flags.has(flag) && isPrefixAllowed) || isAllowedByPrefix) && isComplete(rules, affixes);
    });
  }

  function getSuffixesBefore({ flag }) {
    if (!suffixesByNextFlag.has(flag)) {
      const previousSuffixes = allSuffixes.filter(({ flags }) => flags.has(flag));
      suffixesByNextFlag.set(
        flag,
        groupBy(previousSuffixes, ({ add }) => add),
      );
    }

    return suffixesByNextFlag.get(flag);
  }

  function getEntries(word) {
    return entriesByWord.get(word) ?? [];
  }

  // Calls the function with every affix that the word can have and with the word that it can be added to.
  function findAffix(affixes, word, isMatching) {
    for (let length = 0; length <= word.length; ++length) {
      const add = affixes === prefixes ? word.slice(0, length) : word.slice(word.length - length);

      for (const affix of affixes.get(add) ?? []) {
        const stem = removeAffix(word, affix);

        // Conditions are the slowest to check.
        if (isMatching(affix, stem) && canApplyAffix(rules, stem, affix)) {
          return true;
        }
      }
    }

    return false;
  }
}

function parseHunspell(
  aff,
  dic,
  { getStem = (word) => word, isWantedAffix = () => true, isWantedEntry = () => true } = {},
) {
  const rules = parseAff(aff, isWantedAffix);
  const { forbidden, onlyInCompound } = rules.options;
  const entries = parseDic(dic, rules).map((entry) => ({ ...entry, word: getStem(entry.word) }));

  return {
    entries: entries.filter(({ word, description, flags }) => {
      const isExcluded = flags.has(forbidden) || flags.has(onlyInCompound) || word !== word.toLowerCase();
      return !isExcluded && isWantedEntry({ word, description, flags });
    }),
    forbiddenWords: new Set(entries.filter(({ flags }) => flags.has(forbidden)).map(({ word }) => word)),
    rules,
  };
}

function isComplete({ options: { circumfix, forbidden, needAffix, onlyInCompound } }, affixes) {
  const isAllowed = affixes.every((affix) => !affix.flags.has(onlyInCompound) && !affix.flags.has(forbidden));
  const isStandalone = affixes.some((affix) => !affix.flags.has(needAffix));
  const circumfixTypes = new Set(affixes.filter((affix) => affix.flags.has(circumfix)).map(({ type }) => type));
  return isAllowed && isStandalone && circumfixTypes.size !== 1;
}

function canApplyAffix({ options: { fullStrip } }, word, { condition, strip }) {
  const canStrip = fullStrip ? word.length >= strip.length : word.length > strip.length;
  return canStrip && condition.test(word);
}

function applyAffix(word, { type, strip, add }) {
  return type === PREFIX ? add + word.slice(strip.length) : word.slice(0, word.length - strip.length) + add;
}

function removeAffix(word, { type, strip, add }) {
  return type === PREFIX ? strip + word.slice(add.length) : word.slice(0, word.length - add.length) + strip;
}

function groupBy(items, getKey) {
  const groups = new Map();

  for (const item of items) {
    const key = getKey(item);

    if (groups.has(key)) {
      groups.get(key).push(item);
    } else {
      groups.set(key, [item]);
    }
  }

  return groups;
}

function parseAff(aff, isWantedAffix) {
  const lines = aff
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/));
  const getOption = (name) => lines.find(([key]) => key === name)?.[1];
  const parseFlags = createFlagsParser(getOption('FLAG'), lines.filter(([key]) => key === 'AF').slice(1));
  const getFlag = (name) => Array.from(parseFlags(getOption(name), { isAlias: false }))[0];
  const descriptions = lines.filter(([key]) => key === 'AM').slice(1);
  const affixes = { [PREFIX]: new Map(), [SUFFIX]: new Map() };
  const crossProducts = new Map();

  for (const [type, rawFlag, strip, rawAdd, condition, ...description] of lines) {
    if (type !== PREFIX && type !== SUFFIX) {
      continue;
    }

    const [flag] = parseFlags(rawFlag, { isAlias: false });
    const isHeader = !crossProducts.has(type + flag);

    if (isHeader) {
      crossProducts.set(type + flag, strip === 'Y');
      affixes[type].set(flag, []);
      continue;
    }

    const [add, flags] = splitFlags(rawAdd);

    const affix = {
      add: add === '0' ? '' : add,
      condition: parseCondition(type, condition),
      description: resolveDescription(description.join(' '), descriptions),
      flag,
      flags: parseFlags(flags),
      isCrossProduct: crossProducts.get(type + flag),
      strip: strip === '0' ? '' : strip,
      type,
    };

    if (isWantedAffix(affix)) {
      affixes[type].get(flag).push(affix);
    }
  }

  return {
    affixes,
    options: {
      circumfix: getFlag('CIRCUMFIX'),
      forbidden: getFlag('FORBIDDENWORD'),
      fullStrip: lines.some(([key]) => key === 'FULLSTRIP'),
      needAffix: getFlag('NEEDAFFIX') || getFlag('PSEUDOROOT'),
      onlyInCompound: getFlag('ONLYINCOMPOUND'),
    },
    parseFlags,
  };
}

function createFlagsParser(type, aliases) {
  const parse = (flags) => {
    if (type === 'long') {
      return flags.match(/../gsu) || [];
    }

    return type === 'num' ? flags.split(',').filter(Boolean) : Array.from(flags);
  };

  return (flags = '', { isAlias = aliases.length > 0 } = {}) => {
    return new Set(parse(isAlias && /^\d+$/.test(flags) ? aliases[Number(flags) - 1][1] : flags));
  };
}

// Descriptions can be replaced with their numbers.
function resolveDescription(description, descriptions) {
  return descriptions[Number(description) - 1]?.slice(1).join(' ') ?? description;
}

function parseCondition(type, condition = '.') {
  const pattern = condition.replace(/\[(\^?)([^\]]*)\]|[\\^$*+?(){}|/[\]]/g, (match, negation, characters) => {
    return characters ? `[${negation}${characters.replace(/[\\^\-[]/g, '\\$&')}]` : `\\${match}`;
  });
  return new RegExp(type === PREFIX ? `^${pattern}` : `${pattern}$`, 'u');
}

function parseDic(dic, { parseFlags }) {
  return dic
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .slice(1)
    .filter((line) => line.trim() !== '' && !line.startsWith('\t'))
    .map((line) => {
      const [entry, ...description] = line.split(/\t| +(?=[a-z]{2}:)/);
      const [word, flags] = splitFlags(entry.trim());
      return { word, description: description.join(' '), flags: parseFlags(flags?.split(/\s/)[0]) };
    });
}

function splitFlags(entry) {
  const [word, flags] = entry.split(/(?<!\\)\//);
  return [word.replaceAll('\\/', '/'), flags];
}
