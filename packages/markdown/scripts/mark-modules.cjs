// Node reads a .js file by the nearest package.json, so each build says which kind of module it holds
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');

for (const [folder, type] of [
  ['cjs', 'commonjs'],
  ['esm', 'module'],
]) {
  writeFileSync(join(__dirname, '..', 'dist', folder, 'package.json'), `${JSON.stringify({ type })}\n`);
}
