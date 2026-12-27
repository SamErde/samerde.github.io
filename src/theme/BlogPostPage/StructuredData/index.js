import React from 'react';
import Head from '@docusaurus/Head';
import {
  useBlogPost,
  useBlogPostStructuredData,
} from '@docusaurus/plugin-content-blog/client';

export default function BlogPostStructuredData() {
  const {metadata} = useBlogPost();
  const data = useBlogPostStructuredData();
  return (
    <Head>
      <script type="application/ld+json">
        {JSON.stringify({...data, dateModified: metadata.editorial?.updatedAt})}
      </script>
    </Head>
  );
}
