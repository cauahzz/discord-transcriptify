/*
 * Puts the components inside the build. As a dependency, npm would hoist them next to the React of the project that
 * installs the transcript, which may be of another version than the one the transcript draws with, and a component that
 * uses one React inside the other throws.
 */
const { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { dirname, join, relative, sep } = require('node:path');

const NAME = 'discord-message-react';
const dist = join(__dirname, '..', 'dist');
const inside = join(dist, NAME);

rmSync(inside, { recursive: true, force: true });
cpSync(join(dirname(require.resolve(`${NAME}/package.json`)), 'dist', 'cjs'), inside, { recursive: true });

const imported = new RegExp(`(["'])${NAME}(?:/([\\w-]+))?\\1`, 'g');
const filesOf = (folder) =>
  readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return path === inside ? [] : filesOf(path);
    return /\.(?:js|d\.ts)$/.test(entry.name) ? [path] : [];
  });

for (const file of filesOf(dist)) {
  const source = readFileSync(file, 'utf8');
  const result = source.replace(imported, (_, quote, part = 'index') => {
    const path = relative(dirname(file), join(inside, part)).split(sep).join('/');
    return `${quote}${path.startsWith('.') ? path : `./${path}`}${quote}`;
  });
  if (result !== source) writeFileSync(file, result);
}

// a path that leads nowhere stops the build here
require(join(dist, 'index.js'));
