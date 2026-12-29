// Turns the documentation under docs/ into that of a released version.
//
//   npm run release -- 0.8.0 0.9.0
//
// 0.8.0 is the version that was released, 0.9.0 the one docs/ describes next.
//
//   npm run release -- 0.8.1
//
// A patch release has no documentation of its own: the pages of 0.8.0 become
// those of 0.8.1, and docs/ is left alone.
import {execFileSync} from 'node:child_process';
import {readFileSync, renameSync, writeFileSync} from 'node:fs';

const [version, next] = process.argv.slice(2);
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const minor = (v) => v.split('.').slice(0, 2).join('.');
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const isVersion = (v) => /^\d+\.\d+\.\d+$/.test(v ?? '');
if (!isVersion(version)) fail('Usage: npm run release -- <released version> [<next version>], such as 0.8.0 0.9.0');

const versions = read('versions.json');
const dev = read('dev-version.json').version;
if (versions.includes(version)) fail(`${version} already has its documentation.`);

const older = versions.find((v) => minor(v) === minor(version));
if (older) {
  renameSync(`versioned_docs/version-${older}`, `versioned_docs/version-${version}`);
  renameSync(`versioned_sidebars/version-${older}-sidebars.json`, `versioned_sidebars/version-${version}-sidebars.json`);
  writeFileSync('versions.json', JSON.stringify(versions.map((v) => (v === older ? version : v)), null, 2) + '\n');
  console.log(`The documentation of ${older} is now that of ${version}.`);
} else {
  if (version !== dev) fail(`docs/ describes ${dev}, not ${version}. Correct dev-version.json if that is wrong.`);
  if (!isVersion(next) || next === version) fail(`Say which version docs/ describes from now on: npm run release -- ${version} <next version>`);
  execFileSync('npx', ['docusaurus', 'docs:version', version], {stdio: 'inherit'});
  writeFileSync('dev-version.json', JSON.stringify({version: next}) + '\n');
  console.log(`${version} is the current documentation now, and docs/ describes ${next}.`);
}
