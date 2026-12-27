import React from 'react';
import clsx from 'clsx';
import Translate, {translate} from '@docusaurus/Translate';
import {useBlogPost} from '@docusaurus/plugin-content-blog/client';
import Original from '@theme-original/BlogPostItem/Header/Info';
import './styles.css';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

function EditorialDate({label, date}) {
  if (!date) return null;
  return (
    <span>
      {label} <time dateTime={date}>{dateFormat.format(new Date(date))}</time>
    </span>
  );
}

export default function BlogPostItemHeaderInfo({className}) {
  const {isBlogPostPage, metadata} = useBlogPost();
  const {date, editorial} = metadata;
  if (!isBlogPostPage || !editorial) return <Original className={className} />;

  const {updatedAt, reviewedAt, updateSummary} = editorial;
  return (
    <div className={clsx('article-editorial', 'margin-vert--md', className)}>
      <div className="article-editorial-dates">
        {date && (
          <div className="article-editorial-published">
            <span><Translate id="blog.editorial.published">Published</Translate>{' '}</span>
            <Original className="article-editorial-published-info" />
          </div>
        )}
        <EditorialDate label={translate({id: 'blog.editorial.updated', message: 'Last updated'})} date={updatedAt} />
        <EditorialDate label={translate({id: 'blog.editorial.reviewed', message: 'Last reviewed'})} date={reviewedAt} />
      </div>
      {updateSummary && <p className="article-editorial-summary">{updateSummary}</p>}
    </div>
  );
}
