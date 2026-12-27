import React from 'react';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {PageMetadata} from '@docusaurus/theme-common';
import {useDateTimeFormat} from '@docusaurus/theme-common/internal';
import Layout from '@theme/Layout';
import styles from './styles.module.css';

function groupByPublicationYear(blogPosts) {
  const sorted = blogPosts.map(({metadata}) => metadata)
    .sort((left, right) => new Date(right.date) - new Date(left.date));
  const years = new Map();

  for (const post of sorted) {
    const year = String(new Date(post.date).getUTCFullYear());
    if (!years.has(year)) years.set(year, []);
    years.get(year).push(post);
  }

  return years;
}

export default function BlogArchivePage({archive}) {
  const years = groupByPublicationYear(archive.blogPosts);
  const brokenLinks = useBrokenLinks();
  const formatDate = useDateTimeFormat({month: 'short', day: 'numeric', timeZone: 'UTC'});
  for (const year of years.keys()) brokenLinks.collectAnchor(year);

  return (
    <Layout>
      <PageMetadata title="Articles" description="All Day 3 Bits articles by publication year." />
      <main className={`container ${styles.archive}`}>
        <h1>Articles</h1>
        <nav className={styles.years} aria-label="Jump to year">
          {[...years.keys()].map((year) => (
            <a key={year} href={`#${year}`}>{year}</a>
          ))}
        </nav>
        {[...years].map(([year, posts]) => (
          <section key={year} className={styles.group} aria-labelledby={year}>
            <h2 id={year} tabIndex={-1}>{year}</h2>
            <ul className={styles.posts} role="list">
              {posts.map(({date, permalink, title}) => (
                <li key={permalink}>
                  <time dateTime={date}>{formatDate.format(new Date(date))}</time>
                  <Link to={permalink}>{title}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </Layout>
  );
}
