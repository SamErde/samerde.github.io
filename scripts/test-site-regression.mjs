import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {extname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual, parseArgs} from 'node:util';
import {parseBlogFileName} from '@docusaurus/plugin-content-blog/lib/blogUtils.js';
import {validateBlogPostFrontMatter} from '@docusaurus/plugin-content-blog/lib/frontMatter.js';
import {
  DEFAULT_PARSE_FRONT_MATTER,
  GlobExcludeDefault,
  Globby,
  loadFreshModule,
  normalizeUrl,
  parseMarkdownFile,
} from '@docusaurus/utils';
import {load} from 'cheerio';
import {imageSize} from 'image-size';
import sax from 'sax';
import baseline from './published-site-baseline.json' with {type: 'json'};
import {findLocalFile, readLocalFile} from './site-regression-files.mjs';
import {checkRecentlyUpdated} from './site-regression-recent-updates.mjs';

const site = 'https://day3bits.com';
const historicalArticles = new Map(Object.entries(baseline.articles).map(([route, date]) =>
  [new URL(route, site).pathname, {date, feedId: site + route}],
));
const hostedProjects = [
  ['DLLPickle', '/DLLPickle/'],
  ['TheCleaners', '/TheCleaners/'],
  ['PSPreworkout', '/PSPreworkout/']
];
const expectedProjectLinks = [
  ...hostedProjects.map(([name, path]) => [name, site + path]),
  ['Personas', 'https://marketplace.visualstudio.com/items?itemName=SamErde.personas']
];
const projectLinkArticle = '/2026-03-18-new-microsoft-graph-sovereign-cloud-partner-environments/';
const imageExtensions = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp']);
const rssFormat = {
  path: '/rss.xml',
  root: 'rss',
  entries: 'rss > channel > item',
  link: 'link',
  id: 'guid',
  date: 'pubDate',
  summary: 'description',
  content: 'content\\:encoded',
  datePrecisionMs: 1000,
};
const atomFormat = {
  path: '/atom.xml',
  root: 'feed',
  namespace: 'http://www.w3.org/2005/Atom',
  entries: 'feed > entry',
  link: 'link:not([rel]), link[rel="alternate"]',
  id: 'id',
  date: 'updated',
  summary: 'summary',
  content: 'content',
  datePrecisionMs: 1,
};
const postsPerPage = 10;
const homepageArticleCount = 5;
const longDate = new Intl.DateTimeFormat('en-US', {dateStyle: 'long', timeZone: 'UTC'});
const archiveDate = new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric', timeZone: 'UTC'});
const root = fileURLToPath(new URL('../', import.meta.url));
const contentDir = resolve(root, 'blog');
const {values} = parseArgs({options: {'build-dir': {type: 'string'}}});
const buildDir = values['build-dir'] ? resolve(values['build-dir']) : resolve(root, 'build');
const failures = [];

function check(location, verify) {
  try {
    return verify();
  } catch (error) {
    failures.push(`${location}: ${error.message}`);
  }
}

function readOutput(path) {
  return readLocalFile(buildDir, decodeURIComponent(path).replace(/^\/+/, ''), `missing generated file ${path}`);
}

function readPage(path) {
  return load(readOutput(`${path}index.html`));
}

function readXml(path, rootName, namespace) {
  const xml = readOutput(path).toString('utf8');
  const parser = sax.parser(true, {xmlns: true});
  parser.onerror = assert.fail;
  parser.write(xml).close();
  const $ = load(xml, {xmlMode: true});
  const documentRoot = one($.root().children(), 'XML root element');
  equal(documentRoot[0].name, rootName, 'XML root element');
  equal(documentRoot.attr('xmlns'), namespace, 'XML root namespace');
  return $;
}

function one(elements, label) {
  assert.ok(elements.length === 1, `expected one ${label}, found ${elements.length}`);
  return elements;
}

function equal(value, expected, label) {
  assert.ok(isDeepStrictEqual(value, expected),
    `${label}: expected ${JSON.stringify(expected)}, found ${JSON.stringify(value)}`);
}

