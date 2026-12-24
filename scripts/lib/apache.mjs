// Files for a hosting that runs Apache (the BiomimX space on Aruba): `.htaccess` and `robots.txt`.
// They are written into the built site only when it is built with WEB_SERVER=apache.

/** A path or a query value, safe inside a RewriteRule or RewriteCond pattern. */
const escapePattern = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\ ');

/**
 * The `.htaccess` at the root of the site.
 *
 * @param {object} options
 * @param {string} options.basePrefix where the site lives: "" at the root of the domain, "/folder" in a subfolder
 * @param {Record<string, string>} options.redirects old path -> new path, both starting with "/"
 * @param {Record<string, string>} options.queryRedirects "name=value" on the home page address -> new path
 * @param {boolean} options.allowIndexing false keeps every file, PDF and images included, out of search engines
 */
export function buildHtaccess({ basePrefix, redirects, queryRedirects, allowIndexing }) {
  for (const path of [...Object.keys(redirects), ...Object.values(redirects), ...Object.values(queryRedirects)]) {
    if (!/^\/[A-Za-z0-9/_#.-]*$/.test(path)) throw new Error(`Redirect path not supported in .htaccess: ${path}`);
  }

  const queryRules = Object.entries(queryRedirects).flatMap(([query, to]) => [
    `RewriteCond %{QUERY_STRING} (^|&)${escapePattern(query)}(&|$)`,
    `RewriteRule ^$ ${basePrefix}${to} [R=301,NE,QSD,L]`,
  ]);
  // "/old-page/" and "/old-page" both go to the new page in one step.
  const pathRules = Object.entries(redirects).map(
    ([from, to]) => `RewriteRule ^${escapePattern(from.replace(/^\/|\/$/g, ''))}/?$ ${basePrefix}${to} [R=301,NE,L]`,
  );

  return `# Written when the site is built. Do not edit it on the server: the next publication replaces it.
# To change a redirect, edit src/data/redirects.json in the repository.

# HTTP to HTTPS and biomimx.com to www.biomimx.com are not handled here on purpose.
# The hosting (Aruba) already does both; a second rule here could answer differently and loop.

Options -Indexes
DirectoryIndex index.html
ErrorDocument 404 ${basePrefix}/404.html

<FilesMatch "^\\.ht">
  Require all denied
</FilesMatch>

<IfModule mod_rewrite.c>
RewriteEngine On

# The folder with the configuration of the forms is closed here too, not only by its own .htaccess.
RewriteRule ^biomimx-private(/|$) - [F,L]

# Addresses of the previous website, with a permanent redirect (301) to the new page.
${[...queryRules, ...pathRules].join('\n')}
</IfModule>

<IfModule mod_headers.c>
Header always set X-Content-Type-Options "nosniff"
Header always set Referrer-Policy "strict-origin-when-cross-origin"
${
  allowIndexing
    ? '# Search engines are allowed: the site was built with ALLOW_INDEXING=true.'
    : `# Not launched yet: keeps pages, PDF files and images out of search engines.
# The line disappears when the site is built with ALLOW_INDEXING=true.
Header always set X-Robots-Tag "noindex, nofollow"`
}
</IfModule>

<IfModule mod_mime.c>
AddType image/webp .webp
AddType font/woff2 .woff2
AddType video/mp4 .mp4
</IfModule>

<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE text/html text/css text/plain application/javascript application/json application/xml image/svg+xml
</IfModule>
`;
}

/** `.htaccess` of the folder with files whose name changes whenever their content changes: browsers may keep them. */
export const assetsHtaccess = `# Written when the site is built.
<IfModule mod_headers.c>
Header set Cache-Control "public, max-age=31536000, immutable"
</IfModule>
`;

/** `robots.txt`, written only for a launched site at the root of its domain. */
export const buildRobots = (siteUrl) => `User-agent: *
Allow: /

Sitemap: ${new URL('/sitemap-index.xml', siteUrl).href}
`;
