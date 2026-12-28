# Production site regression checks

Use Node 24 and npm 12.2.0. To install the workflow's verified npm version, run `RUNNER_TEMP=/path/to/writable-directory bash scripts/install-ci-npm.sh` from the blog checkout. The setup script uses npm's configured global installation prefix.

CI and GitHub Pages each run the commands below. A failed check stops that workflow before artifact upload. In the Pages workflow, it also prevents deployment. To reproduce the checks locally, run these commands from the blog checkout.

```sh
npm ci
npm exec --no -- audit-ci --config audit-ci.jsonc
npm run test:url-case
npm run test:recent-updates
npm run build
npm run test:site-regression
```

The regression command reads the current `blog/` sources and the completed `build/` directory. It makes no network requests. Use the full production build so the RSS copy and About Me fallback are present. Run the check after generation and before packaging or uploading build artifacts. To inspect a separate build of the same sources, pass `npm run test:site-regression -- --build-dir /path/to/build`.

The checks cover article metadata and local social images, the five newest homepage articles, archive membership and publication order, older pagination, sitemap entries, RSS and Atom content, legacy RSS parity, and the generated redirect targets. They also check project route ownership, the four Projects destinations on the homepage and a nested article, and the configured Giscus discussion identity. Project links are checked in the generated HTML without visiting external destinations. Browser redirect and Giscus hydration checks run separately.

For Recently Updated entries on the generated homepage, each title must open the matching listed article at its canonical path without a query or fragment. Entries with identical update details must have distinct canonical article links. The current homepage renders update summaries as plain text. If an entry includes a section link, it must point to the same article and match exactly one ID in the generated article document. The ID must belong to a heading inside the article body. The check allows the section to be omitted and flags a shortcut pointing to a missing section. `npm run test:recent-updates` exercises valid and invalid section links, plain-text summaries, and an omitted section with isolated fixtures.

`published-site-baseline.json` records the published article URLs and dates reviewed at `27d7a48ddf3c0442c050741eb58befbbdfe548fa`, the three existing article aliases, and the merged About Me alias. Keep the entries when articles change or are retired so accidental removals fail. Add confirmed publication history to the fixture after release, preserving the path spelling in the feed ID. The command also checks current published front matter, so an article can pass the checks before it is added to the historical list.