function absoluteHref(href, label) {
  const protocol = 'https://';
  const message = `${label}: expected an absolute HTTPS URL, found ${JSON.stringify(href)}`;
  assert.equal(typeof href, 'string', message);
  assert.equal(href.slice(0, protocol.length).toLowerCase(), protocol, message);
  const firstAuthorityCharacter = href.charAt(protocol.length);
  assert.ok(firstAuthorityCharacter.trim(), message);
  assert.ok(!['/', '\\', '?', '#'].includes(firstAuthorityCharacter), message);
  const url = URL.parse(href);
  assert.ok(url, message);
  return url.href;
}

function pagePath(href, from) {
  assert.ok(href, `missing URL on ${from}`);
  const url = URL.parse(href, site + from);
  assert.ok(url, `invalid URL ${href} on ${from}`);
  equal(url.origin, site, `origin for URL ${href} on ${from}`);
  equal([url.search, url.hash], ['', ''], `query and fragment for page URL ${href} on ${from}`);
  return url.pathname;
}

function dateValue(value, label) {
  const timestamp = new Date(value).getTime();
  const message = `invalid ${label} ${JSON.stringify(value)}`;
  assert.ok(value, message);
  assert.ok(Number.isFinite(timestamp), message);
  return timestamp;
}

function day(timestamp) {
  return new Date(timestamp).toISOString().slice(0, 10);
}

function checkDate(time, expected, format, label) {
  equal(dateValue(time.attr('datetime'), label), expected, `${label} timestamp`);
  equal(normalizeText(time.text()), format.format(expected), `${label} label`);
}

function normalizeText(value) {
  return value.trim().replace(/\s+/g, ' ');
}

function attribute($, selector, name) {
  return one($.root().find(selector), selector).attr(name);
}

function blogPostings(value) {
  if (!value || typeof value !== 'object') return [];
  const types = [value['@type']].flat();
  const isBlogPosting = types.some((type) => ['BlogPosting', 'https://schema.org/BlogPosting', 'http://schema.org/BlogPosting'].includes(type));
  return [...(isBlogPosting ? [value] : []), ...Object.values(value).flatMap(blogPostings)];
}

async function readArticles() {
  const articles = new Map();
  const files = await Globby('**/*.{md,mdx}', {
    cwd: contentDir,
    ignore: GlobExcludeDefault,
    followSymbolicLinks: false,
  });
  for (const file of files.sort()) {
    const filePath = resolve(contentDir, file);
    const {frontMatter: fields, contentTitle} = await parseMarkdownFile({
      filePath,
      fileContent: readLocalFile(contentDir, file, `missing article source ${file}`).toString('utf8'),
      parseFrontMatter: DEFAULT_PARSE_FRONT_MATTER,
      removeContentTitle: true,
    });
    const frontMatter = validateBlogPostFrontMatter(fields);
    if (frontMatter.draft) continue;

    // Use the generator's filename and front matter rules for new source files.
    // The committed historical expectations are independent of those rules.
    const inferred = parseBlogFileName(file);
    const slug = normalizeUrl(['/', frontMatter.slug ?? inferred.slug]);
    const permalink = `${slug.replace(/\/+$/, '')}/`;
    const path = pagePath(permalink, '/');
    const date = typeof frontMatter.date === 'string' ? `${frontMatter.date}Z` : frontMatter.date;
    const updateDate = frontMatter.last_update?.date;
    const article = {
      title: frontMatter.title ?? contentTitle ?? inferred.text,
      description: frontMatter.description,
      date: date ?? inferred.date,
      unlisted: frontMatter.unlisted,
      updateDate: updateDate instanceof Date ? updateDate.toJSON()?.slice(0, 10) : updateDate,
      updateSummary: typeof frontMatter.update_summary === 'string' ? frontMatter.update_summary : undefined,
      // The current generator normalizes public routes, but structured data
      // still uses the source permalink, which can omit the trailing slash.
      schemaUrl: site + slug,
      feedId: historicalArticles.get(path)?.feedId ?? site + permalink,
    };
    assert.ok(!articles.has(path), `${file}: duplicate article route ${path}`);
    articles.set(path, article);
  }
  return articles;
}

