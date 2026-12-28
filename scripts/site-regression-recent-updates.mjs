import assert from 'node:assert/strict';

function normalizeText(text) {
  return text.trim().replace(/\s+/g, ' ');
}

function checkSectionLink(href, label, site, path, readPage) {
  const url = href && URL.parse(href, site + '/');
  assert.ok(url && url.origin === site && url.pathname === path,
    `${label} must point to the same article at ${path}`);
  assert.ok(url.hash, `${label} must include a section fragment for ${path}`);
  let id;
  try {
    id = decodeURIComponent(url.hash.slice(1));
  } catch (error) {
    throw new Error(`${label} has an invalid fragment for ${path}`, {cause: error});
  }

  const $article = readPage(path);
  // Cheerio also exposes IDs inside inert <template> contents. Only count
  // elements in the document tree, including the document element itself.
  const matches = $article('[id]').filter((_, element) =>
    element.attribs.id === id && $article(element).closest('html').length > 0);
  assert.ok(matches.length === 1,
    `${label} must match one ID ${JSON.stringify(id)} in ${path}, found ${matches.length}`);
  assert.ok(matches.parents('article > div#__blog-post-container.markdown').length,
    `${label} points to an ID outside the article body at ${path}`);
  assert.ok(matches.is('h1, h2, h3, h4, h5, h6'),
    `${label} points to a non-heading element in ${path}`);
}

export function checkRecentlyUpdated($, site, articles, readPage) {
  const section = $('main section.homepage-updates, main section[aria-labelledby="recently-updated"]');
  if (!section.length) {
    assert.equal($('main a.homepage-updates-shortcut').length, 0, 'homepage shortcut points to a missing Recently Updated section');
    return;
  }

  assert.equal(section.length, 1, 'expected one Recently Updated section');
  const list = section.children('ul');
  const rows = list.children('li');
  assert.ok(list.length === 1 && rows.length, 'expected a nonempty Recently Updated list');

  for (const element of rows) {
    const row = $(element);
    const heading = row.children('h3');
    const title = normalizeText(heading.text());
    const titleLink = heading.find('a');
    assert.ok(title && titleLink.length === 1, `expected one Recently Updated title link in entry "${normalizeText(row.text())}"`);

    const href = titleLink.attr('href');
    assert.ok(normalizeText(titleLink.text()) === title,
      `${title}: title link ${JSON.stringify(href)} must contain the article title`);
    const matching = [...articles].filter(([, article]) => !article.unlisted && normalizeText(article.title) === title);
    // The visible update details distinguish posts that have the same title.
    let candidates = matching;
    if (candidates.length > 1) {
      const summary = normalizeText(row.children('p').text());
      candidates = candidates.filter(([, article]) =>
        article.updateSummary !== undefined && normalizeText(article.updateSummary) === summary);
    }
    if (candidates.length > 1) {
      const date = row.children('time').attr('datetime');
      candidates = candidates.filter(([, article]) => article.updateDate === date);
    }
    assert.ok(candidates.length === 1,
      `${title}: title link ${JSON.stringify(href)} could not identify one listed article from ${matching.map(([path]) => path).join(', ') || 'the published titles'}`);
    const [[path]] = candidates;
    const expected = site + path;
    assert.ok(href && URL.parse(href, site + '/')?.href === expected,
      `${title}: title link ${JSON.stringify(href)} must open ${path} at the beginning`);

    for (const link of row.find('a').not(titleLink)) {
      const sectionHref = $(link).attr('href');
      const label = `${title}: section link ${JSON.stringify(sectionHref)}`;
      checkSectionLink(sectionHref, label, site, path, readPage);
    }
  }
}
