import assert from 'node:assert/strict';

function normalizeText(text) {
  return text.trim().replace(/\s+/g, ' ');
}

function checkSectionLink(href, label, base, expected, readPage) {
  const path = expected.pathname;
  const url = href && URL.parse(href, base);
  assert.ok(url && url.origin === expected.origin && url.pathname === path,
    `${label} must point to the same article at ${path}`);
  assert.ok(url.hash, `${label} must include a section fragment for ${path}`);

  let $article;
  try {
    $article = readPage(path);
  } catch (error) {
    throw new Error(`${label} could not read ${path}: ${error.message}`, {cause: error});
  }

  // Only count elements in the document tree, excluding inert <template> contents.
  const targets = $article('[id], a[name]').filter((_, element) =>
    $article(element).closest('html').length > 0);
  const matchingIds = (id) => targets.filter((_, element) => element.attribs.id === id);
  let id = url.hash.slice(1);
  let matches = matchingIds(id);
  // Browsers try the literal fragment (including legacy named anchors) before decoding it.
  if (!matches.length && id.includes('%')) {
    const namedAnchors = targets.filter('a[name]').filter((_, element) => element.attribs.name === id);
    assert.ok(!namedAnchors.length, `${label} points to a named anchor instead of an ID in ${path}`);
    try {
      id = decodeURIComponent(id);
    } catch (error) {
      throw new Error(`${label} has an invalid fragment for ${path}`, {cause: error});
    }
    matches = matchingIds(id);
  }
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

  const homepage = site + '/';
  const base = URL.parse($('head base[href]').first().attr('href') ?? homepage, homepage) ?? homepage;
  const linkedArticles = new Set();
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
      candidates = summary ? candidates.filter(([, article]) =>
        article.updateSummary !== undefined && normalizeText(article.updateSummary) === summary) : [];
    }
    if (candidates.length > 1) {
      const date = row.children('time').attr('datetime');
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date ?? '') && new Date(date).toJSON()?.slice(0, 10) === date;
      candidates = validDate ? candidates.filter(([, article]) => article.updateDate === date) : [];
    }
    const destination = href && URL.parse(href, base);
    // Identical visible updates can belong to different listed articles.
    const selected = candidates.length === 1 ? candidates[0] :
      candidates.find(([path]) => destination?.href === site + path);
    assert.ok(selected,
      `${title}: title link ${JSON.stringify(href)} could not identify one listed article from ${matching.map(([path]) => path).join(', ') || 'the published titles'}`);
    const [path] = selected;
    const expected = new URL(site + path);
    assert.ok(destination?.href === expected.href,
      `${title}: title link ${JSON.stringify(href)} must open ${path} at the beginning`);
    assert.ok(!linkedArticles.has(path), `${title}: title link ${JSON.stringify(href)} repeats the article ${path}`);
    linkedArticles.add(path);

    for (const link of row.find('a').not(titleLink)) {
      const sectionHref = $(link).attr('href');
      const label = `${title}: section link ${JSON.stringify(sectionHref)}`;
      checkSectionLink(sectionHref, label, base, expected, readPage);
    }
  }
}