function checkArticle(path, article) {
  const $ = readPage(path);
  const canonical = attribute($, 'head link[rel="canonical"]', 'href');
  equal(absoluteHref(canonical, 'canonical URL'), site + path, 'canonical URL');
  equal(normalizeText(one($('h1'), 'article H1').text()), normalizeText(article.title), 'article H1');
  const description = attribute($, 'head meta[name="description"]', 'content')?.trim();
  assert.ok(description, 'missing article description');
  if (article.description !== undefined) {
    equal(normalizeText(description), normalizeText(article.description), 'article description');
  }
  const imageSource = attribute($, 'head meta[property="og:image"]', 'content');
  assert.ok(imageSource, 'missing social image URL');
  const image = new URL(imageSource, site + path);
  equal(image.origin, site, 'social image origin');
  assert.ok(imageExtensions.has(extname(image.pathname).toLowerCase()), `invalid social image URL ${image.href}`);
  const imageData = readOutput(image.pathname);
  try {
    const {width, height} = imageSize(imageData);
    assert.ok(width > 0 && height > 0, 'missing image dimensions');
  } catch (error) {
    throw new Error(`invalid social image ${image.pathname}: ${error.message}`, {cause: error});
  }

  const date = dateValue(attribute($, 'head meta[property="article:published_time"]', 'content'), 'article publication date');
  if (historicalArticles.has(path)) {
    equal(day(date), historicalArticles.get(path).date, 'original publication date');
  }
  if (article.date !== undefined) {
    equal(date, dateValue(article.date, 'source publication date'), 'article publication timestamp');
  }
  const publication = $('article header time').first();
  assert.ok(publication.length, 'missing visible publication date');
  checkDate(publication, date, longDate, 'article byline publication date');

  const postings = $('script[type="application/ld+json"]').toArray().flatMap((script) =>
    blogPostings(JSON.parse($.text([script]))),
  );
  equal(postings.length, 1, 'BlogPosting record count');
  const [posting] = postings;
  equal(absoluteHref(posting.url, 'BlogPosting URL'), new URL(article.schemaUrl).href, 'BlogPosting URL');
  equal(posting['@id'], article.schemaUrl, 'BlogPosting ID');
  equal(normalizeText(posting.headline ?? ''), normalizeText(article.title), 'BlogPosting headline');
  equal(normalizeText(posting.description ?? ''), normalizeText(description), 'BlogPosting description');
  equal(dateValue(posting.datePublished, 'BlogPosting datePublished'), date, 'BlogPosting publication date');
  return date;
}

