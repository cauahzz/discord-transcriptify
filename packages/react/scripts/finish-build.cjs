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

/*
 * The script of a page holds the source of a function. As text, it is what was tested; left as a call, a bundler could
 * have changed the function by then, and the page would not have the helpers it adds.
 */
const { browserScript, menuScript } = require('../dist/cjs/browserScript.js');
for (const folder of ['cjs', 'esm']) {
  const file = join(dist, folder, 'browserScript.js');
  const lines = Object.entries({ browserScript, menuScript }).map(([name, script]) =>
    folder === 'esm'
      ? `export const ${name} = ${JSON.stringify(script)};`
      : `exports.${name} = ${JSON.stringify(script)};`
  );
  const head =
    folder === 'esm' ? [] : ['"use strict";', 'Object.defineProperty(exports, "__esModule", { value: true });'];
  writeFileSync(file, `${[...head, ...lines].join('\n')}\n`);
}

// the stylesheet is written once, in the source, and reaches a page as a file or as text
writeFileSync(join(dist, 'styles.css'), `${require('../dist/cjs/styles.js').styles.trim()}\n`);
