// one page with everything in it, to open from a file or to give to a test
const { buildSync } = require('esbuild');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

/** @param mode - `development` is where React says what is wrong, and runs every effect twice */
exports.buildPage = function buildPage(file, mode = 'production') {
  const { outputFiles } = buildSync({
    entryPoints: [join(__dirname, 'page.tsx')],
    bundle: true,
    write: false,
    format: 'iife',
    target: 'es2020',
    jsx: 'transform',
    define: { 'process.env.NODE_ENV': JSON.stringify(mode) },
    minify: true,
  });
  // an end of script inside of a text would end the page's own
  const script = outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>discord-message-editor</title>
    <style>
      body { margin: 0; padding: 24px; background: #0c0c0e; font-family: system-ui, sans-serif; }
      #root { max-width: 1180px; margin: 0 auto; }
      @media (max-width: 700px) { body { padding: 0; } }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script>${script}</script>
  </body>
</html>
`;
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, page);
  return file;
};

if (require.main === module) {
  const file = join(__dirname, 'out', 'index.html');
  exports.buildPage(file);
  console.log(file);
}
