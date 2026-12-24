// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { cp } from 'node:fs/promises';
import redirects from './src/data/redirects.json' with { type: 'json' };
import forms from './src/data/forms.json' with { type: 'json' };

// On GitHub Pages the site lives under /<repository>/; on a real domain BASE_PATH stays "/".
const site = process.env.SITE_URL || 'https://ringo977.github.io';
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

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  markdown: { processor: satteri({ mdastPlugins: [baseLinks] }) },
  integrations: [sitemap({ filter: (page) => !unlisted.has(new URL(page).pathname) }), formHandler],
});
