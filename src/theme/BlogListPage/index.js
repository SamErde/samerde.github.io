import React, {useEffect, useState} from 'react';
import Link from '@docusaurus/Link';
import {translate} from '@docusaurus/Translate';
import {usePluginData} from '@docusaurus/useGlobalData';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Layout from '@theme/Layout';
import BlogPostItems from '@theme/BlogPostItems';
import BlogListPaginator from '@theme/BlogListPaginator';
import SearchMetadata from '@theme/SearchMetadata';
import BlogListPageStructuredData from '@theme/BlogListPage/StructuredData';
import {homepageProjects, projectsPath} from '../../projectCatalog.mjs';
import {recentUpdates} from '../../recentUpdates.mjs';

const updatesHeading = 'recently-updated';
const recentlyUpdatedLabel = translate({id: 'blog.home.recentlyUpdated', message: 'Recently Updated'});
const earlierWritingLabel = translate({id: 'blog.list.earlierWriting', message: 'Earlier writing'});
const updateDateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeZone: 'UTC'
});

function Sunrise() {
  return (
    <header className="sunrise homepage-sunrise">
      <img
        src="/assets/img/banners/Cloudy Field Sunrise.jpg"
        alt="A lush green field draped in morning mist at sunrise."
      />
      <div className="masthead">
        <p>Sam Erde’s field notes</p>
        <h1>Day 3 Bits</h1>
        <span>
          {translate({
            id: 'blog.home.tagline',
            message: 'Let’s talk about PowerShell, Microsoft 365, and identity security.'
          })}
        </span>
      </div>
    </header>
  );
}

function Connect({className}) {
  return (
    <section className={'homepage-panel ' + className}>
      <h2>{translate({id: 'blog.home.connect', message: 'Connect'})}</h2>
      <p>
        {translate({
          id: 'blog.home.connectIntro',
          message: 'I’m Sam Erde, a Microsoft 365 security consultant, PowerShell developer, and Microsoft MVP.'
        })}
      </p>
      <ul className="homepage-connect-links" role="list">
        <li><Link to="/about/">{translate({id: 'blog.home.aboutMe', message: 'About Me'})}</Link></li>
        <li><a href="https://www.linkedin.com/in/SamErde">{translate({id: 'blog.home.linkedIn', message: 'LinkedIn'})}</a></li>
        <li><a href="https://github.com/SamErde">{translate({id: 'blog.home.gitHub', message: 'GitHub'})}</a></li>
        <li><a href="/feed.xml">{translate({id: 'blog.home.rss', message: 'RSS'})}</a></li>
      </ul>
    </section>
  );
}

function RecentlyUpdated({entries}) {
  return (
    <section className="homepage-panel homepage-updates" aria-labelledby={updatesHeading}>
      <h2 id={updatesHeading} tabIndex={-1}>{recentlyUpdatedLabel}</h2>
      <ul className="homepage-updates-list" role="list">
        {entries.map(({permalink, title, updatedAt, updateSummary}) => (
          <li key={permalink}>
            <time className="dateline" dateTime={updatedAt.slice(0, 10)}>
              {updateDateFormat.format(new Date(updatedAt))}
            </time>
            <h3><Link to={permalink}>{title}</Link></h3>
            <p>{updateSummary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Projects() {
  return (
    <section className="homepage-panel homepage-projects">
      <h2>{translate({id: 'blog.home.projects', message: 'Projects'})}</h2>
      <ul role="list">
        {homepageProjects.map(({name, destination, description}) => (
          <li key={name}>
            <h3><a href={destination}>{name}</a></h3>
            <p>{description}</p>
          </li>
        ))}
      </ul>
      <Link className="homepage-more" to={projectsPath}>
        {translate({id: 'blog.home.allProjects', message: 'All projects'})}{' '}
        <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}

function Homepage({articles}) {
  const buildUpdates = usePluginData('blog-recent-updates');
  const brokenLinks = useBrokenLinks();
  // Hydrate with the generated list, then expire it against the reader's clock.
  const [updates, setUpdates] = useState(buildUpdates);
  useEffect(() => {
    function refreshUpdates() {
      setUpdates(recentUpdates(buildUpdates));
    }
    refreshUpdates();
    window.addEventListener('pageshow', refreshUpdates);
    document.addEventListener('visibilitychange', refreshUpdates);
    return () => {
      window.removeEventListener('pageshow', refreshUpdates);
      document.removeEventListener('visibilitychange', refreshUpdates);
    };
  }, [buildUpdates]);

  if (updates.length > 0) brokenLinks.collectAnchor(updatesHeading);
  return (
    <>
      <Sunrise />
      <div className="homepage">
        <section className="homepage-articles" aria-labelledby="recent-articles">
          <div className="homepage-articles-heading">
            <h2 id="recent-articles">{translate({id: 'blog.home.recentArticles', message: 'Recent Articles'})}</h2>
            {updates.length > 0 && (
              <a className="homepage-updates-shortcut" href={'#' + updatesHeading}>
                {recentlyUpdatedLabel}{' '}<span aria-hidden="true">↓</span>
              </a>
            )}
          </div>
          <BlogPostItems items={articles} titleHeading="h3" />
          <Link className="homepage-more homepage-archive" to="/archive/">
            {translate({id: 'blog.home.browseArticles', message: 'Browse all articles'})}{' '}
            <span aria-hidden="true">→</span>
          </Link>
        </section>
        <div className="homepage-sidebar">
          <Connect className="homepage-connect-desktop" />
          {updates.length > 0 && <RecentlyUpdated entries={updates} />}
          <Projects />
          <Connect className="homepage-connect-mobile" />
        </div>
      </div>
    </>
  );
}

export default function BlogListPage(props) {
  const {metadata, items} = props;
  const home = metadata.permalink === '/';
  const articles = home ? items.slice(0, 5) : items;
  return (
    <Layout title={home ? metadata.blogTitle : earlierWritingLabel} description={metadata.blogDescription}>
      <main>
        <SearchMetadata tag="blog_posts_list" />
        <BlogListPageStructuredData {...props} items={articles} />
        {home ? <Homepage articles={articles} /> : (
          <section className="journal">
            <h1>{earlierWritingLabel}</h1>
            <BlogPostItems items={articles} />
            <BlogListPaginator metadata={metadata} />
          </section>
        )}
      </main>
    </Layout>
  );
}
