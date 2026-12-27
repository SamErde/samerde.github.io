import {readFileSync, writeFileSync} from 'node:fs';

const alias = new URL('../build/aboutme/index.html', import.meta.url);
const documentStart = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8">`;
const canonical = '    <link rel="canonical" href="/about/" />';
const redirectScript = `  <script>
    window.location.href = '/about/' + window.location.search + window.location.hash;
  </script>`;

// Guard the pinned Docusaurus output before changing this one alias.
const generated = `${documentStart}
    <meta http-equiv="refresh" content="0; url=/about/">
${canonical}
  </head>
${redirectScript}
</html>`;
if (readFileSync(alias, 'utf8').trimEnd() !== generated) {
  throw new Error('Unexpected Docusaurus output in build/aboutme/index.html. Review the About Me redirect template.');
}

writeFileSync(alias, `${documentStart.replace('<html>', '<html lang="en">')}
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <title>About Me has moved</title>
${canonical}
  </head>
  <body>
    <main>
      <h1>About Me has moved</h1>
      <p><a href="/about/">Continue to About Me</a></p>
    </main>
${redirectScript}
  </body>
</html>
`);
