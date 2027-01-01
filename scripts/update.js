const { fork } = require('child_process');
const afrikaans = require('./afrikaans');
const angloSaxon = require('./anglo-saxon');
const arabic = require('./arabic');
const armenian = require('./armenian');
const bambara = require('./bambara');
const basque = require('./basque');
const bicolano = require('./bicolano');
const breton = require('./breton');
const bulgarian = require('./bulgarian');
const catalan = require('./catalan');
const cornish = require('./cornish');
const croatian = require('./croatian');
const czech = require('./czech');
const danish = require('./danish');
const dutch = require('./dutch');
const english = require('./english');
const esperanto = require('./esperanto');
const estonian = require('./estonian');
const faroese = require('./faroese');
const finnish = require('./finnish');
const french = require('./french');
const galician = require('./galician');
const german = require('./german');
const greek = require('./greek');
const haitianCreole = require('./haitian-creole');
const hausa = require('./hausa');
const hawaiian = require('./hawaiian');
const hungarian = require('./hungarian');
const icelandic = require('./icelandic');
const igbo = require('./igbo');
const indonesian = require('./indonesian');
const ipaEnglish = require('./ipa-english');
const irish = require('./irish');
const italian = require('./italian');
const japaneseHiragana = require('./japanese-hiragana');
const japaneseRomaji = require('./japanese-romaji');
const klingon = require('./klingon');
const latin = require('./latin');
const latvian = require('./latvian');
const lithuanian = require('./lithuanian');
const lojban = require('./lojban');
const macedonian = require('./macedonian');
const malagasy = require('./malagasy');
const malay = require('./malay');
const maori = require('./maori');
const navi = require('./navi');
const norwegian = require('./norwegian');
const occitan = require('./occitan');
const oldChurchSlavonic = require('./old-church-slavonic');
const persian = require('./persian');
const pinyin = require('./pinyin');
const polish = require('./polish');
const portuguese = require('./portuguese');
const romanian = require('./romanian');
const russian = require('./russian');
const scottishGaelic = require('./scottish-gaelic');
const serbian = require('./serbian');
const slovak = require('./slovak');
const slovenian = require('./slovenian');
const spanish = require('./spanish');
const swedish = require('./swedish');
const tagalog = require('./tagalog');
const tamil = require('./tamil');
const thai = require('./thai');
const tswana = require('./tswana');
const turkish = require('./turkish');
const tuvan = require('./tuvan');
const ukrainian = require('./ukrainian');
const vietnamese = require('./vietnamese');
const volapuk = require('./volapuk');
const welsh = require('./welsh');
const zhuyin = require('./zhuyin');

const dictionaries = {
  ...afrikaans,
  ...angloSaxon,
  ...arabic,
  ...armenian,
  ...bambara,
  ...basque,
  ...bicolano,
  ...breton,
  ...bulgarian,
  ...catalan,
  ...cornish,
  ...croatian,
  ...czech,
  ...danish,
  ...dutch,
  ...english,
  ...esperanto,
  ...estonian,
  ...faroese,
  ...finnish,
  ...french,
  ...galician,
  ...german,
  ...greek,
  ...haitianCreole,
  ...hausa,
  ...hawaiian,
  ...hungarian,
  ...icelandic,
  ...igbo,
  ...indonesian,
  ...ipaEnglish,
  ...irish,
  ...italian,
  ...japaneseHiragana,
  ...japaneseRomaji,
  ...klingon,
  ...latin,
  ...latvian,
  ...lithuanian,
  ...lojban,
  ...macedonian,
  ...malagasy,
  ...malay,
  ...maori,
  ...navi,
  ...norwegian,
  ...occitan,
  ...oldChurchSlavonic,
  ...persian,
  ...pinyin,
  ...polish,
  ...portuguese,
  ...romanian,
  ...russian,
  ...scottishGaelic,
  ...serbian,
  ...slovak,
  ...slovenian,
  ...spanish,
  ...swedish,
  ...tagalog,
  ...tamil,
  ...thai,
  ...tswana,
  ...turkish,
  ...tuvan,
  ...ukrainian,
  ...vietnamese,
  ...volapuk,
  ...welsh,
  ...zhuyin,
};

const [, , selectedDictionary] = process.argv;

if (selectedDictionary) {
  updateDictionary(selectedDictionary);
} else {
  updateAllDictionaries();
}

// A dictionary that cannot be updated does not prevent the other ones from being updated.
async function updateAllDictionaries() {
  const failures = [];

  for (const dictionary of Object.keys(dictionaries)) {
    const reason = await updateInNewProcess(dictionary);

    if (reason) {
      failures.push(`FAIL  ${dictionary}: ${reason}`);
    }
  }

  if (failures.length > 0) {
    console.log(`\nCannot update ${failures.length} of ${Object.keys(dictionaries).length} dictionaries:`);
    console.log(failures.join('\n'));
    process.exitCode = 1;
  }
}

// Some dictionaries need several gigabytes of memory, which is released only when the process ends.
// Returns the reason of the failure, if there was one.
function updateInNewProcess(dictionary) {
  return new Promise((resolve) => {
    let reason;
    const child = fork(__filename, [dictionary]);

    child.on('message', (message) => {
      reason = message;
    });
    child.on('error', (error) => resolve(error.message));
    child.on('close', (code, signal) => {
      resolve(code === 0 ? undefined : (reason ?? `the process ended with ${signal ?? `exit code ${code}`}`));
    });
  });
}

async function updateDictionary(dictionary) {
  try {
    await dictionaries[dictionary](dictionary);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
    process.send?.(error.message);
  }
}
