import React from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {usePluginData} from '@docusaurus/useGlobalData';
import {
  HtmlClassNameProvider,
  PageMetadata,
  ThemeClassNames,
  listTagsByLetters,
  translateTagsPageTitle,
} from '@docusaurus/theme-common';
import BlogLayout from '@theme/BlogLayout';
import Heading from '@theme/Heading';
import SearchMetadata from '@theme/SearchMetadata';
import styles from './styles.module.css';

function groupTopics(tags, groups) {
  const remaining = new Map(tags.map((tag) => [tag.permalink.replace(/\/$/, ''), tag]));
  const sections = groups.map(({id, label, permalinks}) => ({
    id,
    label,
    tags: permalinks.flatMap((permalink) => {
      const tag = remaining.get(permalink);
      remaining.delete(permalink);
      return tag ? [tag] : [];
    })
  }));
  sections.push({
    id: 'other-topics',
    label: 'Other topics',
    tags: [...remaining.values()].sort((left, right) => left.label.localeCompare(right.label))
  });
  return sections.filter((section) => section.tags.length > 0);
}

export default function BlogTagsListPage({tags, sidebar}) {
  const title = translateTagsPageTitle();
  const groups = usePluginData('blog-topic-groups');
  const activeTags = tags.filter(({count}) => count > 0);
  const sections = groupTopics(activeTags, groups);
  // Keep existing A–Z index links pointing to a topic from their original group.
  const legacyAnchors = new Map(
    listTagsByLetters(activeTags).map(({letter, tags: [first]}) => [first.permalink, letter]),
  );
  const brokenLinks = useBrokenLinks();
  for (const letter of legacyAnchors.values()) brokenLinks.collectAnchor(letter);

  return (
    <HtmlClassNameProvider
      className={clsx(ThemeClassNames.wrapper.blogPages, ThemeClassNames.page.blogTagsListPage)}
    >
      <PageMetadata title={title} />
      <SearchMetadata tag="blog_tags_list" />
      <BlogLayout sidebar={sidebar}>
        <Heading as="h1">{title}</Heading>
        <div className={styles.groups}>
          {sections.map(({id, label, tags: topics}) => (
            <section key={id} aria-labelledby={id}>
              <Heading as="h2" id={id}>{label}</Heading>
              <ul className={styles.topics} role="list">
                {topics.map(({permalink, label: topic, description, count}) => (
                  <li key={permalink} id={legacyAnchors.get(permalink)}>
                    <Link
                      rel="tag"
                      href={permalink}
                      title={description}
                      className={styles['topic-link']}
                      aria-label={`${topic}, ${count} ${count === 1 ? 'post' : 'posts'}`}
                    >
                      {topic}
                      <span aria-hidden="true" className={styles.count}>{count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </BlogLayout>
    </HtmlClassNameProvider>
  );
}
