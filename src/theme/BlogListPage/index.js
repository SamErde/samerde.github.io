import React from 'react';
import Layout from '@theme/Layout';
import BlogPostItems from '@theme/BlogPostItems';
import BlogListPaginator from '@theme/BlogListPaginator';
import SearchMetadata from '@theme/SearchMetadata';
import BlogListPageStructuredData from '@theme/BlogListPage/StructuredData';

export default function BlogListPage(props) {
  const {metadata, items} = props;
  const home = metadata.permalink === '/';
  return (
    <Layout title={home ? metadata.blogTitle : 'Earlier writing'} description={metadata.blogDescription}>
      <main>
        <SearchMetadata tag="blog_posts_list" />
        <BlogListPageStructuredData {...props} />
        {home && (
          <header className="sunrise">
            <img
              src="/assets/img/banners/Cloudy Field Sunrise.jpg"
              alt="A lush green field draped in morning mist at sunrise."
            />
            <div className="masthead">
              <p>Sam Erde’s field notes</p>
              <h1>Day 3 Bits</h1>
              <span>
                Let’s talk about making Active Directory, Defender XDR, Entra
                ID, Exchange Server, Microsoft 365, and PowerShell work better
                for you!
              </span>
            </div>
          </header>
        )}
        <section className="journal">
          {home ? <h2>Recent writing</h2> : <h1>Earlier writing</h1>}
          <BlogPostItems items={items} titleHeading={home ? 'h3' : 'h2'} />
          <BlogListPaginator metadata={metadata} />
        </section>
      </main>
    </Layout>
  );
}
