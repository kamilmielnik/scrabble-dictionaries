const catalan = require('./catalan');
const english = require('./english');
const french = require('./french');
const german = require('./german');
const persian = require('./persian');
const polish = require('./polish');
const romanian = require('./romanian');
const spanish = require('./spanish');
const turkish = require('./turkish');

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

async function run() {
  await catalan();
  await english();
  await french();
  await german();
  await persian();
  await polish();
  await romanian();
  await spanish();
  await turkish();
}
