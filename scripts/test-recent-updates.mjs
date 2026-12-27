import assert from 'node:assert/strict';
import test from 'node:test';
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
