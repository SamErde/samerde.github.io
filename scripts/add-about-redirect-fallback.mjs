import {readFileSync, writeFileSync} from 'node:fs';

const headStartHtml = `  <head>
    <meta charset="UTF-8">`;
const canonicalHtml = '    <link rel="canonical" href="/about/" />';
const redirectScriptHtml = `  <script>
    window.location.href = '/about/' + window.location.search + window.location.hash;
  </script>`;

// Guard the pinned Docusaurus output before changing this one alias.
const generatedHtml = `<!DOCTYPE html>
<html>
${headStartHtml}
    <meta http-equiv="refresh" content="0; url=/about/">
${canonicalHtml}
  </head>
${redirectScriptHtml}
</html>`;
if (readFileSync('build/aboutme/index.html', 'utf8').trimEnd() !== generatedHtml) {
  throw new Error('Unexpected Docusaurus output in build/aboutme/index.html. Review the About Me redirect template.');
}

writeFileSync('build/aboutme/index.html', `<!DOCTYPE html>
<html lang="en">
${headStartHtml}
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <title>About Me has moved</title>
${canonicalHtml}
  </head>
  <body>
    <main>
      <h1>About Me has moved</h1>
      <p><a href="/about/">Continue to About Me</a></p>
    </main>
${redirectScriptHtml}
  </body>
</html>
`);
