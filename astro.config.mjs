// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import redirects from './src/data/redirects.json' with { type: 'json' };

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

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  markdown: { processor: satteri({ mdastPlugins: [baseLinks] }) },
  integrations: [sitemap({ filter: (page) => !redirectPaths.has(new URL(page).pathname) })],
});
