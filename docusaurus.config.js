// Docusaurus configuration for the ProbeGlass documentation site.
//
// Everything here is meant to be edited in one place when the site moves: the
// url/baseUrl pair at the top, and the organization/project pair at the bottom.
// The docs themselves live in docs/ and are ordered by sidebars.js; nothing in
// this file has to change when a page is added.

import {readFileSync} from 'node:fs';
import {themes as prismThemes} from 'prism-react-renderer';

// docs/ describes the version under development, versioned_docs/ the released
// ones. The number docs/ will be released as is in dev-version.json; see
// "Versions" in the README, and scripts/release-docs.mjs for what a release does.
const devVersion = JSON.parse(readFileSync(new URL('./dev-version.json', import.meta.url), 'utf8')).version;

// Fills in the version placeholders, so that a page never has to be edited for a
// release: @VERSION@ is 0.8.0, @MINOR@ is 0.8, and @TAG@ is the image tag to pull,
// which for the version under development is dev. It also refuses a link without
// .md, because that one would lead out of the version the reader has chosen.
function fillInVersion({filePath, fileContent}) {
  const released = filePath.match(/versioned_docs[\\/]version-([^\\/]+)/)?.[1];
  const version = released ?? devVersion;
  const link = fileContent.match(/\]\(\/(?!img\/)(?![^)]*\.md[#)])[^)]*\)/);
  if (link) {
    throw new Error(`${filePath}: write ${link[0]} with the file's name, as in (/concepts/sensors.md#ping), so that it stays in the reader's version.`);
  }
  return fileContent
    .replaceAll('@VERSION@', version)
    .replaceAll('@MINOR@', version.split('.').slice(0, 2).join('.'))
    .replaceAll('@TAG@', released ?? 'dev');
}

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'ProbeGlass',
  tagline: 'Probe everything. Miss nothing.',

  // Used in the sitemap and in social cards. The domain itself is set in the
  // repository's Settings > Pages; a CNAME file is ignored when Actions deploys.
  url: 'https://docs.probeglass.dev',
  baseUrl: '/',

  organizationName: 'j000k3r',
  projectName: 'probeglass-docs',

  favicon: 'img/favicon.svg',

  // Fail the build on a dead internal link rather than shipping it; warn on
  // dead links to the main repository, which is a different site.
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'warn',

  markdown: {preprocessor: fillInVersion},

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.js',
          editUrl: 'https://github.com/j000k3r/probeglass-docs/tree/main/',
          // The newest release has the plain addresses, so every link to these
          // pages leads there; docs/ is under /dev/ and older ones under /0.7.0/.
          versions: {
            current: {
              label: `${devVersion} (dev)`,
              path: 'dev',
              banner: 'unreleased',
            },
          },
        },
        // No blog: release notes live in the repository's CHANGELOG.
        blog: false,
        // Search engines should find the released version. Not with noIndex, which
        // would also take these pages out of the site's own search.
        sitemap: {ignorePatterns: ['/dev/**']},
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  // The search box, in the navbar. The index is built here, at build time, out of
  // the rendered pages, and the search itself runs in the visitor's browser — no
  // account, no third-party server, and the whole of it works on a machine with no
  // route out. `hashed` puts the index under a content-addressed filename so a
  // returning visitor is not served a stale one from the CDN, and `language` is the
  // docs' own language: a second one here would ship a stemmer for a language no
  // page on this site is written in.
  themes: [
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      /** @type {import('@easyops-cn/docusaurus-search-local').PluginOptions} */
      ({
        hashed: true,
        language: ['en'],
        docsRouteBasePath: '/',
        indexBlog: false,
        highlightSearchTermsOnTargetPage: true,
        searchResultLimits: 8,
        searchResultContextMaxLength: 60,
        explicitSearchResultPath: true,
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/social-card.svg',
      colorMode: {
        defaultMode: 'dark',
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'ProbeGlass',
        logo: {
          alt: 'ProbeGlass',
          src: 'img/logo.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'docs',
            position: 'left',
            label: 'Documentation',
          },
          {
            type: 'docsVersionDropdown',
            position: 'left',
          },
          {
            href: 'https://probeglass.dev/demo/',
            label: 'Live demo',
            position: 'right',
          },
          {
            href: 'https://probeglass.dev/',
            label: 'Website',
            position: 'right',
          },
          {
            href: 'https://github.com/j000k3r/probeglass',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Documentation',
            items: [
              {label: 'Introduction', to: '/'},
              {label: 'Installation', to: '/getting-started/install'},
              {label: 'Configuration', to: '/configuration/'},
              {label: 'Troubleshooting', to: '/operations/troubleshooting'},
            ],
          },
          {
            title: 'Project',
            items: [
              {
                label: 'Live demo',
                href: 'https://probeglass.dev/demo/',
              },
              {
                label: 'YouTube',
                href: 'https://www.youtube.com/@ProbeGlass',
              },
              {
                label: 'Source code',
                href: 'https://github.com/j000k3r/probeglass',
              },
              {
                label: 'Container image',
                href: 'https://github.com/j000k3r/probeglass/pkgs/container/probeglass',
              },
              {
                label: 'Home Assistant integration',
                href: 'https://github.com/J000K3R/probeglass-homeassistant',
              },
              {
                label: 'Issues',
                href: 'https://github.com/j000k3r/probeglass/issues',
              },
              {
                label: 'Changelog',
                href: 'https://github.com/j000k3r/probeglass/blob/main/CHANGELOG.md',
              },
              {
                label: 'Who makes this, and how',
                to: '/about',
              },
            ],
          },
        ],
        // The copyright line is a string rather than JSX, so it cannot use a
        // `to` link: Docusaurus does not route an href written here.
        copyright: `ProbeGlass is a hobby project, written in dialogue with an AI coding agent. MIT licensed, no warranty, no liability. <a href="https://docs.probeglass.dev/about">Read more</a>.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['bash', 'yaml', 'json', 'go', 'ini', 'nginx'],
      },
      tableOfContents: {
        minHeadingLevel: 2,
        maxHeadingLevel: 3,
      },
    }),
};

export default config;
