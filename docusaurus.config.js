// @ts-check

const lightCodeTheme = require('prism-react-renderer').themes.github;
const darkCodeTheme = require('prism-react-renderer').themes.dracula;

const siteUrl = 'https://day3bits.com';
const joinPathPost = '/2024-12-09-Revisiting-Join-Path-in-PowerShell/';
const blogRedirects = [
  {
    from: '/2026-01-26-setting-up-your-powershell-development-environment-part-1-copy/',
    to: '/2026-01-26-setting-up-your-powershell-development-environment-part-1/'
  },
  {
    from: '/2026-03-18-new-microsoft-graph-soverign-cloud-partner-environments/',
    to: '/2026-03-18-new-microsoft-graph-sovereign-cloud-partner-environments/'
  }
];
// On a case-insensitive checkout this URL already resolves to the article.
try {
  require.resolve('./blog/2024-12-09-revisiting-join-path-in-powershell.md');
} catch (error) {
  if (error.code !== 'MODULE_NOT_FOUND') throw error;
  blogRedirects.push({from: joinPathPost.toLowerCase(), to: joinPathPost});
}
const rssDescription =
  "Notes about enterprise IT with a focus on automation, design, security, user experience. Sam's primary goal is to promote the growth of operational maturity through intentional growth and continuous improvement.";

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Day 3 Bits',
  tagline:
    "Sharing ideas and things I'm learning about IT infrastructure operations, cybersecurity, automation, and the value of continuous improvement.",
  url: siteUrl,
  baseUrl: '/',
  trailingSlash: true,
  favicon: 'static/assets/img/profile-placeholder.jpg',
  customFields: {
    giscus: {
      hostname: 'https://giscus.app',
      repository: 'samerde/samerde.github.io',
      repositoryId: 'R_kgDOK3A-Qg',
      category: 'Announcements',
      categoryId: 'DIC_kwDOK3A-Qs4CvalR',
      mapping: 'pathname',
      reactionsEnabled: '1',
      emitMetadata: '0',
      theme: 'preferred_color_scheme',
    },
  },
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',
  markdown: {
    format: 'detect',
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
    mermaid: true,
  },
  future: {
    faster: {
      swcJsLoader: true,
      swcJsMinimizer: true,
      swcHtmlMinimizer: true,
      lightningCssMinimizer: true,
      mdxCrossCompilerCache: true,
    },
  },
  plugins: [
    'docusaurus-plugin-image-zoom',
    ['@docusaurus/plugin-client-redirects', {redirects: blogRedirects}],
  ],
  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: false,
        theme: {customCss: require.resolve('./src/css/custom.css')},
        blog: {
          routeBasePath: '/',
          // Editorial dates are explicit. Docusaurus otherwise falls back to Git.
          showLastUpdateTime: false,
          async processBlogPosts({blogPosts}) {
            const {addEditorialMetadata, loadTechnicalTagPermalinks} = await import('./src/blogEditorialMetadata.mjs');
            const technicalTagPermalinks = await loadTechnicalTagPermalinks();
            const posts = blogPosts.map((post) => addEditorialMetadata(post, technicalTagPermalinks));
            if (process.env.NODE_ENV === 'production') {
              const {generateSocialCards} = await import('./scripts/generate-og-images.mjs');
              await generateSocialCards(posts);
            }
            return posts;
          },
          blogTitle: 'Day 3 Bits',
          blogDescription: rssDescription,
          blogSidebarCount: 0,
          blogSidebarTitle: 'Recent posts',
          postsPerPage: 10,
          showReadingTime: true,
          editUrl:
            'https://github.com/SamErde/samerde.github.io/edit/main/',
          feedOptions: {
            type: ['rss', 'atom'],
            title: 'Day 3 Bits',
            description: rssDescription,
            copyright: `Copyright © ${new Date().getFullYear()} Sam Erde`,
            limit: false,
            xslt: true,
          },
        },
        sitemap: {
          ignorePatterns: ['/tags/**'],
        },
        gtag: {
          trackingID: 'G-WSWT0E3F1K',
          anonymizeIP: true,
        },
      }),
    ],
  ],
  themes: ['@docusaurus/theme-mermaid'],
  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'assets/img/social/jens-lelie-paths-u0vgcIOQG08-medium.jpg',
      navbar: {
        title: 'Day 3 Bits',
        items: [
          { to: '/about/', label: 'About Me', position: 'left' },
          {
            href: 'https://linktr.ee/SamErde',
            label: 'Linktree',
            position: 'left',
          },
          {
            type: 'dropdown',
            label: 'PowerShell Modules',
            position: 'left',
            items: [
              {
                label: 'PSPreworkout',
                href: 'https://day3bits.com/PSPreworkout',
              },
              {
                label: 'TheCleaners',
                href: 'https://day3bits.com/TheCleaners',
              },
              {
                label: 'DLL Pickle',
                href: 'https://day3bits.com/DLLPickle',
              },
            ],
          },
          { to: '/tags/', label: 'Tags', position: 'left' },
          {
            href: 'https://github.com/SamErde',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Connect',
            items: [
              { label: 'GitHub', href: 'https://github.com/SamErde' },
              { label: 'LinkedIn', href: 'https://www.linkedin.com/in/SamErde' },
              { label: 'Bluesky', href: 'https://bsky.app/profile/samerde.day3bits.com' },
              { label: 'RSS', href: 'https://day3bits.com/feed.xml' },
            ],
          },
          {
            title: 'PowerShell Modules',
            items: [
              { label: 'PSPreworkout', href: 'https://day3bits.com/PSPreworkout' },
              { label: 'TheCleaners', href: 'https://day3bits.com/TheCleaners' },
              { label: 'DLL Pickle', href: 'https://day3bits.com/DLLPickle' },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Sam Erde.`,
      },
      prism: {
        theme: lightCodeTheme,
        darkTheme: darkCodeTheme,
        additionalLanguages: ['powershell', 'bash', 'json', 'yaml', 'diff', 'kusto'],
      },
      mermaid: {
        theme: { light: 'neutral', dark: 'forest' },
      },
      zoom: {
        selector: '.markdown img:not(.no-zoom)',
        background: {
          light: 'rgb(255, 255, 255)',
          dark: 'rgb(50, 50, 50)',
        },
      },
      algolia: {
        appId: 'P1TQ2GZ57L',
        apiKey: '73710804bf8e607df1b562bba5fdf27a',
        indexName: 'Day3Bits',
        contextualSearch: true,
      },
    }),
};

module.exports = config;
