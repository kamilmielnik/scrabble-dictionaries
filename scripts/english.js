const { updateIpaDict } = require('./ipa-dict');
const { getText, saveDictionary, updateTextDictionary } = require('./lib');

const DOLPH_URL = 'https://raw.githubusercontent.com/dolph/dictionary/233d25a56b9ac8bef906916ccf091a976995cce0';

const ENABLE2K_URL =
  'https://raw.githubusercontent.com/danvk/hybrid-boggle/1a87cec388c82b2e0957ea205921bc56ab426dc3/wordlists/enable2k.txt';

const SOURCE_URL =
  'https://raw.githubusercontent.com/kord/scrabble-lookup/f19fc4766ab630fcb3fbbf6200bcf46aa057b21b/data';

const SCRABBLEWORDS_URL =
  'https://raw.githubusercontent.com/scrabblewords/scrabblewords/1170d075c02cb534aa0874c8edb246fc7343da58/words';

const YAWL_URL =
  'https://raw.githubusercontent.com/elasticdog/yawl/86875d75eec0cb6a4e098247151a8a25266e2266/yawl-0.3.2.03/word.list';

const WOW24_URL = 'https://wordgameplayers.org/wp-content/uploads/2024/03/FINAL-WOW24-Full-Alphabetical.txt';

module.exports = {
  'english/cd.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'British/CD.txt'),
  'english/csw12.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'British/CSW12.txt'),
  'english/csw15.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'British/CSW15.txt'),
  'english/csw19.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'British/CSW19.txt'),
  'english/csw22.txt': (dictionary) => updateTextDictionary({ dictionary, url: `${SOURCE_URL}/CSW22.txt` }),
  'english/csw24.txt': updateCsw24,
  'english/enable.txt': (dictionary) => updateTextDictionary({ dictionary, url: `${DOLPH_URL}/enable1.txt` }),
  'english/enable2k.txt': (dictionary) => updateTextDictionary({ dictionary, url: ENABLE2K_URL }),
  'english/ipa-dict.txt': updateIpaDict,
  'english/nswl2018.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/NSWL2018.txt'),
  'english/nswl2020.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/NSWL2020.txt'),
  'english/nswl2023.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/NSWL2023.txt'),
  'english/nwl2018.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/NWL2018.txt'),
  'english/nwl2020.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/NWL2020.txt'),
  'english/nwl2023.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/NWL2023.txt'),
  'english/ospd.txt': (dictionary) => updateTextDictionary({ dictionary, url: `${DOLPH_URL}/ospd.txt` }),
  'english/ospd4.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/OSPD4.txt'),
  'english/ospd4.1.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/OSPD4.1.txt'),
  'english/ospd5.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/OSPD5.txt'),
  'english/oswi.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'British/OSWI.txt'),
  'english/otcwl2014.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/OTCWL2014.txt'),
  'english/otcwl2016.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/OTCWL2016.txt'),
  'english/owl.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/OWL.txt'),
  'english/owl2.1.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/OWL2.1.txt'),
  'english/popular.txt': (dictionary) => updateTextDictionary({ dictionary, url: `${DOLPH_URL}/popular.txt` }),
  'english/sowpods.txt': (dictionary) => updateTextDictionary({ dictionary, url: `${SOURCE_URL}/sowpods.txt` }),
  'english/sswl2015.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/SSWL2015.txt'),
  'english/sswl2016.txt': (dictionary) => updateDictionaryWithDefinitions(dictionary, 'North-American/SSWL2016.txt'),
  'english/twl06.txt': (dictionary) => updateTextDictionary({ dictionary, url: `${SOURCE_URL}/twl06.txt` }),
  'english/webster-second.txt': updateWebsterSecond,
  'english/words-with-friends.txt': (dictionary) => {
    return updateTextDictionary({ dictionary, url: `${SCRABBLEWORDS_URL}/North-American/WWF.txt` });
  },
  'english/wow24.txt': (dictionary) => updateTextDictionary({ dictionary, url: WOW24_URL }),
  'english/yawl.txt': (dictionary) => updateTextDictionary({ dictionary, url: YAWL_URL }),
};

// The source has the complete CSW22 and the changes made to it in CSW24.
async function updateCsw24(dictionary) {
  const csw22 = await getLines(`${SOURCE_URL}/CSW22.txt`);
  const added = await getLines(`${SOURCE_URL}/csw-diffs/csw24.added.txt`);
  const removed = new Set(await getLines(`${SOURCE_URL}/csw-diffs/csw24.removed.txt`));
  const words = [...csw22, ...added].filter((word) => !removed.has(word));

  saveDictionary({ dictionary, file: words.join('\n') });
}

async function updateDictionaryWithDefinitions(dictionary, path) {
  await updateTextDictionary({
    dictionary,
    url: `${SCRABBLEWORDS_URL}/${path}`,
    // Every word is followed by its definition.
    getWord: (line) => line.split(' ')[0],
  });
}

async function updateWebsterSecond(dictionary) {
  await updateTextDictionary({
    dictionary,
    url: `${DOLPH_URL}/unix-words`,
    // Words with capital letters are proper nouns.
    getWord: (line) => (/[A-Z]/.test(line) ? '' : line),
  });
}

async function getLines(url) {
  const file = await getText(url);
  return file.split(/\r?\n/);
}
