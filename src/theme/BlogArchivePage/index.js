import React from 'react';
import Link from '@docusaurus/Link';
import {translate} from '@docusaurus/Translate';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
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
  const {blogPostsPerPage} = useDocusaurusContext().siteConfig.customFields;
  const title = translate({id: 'blog.archive.title', message: 'Articles'});
  const description = translate({
    id: 'blog.archive.description',
    message: 'All Day 3 Bits articles by publication year.'
  });
  const yearNavigationLabel = translate({id: 'blog.archive.yearNavigation', message: 'Jump to year'});
  const years = groupByPublicationYear(archive.blogPosts);
  const brokenLinks = useBrokenLinks();
  const formatDate = useDateTimeFormat({month: 'short', day: 'numeric', timeZone: 'UTC'});
  for (const year of years.keys()) brokenLinks.collectAnchor(year);

  return (
    <Layout>
      <PageMetadata title={title} description={description} />
      <main className={`container ${styles.archive}`}>
        <h1>{title}</h1>
        <nav className={styles.years} aria-label={yearNavigationLabel}>
          {[...years.keys()].map((year) => (
            <Link key={year} to={`#${year}`}>{year}</Link>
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
        {archive.blogPosts.length > blogPostsPerPage && (
          <Link to="/page/2/">
            {translate({id: 'blog.archive.earlierWriting', message: 'Earlier writing (page 2)'})}
          </Link>
        )}
      </main>
    </Layout>
  );
}
