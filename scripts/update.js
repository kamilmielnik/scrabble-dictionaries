const catalan = require('./catalan');
const danish = require('./danish');
const dutch = require('./dutch');
const english = require('./english');
const estonian = require('./estonian');
const finnish = require('./finnish');
const french = require('./french');
const german = require('./german');
const icelandic = require('./icelandic');
const indonesian = require('./indonesian');
const ipaEnglish = require('./ipa-english');
const italian = require('./italian');
const japaneseHiragana = require('./japanese-hiragana');
const japaneseRomaji = require('./japanese-romaji');
const lojban = require('./lojban');
const navi = require('./navi');
const norwegian = require('./norwegian');
const persian = require('./persian');
const pinyin = require('./pinyin');
const polish = require('./polish');
const portuguese = require('./portuguese');
const romanian = require('./romanian');
const spanish = require('./spanish');
const swedish = require('./swedish');
const thai = require('./thai');
const turkish = require('./turkish');
const ukrainian = require('./ukrainian');
const zhuyin = require('./zhuyin');

const dictionaries = {
  ...catalan,
  ...danish,
  ...dutch,
  ...english,
  ...estonian,
  ...finnish,
  ...french,
  ...german,
  ...icelandic,
  ...indonesian,
  ...ipaEnglish,
  ...italian,
  ...japaneseHiragana,
  ...japaneseRomaji,
  ...lojban,
  ...navi,
  ...norwegian,
  ...persian,
  ...pinyin,
  ...polish,
  ...portuguese,
  ...romanian,
  ...spanish,
  ...swedish,
  ...thai,
  ...turkish,
  ...ukrainian,
  ...zhuyin,
};

run();

// A dictionary that cannot be updated does not prevent the other ones from being updated.
async function run() {
  const failures = [];

  for (const [dictionary, update] of Object.entries(dictionaries)) {
    try {
      await update(dictionary);
    } catch (error) {
      console.error(error);
      failures.push(`FAIL  ${dictionary}: ${error.message}`);
    }
  }

  if (failures.length > 0) {
    console.log(`\nCannot update ${failures.length} of ${Object.keys(dictionaries).length} dictionaries:`);
    console.log(failures.join('\n'));
    process.exitCode = 1;
  }
}
