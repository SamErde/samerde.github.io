import {existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const build = fileURLToPath(new URL('../build/', import.meta.url));
const partOne = '2026-01-26-setting-up-your-powershell-development-environment-part-1';
const graph = '2026-03-18-new-microsoft-graph-sovereign-cloud-partner-environments';
const joinPath = '2024-12-09-Revisiting-Join-Path-in-PowerShell';
const aliases = [
  [partOne + '-copy', partOne],
  [graph.replace('sovereign', 'soverign'), graph],
  [joinPath.toLowerCase(), joinPath],
];

for (const [alias, target] of aliases) {
  const destination = join(build, target, 'index.html');
  const directory = join(build, alias);
  const output = join(directory, 'index.html');
  if (!existsSync(destination)) throw new Error('Missing redirect target: ' + target);
  const url = '/' + target + '/';
  const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Article moved · Day 3 Bits</title>
<link rel="canonical" href="https://day3bits.com${url}">
<script>location.replace(${JSON.stringify(url)} + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0;url=${url}">
</head><body><a href="${url}">Continue to the article</a></body></html>
`;
  if (existsSync(output)) {
    // On case-insensitive filesystems the lowercase URL already serves the article.
    if (realpathSync.native(output) === realpathSync.native(destination)) continue;
    if (readFileSync(output, 'utf8') === page) continue;
    throw new Error('Redirect would replace an existing page: ' + alias);
  }
  mkdirSync(directory, {recursive: true});
  writeFileSync(output, page);
}
