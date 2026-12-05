import React from 'react';
import Link from '@docusaurus/Link';
import {useBlogPost} from '@docusaurus/plugin-content-blog/client';
import Original from '@theme-original/BlogPostItem';

export default function BlogPostItem({titleHeading: TitleHeading = 'h2', ...props}) {
  const {metadata, isBlogPostPage} = useBlogPost();
  const {frontMatter, title, permalink, description, date, tags} = metadata;
  if (isBlogPostPage)
    return (
      <>
        {frontMatter.image && (
          <img
            className="article-photo"
            src={frontMatter.image}
            alt={frontMatter.image_alt || ''}
          />
        )}
        <Original {...props} />
      </>
    );
  const thumb = frontMatter.thumbnail_image || frontMatter.image;
  return (
    <article className="entry">
      <div>
        <div className="dateline">
          <time dateTime={date}>
            {new Intl.DateTimeFormat('en-US', {
              dateStyle: 'long',
              timeZone: 'UTC',
            }).format(new Date(date))}
          </time>
          {tags.map((tag) => (
            <React.Fragment key={tag.permalink}>
              {' · '}<Link to={tag.permalink}>{tag.label}</Link>
            </React.Fragment>
          ))}
        </div>
        <TitleHeading className="entry-title">
          <Link to={permalink}>{title}</Link>
        </TitleHeading>
        <p>{description}</p>
      </div>
      {thumb && (
        <Link to={permalink} tabIndex={-1} aria-hidden="true">
          <img src={thumb} loading="lazy" alt="" />
        </Link>
      )}
    </article>
  );
}
