import React from 'react';
import {PageMetadata} from '@docusaurus/theme-common';
import {useBlogPost} from '@docusaurus/plugin-content-blog/client';
import {socialCardPath} from '@site/src/socialCardPath.mjs';

export default function Metadata() {
  const {metadata} = useBlogPost();
  const {title, description, permalink, frontMatter, date, authors, tags} =
    metadata;
  const image = frontMatter.social_image || socialCardPath(permalink);
  return (
    <PageMetadata
      title={frontMatter.title_meta || title}
      description={description}
      keywords={frontMatter.keywords}
      image={image}
    >
      <meta property="og:type" content="article" />
      <meta property="article:published_time" content={date} />
      {metadata.editorial?.updatedAt && (
        <meta property="article:modified_time" content={metadata.editorial.updatedAt} />
      )}
      {authors
        .filter((a) => a.url)
        .map((a) => (
          <meta key={a.url} property="article:author" content={a.url} />
        ))}
      {tags.map((t) => (
        <meta key={t.label} property="article:tag" content={t.label} />
      ))}
    </PageMetadata>
  );
}
