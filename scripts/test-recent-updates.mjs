import assert from 'node:assert/strict';
import test from 'node:test';
import {load} from 'cheerio';
import {checkRecentlyUpdated} from './site-regression-recent-updates.mjs';
import {addEditorialMetadata} from '../src/blogEditorialMetadata.mjs';
import blogRecentUpdates from '../src/plugins/blogRecentUpdates.mjs';
import {recentUpdates} from '../src/recentUpdates.mjs';

const technicalTag = '/tags/powershell/';
const technicalTags = new Set([technicalTag]);
const date = (day) => new Date(day + 'T12:00:00Z');

function revision(permalink, day) {
  return {permalink, updatedAt: day + 'T00:00:00.000Z'};
}

function post(permalink, frontMatter = {}, {unlisted = false, tag = technicalTag} = {}) {
  return addEditorialMetadata({
    metadata: {permalink, title: permalink, frontMatter, tags: [{permalink: tag}], unlisted},
  }, technicalTags);
}

test('lists up to five distinct articles in revision order', () => {
  const today = date('2026-12-14');
  const entries = [
    revision('/first/', '2026-11-03'),
    revision('/second/', '2026-12-04'),
    revision('/third/', '2026-11-01'),
    revision('/fourth/', '2026-12-03'),
    revision('/fifth/', '2026-10-31'),
    revision('/sixth/', '2026-10-30'),
  ];
  const paths = (candidates) => recentUpdates(candidates, today).map(({permalink}) => permalink);
  assert.deepEqual(paths([]), []);
  assert.deepEqual(paths(entries.slice(0, 1)), ['/first/']);
  assert.deepEqual(paths(entries.slice(0, 5)), ['/second/', '/fourth/', '/first/', '/third/', '/fifth/']);
  assert.deepEqual(paths(entries), ['/second/', '/fourth/', '/first/', '/third/', '/fifth/']);
});

test('retains the newest revision for an article', () => {
  const older = {...revision('/first/', '2026-11-04'), updateSummary: 'Earlier correction.'};
  const latest = {...revision('/first/', '2026-12-04'), updateSummary: 'Latest correction.'};
  assert.deepEqual(recentUpdates([older, latest], date('2026-12-14')), [latest]);
});

test('clamps the inclusive cutoff to the last day of shorter months', () => {
  const earlier = revision('/earlier/', '2026-02-27');
  const boundary = revision('/boundary/', '2026-02-28');
  const newer = revision('/newer/', '2026-03-01');
  const future = revision('/future/', '2026-06-01');
  assert.deepEqual(recentUpdates([earlier, boundary, newer, future], date('2026-05-31')), [newer, boundary]);
  assert.deepEqual(recentUpdates([earlier, boundary, newer, future], date('2026-06-01')), [future, newer]);
  const leapDay = revision('/leap-day/', '2028-02-29');
  assert.deepEqual(recentUpdates([leapDay], date('2028-05-31')), [leapDay]);
});

test('expires the same build data on a later visit', () => {
  const september = revision('/correction/', '2026-09-15');
  const fromBuild = recentUpdates([september], date('2026-12-14'));
  assert.deepEqual(fromBuild, [september]);
  assert.deepEqual(recentUpdates(fromBuild, date('2026-12-15')), [september]);
  assert.deepEqual(recentUpdates(fromBuild, date('2026-12-16')), []);
});

test('serializes eligible editorial metadata from all listed posts', (t) => {
  t.mock.timers.enable({apis: ['Date'], now: date('2026-12-14')});
  const corrected = {last_update: {date: '2026-09-15'}, update_summary: '  Corrected the command.  '};
  const posts = [
    ...Array.from({length: 10}, (_, i) => post('/recent-' + i + '/')),
    post('/reviewed/', {last_reviewed: '2026-12-14', update_summary: 'Reviewed the command.'}),
    post('/blank/', {...corrected, update_summary: '  '}),
    post('/invalid/', {...corrected, last_update: {date: '2026-11-31'}}),
    post('/future/', {...corrected, last_update: {date: '2026-12-15'}}),
    post('/stale/', {...corrected, last_update: {date: '2026-09-13'}}),
    post('/unlisted/', corrected, {unlisted: true}),
    post('/community/', corrected, {tag: '/tags/community/'}),
    post('/older-article/', corrected),
  ];
  let updates;
  blogRecentUpdates().allContentLoaded({
    allContent: {'docusaurus-plugin-content-blog': {default: {blogPosts: posts}}},
    actions: {setGlobalData: (value) => { updates = value; }},
  });
  assert.deepEqual(updates, [{
    permalink: '/older-article/',
    title: '/older-article/',
    updatedAt: '2026-09-15T00:00:00.000Z',
    updateSummary: 'Corrected the command.',
  }]);
});

