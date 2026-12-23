// Node reads a .js file by the nearest package.json, so each build says which kind of module it holds
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');

const dist = join(__dirname, '..', 'dist');
for (const [folder, type] of [
  ['cjs', 'commonjs'],
  ['esm', 'module'],
]) {
  writeFileSync(join(dist, folder, 'package.json'), `${JSON.stringify({ type })}\n`);
}

// the stylesheet is written once, in the source, and reaches a page as a file or as text
writeFileSync(join(dist, 'styles.css'), `${require('../dist/cjs/styles.js').styles.trim()}\n`);
