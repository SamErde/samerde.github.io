import {copyFileSync, readFileSync} from 'node:fs';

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

copyFileSync('scripts/about-redirect-fallback.html', 'build/aboutme/index.html');