function checkRedirect(from, to, buildEntries) {
  // Docusaurus omits the case-only alias when both spellings resolve to the same file.
  const aliasDirectory = from.slice(1, -1);
  if (from.toLowerCase() === to.toLowerCase() &&
      !buildEntries.includes(aliasDirectory) &&
      findLocalFile(buildDir, `${aliasDirectory}/index.html`)) return;

  const $ = readPage(from);
  equal(pagePath(attribute($, 'head link[rel="canonical"]', 'href'), from), to, 'redirect canonical target');
  const scripts = $('script:not([src])').filter((_, element) => {
    const type = (element.attribs.type ?? '').trim().toLowerCase();
    return ['', 'text/javascript', 'application/javascript', 'module'].includes(type);
  });
  const script = one(scripts, 'executable inline redirect script').text().trim();
  // The production templates assign the target and forward both parts of the old URL.
  const assignment = script.match(/^window\.location\.href\s*=\s*(['"])([^'"]+)\1\s*\+\s*window\.location\.search\s*\+\s*window\.location\.hash;?$/);
  assert.ok(assignment, 'redirect script must forward the query and fragment');
  equal(pagePath(assignment[2], from), to, 'JavaScript redirect target');
  if (from === '/aboutme/') {
    equal($('meta[http-equiv="refresh"]').length, 0, 'About fallback meta refresh count');
    const link = one($('main a[href]'), 'About fallback link');
    assert.ok(link.text().trim(), 'About fallback link has no label');
    equal(pagePath(link.attr('href'), from), to, 'About fallback target');
  } else {
    const refresh = attribute($, 'head meta[http-equiv="refresh"]', 'content')?.match(/^0;\s*url=(.+)$/i);
    assert.ok(refresh, 'expected an immediate meta refresh');
    equal(pagePath(refresh[1], from), to, 'meta refresh target');
  }
  const destination = attribute(readPage(to), 'head link[rel="canonical"]', 'href');
  equal(absoluteHref(destination, 'destination canonical URL'), new URL(to, site).href, 'destination canonical URL');
}

function checkPublicationList(paths, dates, label) {
  const remaining = new Set(dates.keys());
  let previousPath = 'the start of the list';
  let previousDate = Infinity;
  for (const path of paths) {
    assert.ok(remaining.delete(path), `unexpected or repeated ${label}: ${path}`);
    const date = dates.get(path);
    assert.ok(previousDate >= date, `publication order puts ${previousPath} before ${path}`);
    previousPath = path;
    previousDate = date;
  }
  assert.equal(remaining.size, 0, `missing ${label}: ${[...remaining].join(', ')}`);
}

function checkArchive(dates) {
  const $ = readPage('/archive/');
  const years = [...new Set([...dates.values()].map((date) => day(date).slice(0, 4)))].sort().reverse();
  const links = $('main nav a').toArray().map((a) => new URL(a.attribs.href, site + '/archive/').href);
  equal(links, years.map((year) => `${site}/archive/#${year}`), 'year jump targets');
  const groups = $('main section[aria-labelledby]');
  equal(groups.toArray().map((section) => section.attribs['aria-labelledby']), years, 'archive year groups');
  const paths = [];
  for (const [index, year] of years.entries()) {
    const section = groups.eq(index);
    one($('[id]').filter((_, element) => element.attribs.id === year), `archive year ID #${year}`);
    const heading = one(section.children('h2'), `heading for #${year}`);
    equal(heading.attr('id'), year, 'year heading ID');
    equal(heading.text().trim(), year, 'year heading label');
    const rows = section.find('li');
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows.eq(index);
      const link = one(row.find('a'), 'archive article link');
      const path = pagePath(link.attr('href'), '/archive/');
      assert.ok(link.text().trim(), `archive link has no title for ${path}`);
      assert.ok(dates.has(path), `unexpected archive entry: ${path}`);
      equal(day(dates.get(path)).slice(0, 4), year, `archive year for ${path}`);
      checkDate(one(row.find('time'), `archive date for ${path}`), dates.get(path), archiveDate, `archive date for ${path}`);
      paths.push(path);
    }
  }
  checkPublicationList(paths, dates, 'archive entry');
  equal($('main a[href="/page/2/"]').length, Number(dates.size > postsPerPage), 'archive link to page two');
}

function checkPagination(dates) {
  const pageCount = Math.ceil(dates.size / postsPerPage);
  const routes = ['/'];
  for (let page = 2; page <= pageCount; page += 1) routes.push(`/page/${page}/`);
  const remaining = new Set(dates.keys());
  const published = [...dates.values()].sort((left, right) => right - left);
  for (const [index, route] of routes.entries()) {
    const $ = readPage(route);
    const home = index === 0;
    const offset = index * postsPerPage;
    const size = home ? homepageArticleCount : postsPerPage;
    const expectedDates = published.slice(offset, offset + size);
    const articles = $('main article');
    equal(articles.length, expectedDates.length, `article count on ${route}`);
    if (home) {
      one($('main a[href="/archive/"].homepage-archive'), 'Browse all articles link');
    }
    const navigation = [
      ['prev', routes.slice(Math.max(0, index - 1), index), $('main a.pagination-nav__link--prev')],
      ['next', home ? [] : routes.slice(index + 1, index + 2), $('main a.pagination-nav__link--next')],
    ];
    for (const [direction, target, anchors] of navigation) {
      const links = anchors.toArray().map((link) => pagePath(link.attribs.href, route));
      equal(links, target, `${direction} pagination target on ${route}`);
    }
    const listedDates = [];
    for (let position = 0; position < articles.length; position += 1) {
      const item = articles.eq(position);
      const link = one(item.find(':header > a[href]'), `article title link on ${route}`);
      const path = pagePath(link.attr('href'), route);
      assert.ok(remaining.delete(path), `unexpected or repeated listing entry on ${route}: ${path}`);
      const publishedAt = dates.get(path);
      checkDate(one(item.find('time'), `listing date for ${path}`), publishedAt, longDate, `listing date for ${path}`);
      listedDates.push(publishedAt);
    }
    equal(listedDates, expectedDates, `publication order on ${route}`);
  }
}

function checkFeed(format, dates, articles) {
  const file = format.path;
  const atom = format === atomFormat;
  const $ = readXml(file, format.root, format.namespace);
  if (!atom) {
    equal($('rss').attr('version'), '2.0', 'RSS version');
    equal($('rss').attr('xmlns:content'), 'http://purl.org/rss/1.0/modules/content/', 'RSS content namespace');
  }
  const entries = $.root().find(format.entries);
  const items = new Map();
  const paths = [];
  for (let index = 0; index < entries.length; index += 1) {
    const row = entries.eq(index);
    const anchor = one(row.children(format.link), 'feed entry link');
    const link = atom ? anchor.attr('href') : anchor.text();
    const href = absoluteHref(link, 'feed link');
    const path = pagePath(href, file);
    equal(href, site + path, `feed link for ${path}`);
    assert.ok(dates.has(path), `unexpected feed entry ${path}`);
    const article = articles.get(path);
    const id = one(row.children(format.id), `feed ID for ${path}`).text();
    // Atom identifiers are compared character for character by feed readers.
    equal(id, article.feedId, `feed ID for ${path}`);
    equal(one(row.children('title'), `feed title for ${path}`).text(), article.title, `feed title for ${path}`);
    // Docusaurus puts publication time in Atom updated when it has no separate published value.
    const dateTag = atom && row.children('published').length ? 'published' : format.date;
    const published = dateValue(one(row.children(dateTag), `feed date for ${path}`).text(), `feed date for ${path}`);
    const articleDate = dates.get(path);
    // RSS pubDate has whole-second resolution, while Atom retains milliseconds.
    const precision = format.datePrecisionMs;
    equal(published, Math.floor(articleDate / precision) * precision, `feed publication date for ${path}`);
    const summary = one(row.children(format.summary), `feed summary for ${path}`).text();
    if (article.description !== undefined) {
      equal(normalizeText(summary), normalizeText(article.description), `feed summary for ${path}`);
    }
    const content = one(row.children(format.content), `feed body for ${path}`);
    if (atom) equal(content.attr('type'), 'html', `Atom content type for ${path}`);
    const body = content.text();
    assert.ok(body.trim(), `empty feed body for ${path}`);
    items.set(path, {summary, body});
    paths.push(path);
  }
  checkPublicationList(paths, dates, 'feed entry');
  return items;
}

function checkSitemap(dates) {
  const $ = readXml('/sitemap.xml', 'urlset', 'http://www.sitemaps.org/schemas/sitemap/0.9');
  const locations = $('urlset > url > loc').toArray().map((loc) => absoluteHref($.text([loc]), 'sitemap location'));
  for (const path of dates.keys()) {
    equal(locations.filter((location) => location === site + path).length, 1, `sitemap entry count for ${path}`);
  }
}

function checkProjects(buildEntries) {
  const $ = readPage('/projects/');
  const directories = buildEntries.map((entry) => entry.toLowerCase());
  const linkGroups = [['nav.navbar', $('nav.navbar a[href]')], ['main', $('main a[href]')]];
  for (const [, path] of hostedProjects) {
    const caseKey = path.slice(1, -1).toLowerCase();
    assert.ok(!directories.includes(caseKey), `separately hosted route ${path} is in the blog build`);
    for (const [scope, anchors] of linkGroups) {
      const links = anchors.toArray().map((link) => new URL(link.attribs.href, site + '/projects/'));
      const destinations = links.filter((url) =>
        url.origin === site && url.pathname.replace(/^\/|\/$/g, '').toLowerCase() === caseKey,
      );
      assert.ok(destinations.length, `missing ${scope} project link to ${path}`);
      for (const url of destinations) equal(url.href, site + path, `${scope} project URL`);
    }
  }
}

function checkProjectLinks(path) {
  const $ = readPage(path);
  const scopes = [['Projects dropdown', 'nav.navbar .dropdown__menu a[href]']];
  if (path === '/') scopes.push(['homepage Projects section', 'main .homepage-projects a[href]']);

  for (const [label, selector] of scopes) {
    const links = $(selector).toArray();
    for (const [name, expected] of expectedProjectLinks) {
      check(`${path} ${label}`, () => {
        const matching = links.filter((link) => normalizeText($.text([link])) === name);
        const destinations = matching.map((link) => URL.parse(link.attribs.href, site + path)?.href);
        equal(destinations, [expected], `${name} destination`);
      });
    }
  }
}

function checkFooter(path) {
  const $ = readPage(path);
  const footer = one($('footer.theme-layout-footer'), 'site footer');
  const title = one(footer.find('.footer__title'), 'footer title');
  equal(normalizeText(title.text()), 'Connect via', 'footer title');
  const links = footer.find('a').toArray().map((link) => [normalizeText($(link).text()), link.attribs.href]);
  equal(links, [
    ['GitHub', 'https://github.com/SamErde'],
    ['LinkedIn', 'https://www.linkedin.com/in/SamErde'],
    ['BlueSky', 'https://bsky.app/profile/samerde.day3bits.com'],
    ['RSS', site + '/feed.xml']
  ], 'footer links');
  const copyright = one(footer.find('.footer__links + .footer__bottom .footer__copyright'), 'footer copyright below the links');
  assert.match(normalizeText(copyright.text()), /^Copyright © \d{4} Sam Erde\.$/);
}

async function main() {
  assert.ok(findLocalFile(buildDir, 'index.html'), 'production build is missing; run npm run build first');
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- List entries only in the explicitly selected build root.
  const buildEntries = readdirSync(buildDir);
  const articles = await readArticles();
  const dates = new Map();
  for (const path of historicalArticles.keys()) {
    check(path, () => {
      const article = articles.get(path);
      assert.ok(article && !article.unlisted, 'previously published article is missing from listed source posts');
    });
  }
  for (const [path, article] of articles) {
    check(path, () => {
      const date = checkArticle(path, article);
      if (!article.unlisted) dates.set(path, date);
    });
  }
  for (const [from, to] of Object.entries(baseline.redirects)) {
    check(from, () => checkRedirect(from, to, buildEntries));
  }
  // Article failures already name the source route. Avoid cascading list and feed errors.
  if (dates.size === [...articles.values()].filter((article) => !article.unlisted).length) {
    check('/archive/', () => checkArchive(dates));
    check('article pagination', () => checkPagination(dates));
    check('/sitemap.xml', () => checkSitemap(dates));
    const rss = check(rssFormat.path, () => checkFeed(rssFormat, dates, articles));
    const atom = check(atomFormat.path, () => checkFeed(atomFormat, dates, articles));
    if (rss && atom) {
      for (const [path, item] of rss) {
        check(path, () => assert.ok(isDeepStrictEqual(item, atom.get(path)), 'RSS and Atom summary or body differ'));
      }
    }
  }
  check('/ Recently Updated', () => checkRecentlyUpdated(readPage('/'), site, articles, readPage));
  check('/feed.xml', () => assert.ok(readOutput('/feed.xml').equals(readOutput('/rss.xml')), 'legacy feed differs from /rss.xml'));
  check('/projects/', () => checkProjects(buildEntries));
  for (const path of ['/', projectLinkArticle]) {
    check(path, () => checkProjectLinks(path));
    check(`${path} footer`, () => checkFooter(path));
  }
  const {customFields} = await loadFreshModule(resolve(root, 'docusaurus.config.js'));
  check('Giscus configuration', () => {
    const giscus = customFields?.giscus;
    equal(giscus?.hostname, 'https://giscus.app', 'hostname');
    equal(giscus?.repository, 'samerde/samerde.github.io', 'repository');
    equal(giscus?.repositoryId, 'R_kgDOK3A-Qg', 'repository ID');
    equal(giscus?.category, 'Announcements', 'category');
    equal(giscus?.categoryId, 'DIC_kwDOK3A-Qs4CvalR', 'category ID');
    equal(giscus?.mapping, 'pathname', 'mapping');
  });

  if (failures.length) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Production site regression checks passed (${dates.size} listed articles).`);
  }
}

await main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