const site = 'https://day3bits.com';
const firstPath = '/corrected/';
const secondPath = '/different-article/';
const sectionLink = `${firstPath}#details`;
const articleHtml = `<article>
  <header></header>
  <div id="__blog-post-container" class="markdown"><h2 id="details">Details</h2></div>
</article>`;

function checkUpdateLinks({
  titleHref = firstPath,
  link = sectionLink,
  baseHref,
  showUpdates = true,
  firstArticle = {title: 'Corrected article', updateDate: '2026-12-15', updateSummary: 'Details changed.'},
  otherArticle = {title: 'Different article'},
  editHomepage = () => {},
  editArticle = () => {},
} = {}) {
  const homepage = load(`<main>
    <section class="homepage-updates" aria-labelledby="recently-updated">
      <h2 id="recently-updated">Recently Updated</h2>
      <ul class="homepage-updates-list"><li>
        <time datetime="2026-12-15">Dec 15, 2026</time>
        <h3><a>Corrected article</a></h3>
        <p>Details changed.</p>
      </li></ul>
    </section>
  </main>`);
  if (!showUpdates) homepage('.homepage-updates').remove();
  if (baseHref) homepage('head').append(homepage('<base>').attr('href', baseHref));
  homepage('h3 a').attr('href', titleHref);
  if (link !== null) {
    const summaryLink = homepage('<a>').attr('href', link).text('Details');
    homepage('li p').empty().append(summaryLink).append(' changed.');
  }
  editHomepage(homepage);

  const article = load(articleHtml);
  editArticle(article);
  const articles = new Map([
    [firstPath, firstArticle],
    [secondPath, otherArticle],
  ]);
  const pages = new Map([
    [firstPath, article],
    [secondPath, load(articleHtml)],
  ]);
  checkRecentlyUpdated(homepage, site, articles, (path) => pages.get(path));
}

test('rejects a Recently Updated title that opens at a fragment', () => {
  assert.throws(() => checkUpdateLinks({titleHref: sectionLink}), {
    message: 'Corrected article: title link "/corrected/#details" must open /corrected/ at the beginning',
  });
});

test('accepts a Recently Updated link to an article body heading', () => {
  checkUpdateLinks({link: 'corrected/#%64etails'});
});

test('accepts a Recently Updated summary without a section link', () => {
  checkUpdateLinks({link: null});
});

test('accepts a homepage without Recently Updated', () => {
  checkUpdateLinks({showUpdates: false});
});

test('rejects a Recently Updated section link whose heading was renamed', () => {
  assert.throws(() => checkUpdateLinks({editArticle: ($) => $('#details').attr('id', 'renamed')}), {
    message: 'Corrected article: section link "/corrected/#details" must match one ID "details" in /corrected/, found 0',
  });
});

test('rejects a Recently Updated section link to a different published article', () => {
  assert.throws(() => checkUpdateLinks({link: secondPath + '#details'}), {
    message: 'Corrected article: section link "/different-article/#details" must point to the same article at /corrected/',
  });
});

test('rejects a repeated section ID even when the duplicate is outside the article', () => {
  assert.throws(() => checkUpdateLinks({
    editArticle: ($) => $('body').append($('<footer>').attr('id', 'details').text('Footer')),
  }), {
    message: 'Corrected article: section link "/corrected/#details" must match one ID "details" in /corrected/, found 2',
  });
});

test('rejects a unique section heading ID outside the article body', () => {
  assert.throws(() => checkUpdateLinks({editArticle: ($) => $('article header').append($('#details'))}), {
    message: 'Corrected article: section link "/corrected/#details" points to an ID outside the article body at /corrected/',
  });
});

test('rejects a unique section ID on a non-heading element', () => {
  assert.throws(() => checkUpdateLinks({
    editArticle: ($) => $('#details').replaceWith($('<p>').attr('id', 'details').text('Details')),
  }), {
    message: 'Corrected article: section link "/corrected/#details" points to a non-heading element in /corrected/',
  });
});

test('rejects a Recently Updated title linking to a different published article', () => {
  assert.throws(() => checkUpdateLinks({titleHref: secondPath}), {
    message: 'Corrected article: title link "/different-article/" must open /corrected/ at the beginning',
  });
});

test('rejects an empty fragment or query delimiter on a Recently Updated title URL', () => {
  for (const delimiter of ['#', '?']) {
    const href = firstPath + delimiter;
    assert.throws(() => checkUpdateLinks({titleHref: href}), {
      message: `Corrected article: title link "${href}" must open /corrected/ at the beginning`,
    });
  }
});

