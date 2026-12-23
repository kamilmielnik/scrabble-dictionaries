const catalan = require('./catalan');
const english = require('./english');
const french = require('./french');
const polish = require('./polish');
const romanian = require('./romanian');
const spanish = require('./spanish');

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

async function run() {
  await catalan();
  await english();
  await french();
  await polish();
  await romanian();
  await spanish();
}
