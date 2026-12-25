// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { cp, writeFile } from 'node:fs/promises';
import redirects from './src/data/redirects.json' with { type: 'json' };
import queryRedirects from './src/data/redirects-query.json' with { type: 'json' };
import { assetsHtaccess, buildHtaccess, buildRobots } from './scripts/lib/apache.mjs';
import forms from './src/data/forms.json' with { type: 'json' };

// Every publication workflow sets SITE_URL and BASE_PATH: GitHub Pages gets them from GitHub (the site lives
// under /<repository>/), the Aruba workflow from its own variables. Without them the build is a local one,
// so no owner or domain name is written here.
const site = process.env.SITE_URL || 'http://localhost:4321';
const base = process.env.BASE_PATH || '/';
const basePrefix = base.replace(/\/$/, '');

/** Lets editors write internal links in Markdown as "/models/uheart/": the base path is added at build time. */
const baseLinks = {
  name: 'base-links',
  /** @type {import('satteri').MdastVisitorFn<import('mdast').Link>} */
  link(node, ctx) {
    if (node.url.startsWith('/') && !node.url.startsWith('//')) ctx.setField(node, 'url', basePrefix + node.url);
  },
};

const redirectPaths = new Set(Object.keys(redirects).map((from) => `${basePrefix}${from}`));
// Pages that a search engine should never list: old addresses and the "sent" pages of the forms.
const unlisted = new Set([...redirectPaths, ...Object.values(forms).map((form) => `${basePrefix}${form.confirmation}`)]);

// FORMS_BACKEND=php connects the two forms to server/api/form.php. It is set only in the build for the PHP hosting.
// Without it (the GitHub Pages trial) the forms say that nothing is sent and no PHP file is published.
const formsEnabled = process.env.FORMS_BACKEND === 'php';

/** Adds the form handler and its closed folder to the built site. */
const formHandler = {
  name: 'form-handler',
  hooks: {
    /** @param {{ dir: URL }} options */
    'astro:build:done': async ({ dir }) => {
      if (!formsEnabled) return;
      await cp(new URL('./server/', import.meta.url), dir, { recursive: true });
      await cp(new URL('./src/data/forms.json', import.meta.url), new URL('./biomimx-private/forms.json', dir));
    },
  },
};

// WEB_SERVER=apache is set only in the build for the Apache hosting (Aruba). It adds .htaccess with real 301
// redirects, so the small forwarding pages of the trial are not built (see src/pages/[...redirect].astro).
const apache = process.env.WEB_SERVER === 'apache';
const allowIndexing = process.env.ALLOW_INDEXING === 'true';

/** Adds the files that only an Apache server reads. */
const apacheFiles = {
  name: 'apache-files',
  hooks: {
    /** @param {{ dir: URL }} options */
    'astro:build:done': async ({ dir }) => {
      if (!apache) return;
      await writeFile(new URL('./.htaccess', dir), buildHtaccess({ basePrefix, redirects, queryRedirects, allowIndexing }));
      await writeFile(new URL('./_astro/.htaccess', dir), assetsHtaccess);
      // robots.txt counts only at the root of a domain, and only a launched site should invite search engines.
      if (allowIndexing && basePrefix === '') await writeFile(new URL('./robots.txt', dir), buildRobots(site));
    },
  },
};

// The Cloudflare Web Analytics token is public (it is in every page), but a wrong value must not pass unnoticed.
const analyticsToken = process.env.CLOUDFLARE_ANALYTICS_TOKEN?.trim();
if (analyticsToken && !/^[A-Za-z0-9_-]{20,64}$/.test(analyticsToken)) {
  throw new Error('CLOUDFLARE_ANALYTICS_TOKEN does not look like a Cloudflare Web Analytics token (only the token, not the whole snippet).');
}

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  markdown: { processor: satteri({ mdastPlugins: [baseLinks] }) },
  integrations: [sitemap({ filter: (page) => !unlisted.has(new URL(page).pathname) }), formHandler, apacheFiles],
});