test('uses the source summary to distinguish articles with the same title', () => {
  const otherArticle = {title: 'Corrected article', updateSummary: 'Different update.'};
  checkUpdateLinks({otherArticle});
  assert.throws(() => checkUpdateLinks({otherArticle, titleHref: secondPath}), {
    message: 'Corrected article: title link "/different-article/" must open /corrected/ at the beginning',
  });
});

test('rejects a Recently Updated heading whose title text is outside the link', () => {
  assert.throws(() => checkUpdateLinks({
    editHomepage: ($) => {
      $('h3 a').empty().attr('aria-label', 'Open article');
      $('h3').prepend($('<span>').text('Corrected article'));
    },
  }), {
    message: 'Corrected article: title link "/corrected/" must contain the article title',
  });
});

test('uses the revision date to distinguish articles with the same title and summary', () => {
  const otherArticle = {title: 'Corrected article', updateDate: '2026-12-16', updateSummary: 'Details changed.'};
  checkUpdateLinks({otherArticle});
  assert.throws(() => checkUpdateLinks({otherArticle, titleHref: secondPath}), {
    message: 'Corrected article: title link "/different-article/" must open /corrected/ at the beginning',
  });
});

test('checks a literal percent-encoded ID before the decoded ID', () => {
  const link = firstPath + '#%64etails';
  checkUpdateLinks({
    link,
    editArticle: ($) => $('#details').after($('<h3>').attr('id', '%64etails').text('Literal heading')),
  });
  assert.throws(() => checkUpdateLinks({
    link,
    editArticle: ($) => $('#details').after($('<p>').attr('id', '%64etails').text('Literal target')),
  }), {
    message: 'Corrected article: section link "/corrected/#%64etails" points to a non-heading element in /corrected/',
  });
});

test('rejects an encoded section link intercepted by a legacy named anchor', () => {
  assert.throws(() => checkUpdateLinks({
    link: firstPath + '#%64etails',
    editArticle: ($) => $('#details').after($('<a>').attr('name', '%64etails').text('Legacy target')),
  }), {
    message: 'Corrected article: section link "/corrected/#%64etails" points to a named anchor instead of an ID in /corrected/',
  });
});

test('resolves Recently Updated links against the homepage base URL', () => {
  const baseHref = 'https://example.org/';
  assert.throws(() => checkUpdateLinks({baseHref}), {
    message: 'Corrected article: title link "/corrected/" must open /corrected/ at the beginning',
  });
  assert.throws(() => checkUpdateLinks({baseHref, titleHref: site + firstPath}), {
    message: 'Corrected article: section link "/corrected/#details" must point to the same article at /corrected/',
  });
});

test('allows identical update details for different published articles', () => {
  const otherArticle = {title: 'Corrected article', updateDate: '2026-12-15', updateSummary: 'Details changed.'};
  const addUpdate = (path) => ($) => {
    const list = $('.homepage-updates ul');
    const row = list.children('li').first().clone();
    row.find('h3 a').attr('href', path);
    row.find('p a').attr('href', path + '#details');
    list.append(row);
  };
  checkUpdateLinks({otherArticle, editHomepage: addUpdate(secondPath)});
  assert.throws(() => checkUpdateLinks({otherArticle, editHomepage: addUpdate(firstPath)}), {
    message: 'Corrected article: title link "/corrected/" repeats the article /corrected/',
  });
});

test('rejects identical update details without a valid revision date', () => {
  for (const updateDate of [undefined, '+123456-12', '2026-11-31']) {
    const article = {title: 'Corrected article', updateDate, updateSummary: 'Details changed.'};
    assert.throws(() => checkUpdateLinks({
      firstArticle: article,
      otherArticle: article,
      editHomepage: ($) => {
        const time = $('li time').removeAttr('datetime');
        if (updateDate !== undefined) time.attr('datetime', updateDate);
      },
    }), {
      message: 'Corrected article: title link "/corrected/" could not identify one listed article from /corrected/, /different-article/',
    });
  }
});

test('rejects identical update details with a blank summary', () => {
  const article = {title: 'Corrected article', updateDate: '2026-12-15', updateSummary: ' '};
  assert.throws(() => checkUpdateLinks({
    firstArticle: article,
    otherArticle: article,
    editHomepage: ($) => $('li p').remove(),
  }), {
    message: 'Corrected article: title link "/corrected/" could not identify one listed article from /corrected/, /different-article/',
  });
});
