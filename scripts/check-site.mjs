// Checks a published copy of the site from the outside, with read-only requests: pages, old addresses,
// search-engine block, closed folder, form handler. It sends no form and no email.
//
//   npm run check:site -- https://www.example.com/folder/             a copy that is not launched yet
//   npm run check:site -- https://www.example.com/ --launched         the launched site
//   add --forms-ready to require that the forms are configured
import { readFile } from 'node:fs/promises';

const args = process.argv.slice(2);
const address = args.find((arg) => !arg.startsWith('--'));
const launched = args.includes('--launched');
const formsReady = args.includes('--forms-ready');
if (!address) {
  console.error('Usage: npm run check:site -- <address of the site> [--launched] [--forms-ready]');
  process.exit(2);
}

const site = new URL(address.endsWith('/') ? address : `${address}/`);
const basePrefix = site.pathname.replace(/\/$/, '');
const read = async (file) => JSON.parse(await readFile(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
const redirects = await read('redirects.json');
const queryRedirects = await read('redirects-query.json');
const forms = await read('forms.json');

let failures = 0;
let warnings = 0;
const pass = (text) => console.log(`ok    ${text}`);
const fail = (text) => (failures++, console.log(`FAIL  ${text}`));
const warn = (text) => (warnings++, console.log(`warn  ${text}`));
const expect = (condition, text, detail = '') => (condition ? pass(text) : fail(`${text}${detail ? ` (${detail})` : ''}`));

/** One request, without following redirects. */
async function get(path, options = {}) {
  const url = path.startsWith('http') ? new URL(path) : new URL(path.replace(/^\//, ''), site);
  try {
    const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000), ...options });
    const text = options.method === 'HEAD' ? '' : await response.text();
    return { status: response.status, headers: response.headers, text, location: response.headers.get('location') };
  } catch (error) {
    return { status: 0, headers: new Headers(), text: '', location: null, error: String(error.cause?.code ?? error.message) };
  }
}
const hasNoindex = (value) => /noindex/i.test(value ?? '');
const metaRobots = (html) => html.match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? '';

console.log(`Checking ${site.href} as ${launched ? 'the launched site' : 'a copy that is not launched'}\n`);

// ---------------------------------------------------------------- pages
const home = await get('');
expect(home.status === 200 && home.text.includes('BiomimX'), 'home page answers', `status ${home.status} ${home.error ?? ''}`);
if (home.status !== 200) {
  console.log('\nThe site does not answer: the other checks were skipped.');
  process.exit(1);
}
for (const path of ['services/', 'models/uheart/', 'news/', 'contact/', 'request-a-quote/', 'cookie-policy/', 'sitemap-index.xml']) {
  const page = await get(path);
  expect(page.status === 200, `/${path} answers`, `status ${page.status}`);
}
const missing = await get(`check-${Date.now()}-not-a-page/`);
expect(missing.status === 404 && missing.text.includes('This page does not exist'), 'an address that does not exist shows the "not found" page with status 404', `status ${missing.status}`);

// ---------------------------------------------------------------- search engines
const pdf = home.text.match(/href="([^"]+\.pdf)"/)?.[1] ?? (await get('products/support/')).text.match(/href="([^"]+\.pdf)"/)?.[1];
const pdfHead = pdf ? await get(new URL(pdf, site).href, { method: 'HEAD' }) : null;
if (launched) {
  expect(!hasNoindex(metaRobots(home.text)) && !hasNoindex(home.headers.get('x-robots-tag')), 'search engines are allowed on the pages');
  expect(!home.text.includes('class="trial"'), 'the "Trial version" banner is gone');
  if (basePrefix === '') {
    const robots = await get('robots.txt');
    expect(robots.status === 200 && robots.text.includes('Sitemap:'), 'robots.txt points to the sitemap', `status ${robots.status}`);
  }
} else {
  expect(hasNoindex(metaRobots(home.text)), 'pages carry the "noindex" tag');
  expect(hasNoindex(home.headers.get('x-robots-tag')), 'the server adds the "noindex" header to pages');
  if (pdfHead) expect(hasNoindex(pdfHead.headers.get('x-robots-tag')), 'the server adds the "noindex" header to PDF files', `status ${pdfHead.status}`);
  expect(home.text.includes('class="trial"'), 'the "Trial version" banner is shown');
}

// ---------------------------------------------------------------- old addresses
let good = 0;
const checkRedirect = async (from, to) => {
  const answer = await get(from.replace(/^\//, ''));
  const target = answer.location ? new URL(answer.location, site) : null;
  const expected = new URL(`${basePrefix}${to}`, site);
  if (answer.status === 301 && target && target.host === expected.host && target.pathname + target.hash === expected.pathname + expected.hash) {
    const final = await get(target.href);
    if (final.status === 200) return good++;
    return fail(`${from} redirects to ${to}, but that page answers ${final.status}`);
  }
  fail(`${from} should redirect (301) to ${to}: got ${answer.status} ${answer.location ?? ''}`);
};
for (const [from, to] of Object.entries(redirects)) await checkRedirect(from, to);
for (const [query, to] of Object.entries(queryRedirects)) await checkRedirect(`/?${query}`, to);
const total = Object.keys(redirects).length + Object.keys(queryRedirects).length;
expect(good === total, `${good} of ${total} old addresses redirect in one step (301) to a page that answers`);
const noSlash = await get('uheart');
expect(noSlash.status === 301 && /\/models\/uheart\/$/.test(noSlash.location ?? ''), 'an old address without the final slash redirects too', `${noSlash.status} ${noSlash.location ?? ''}`);

// ---------------------------------------------------------------- closed folder
for (const file of ['form-config.php', 'form-config.example.php', 'forms.json', 'deploy-manifest.txt', 'data/form.log', 'data/signing.key', '.htaccess', '']) {
  const answer = await get(`biomimx-private/${file}`);
  const leaked = /client_secret|tenant_id|"fields"|[0-9a-f]{64}/.test(answer.text);
  expect([403, 404].includes(answer.status) && !leaked, `biomimx-private/${file} is closed`, `status ${answer.status}${leaked ? ', CONTENT VISIBLE' : ''}`);
}
const htaccess = await get('.htaccess');
expect(htaccess.status === 403 || htaccess.status === 404, '.htaccess cannot be read', `status ${htaccess.status}`);

// ---------------------------------------------------------------- forms
const handler = await get('api/form.php');
expect(handler.status === 405, 'the form handler runs (PHP works) and refuses a plain request', `status ${handler.status}`);
for (const form of Object.values(forms)) {
  const page = await get(form.confirmation.replace(/^\//, ''));
  expect(page.status === 200 && hasNoindex(metaRobots(page.text)), `confirmation page ${form.confirmation} exists and is kept out of search engines`, `status ${page.status}`);
  const formPage = await get(form.page.replace(/^\//, ''));
  expect(formPage.text.includes(`data-endpoint="${basePrefix}/api/form.php"`), `the form on ${form.page} is connected to the handler`);
}
const check = await get('api/form.php?check=1');
let state = null;
try {
  state = JSON.parse(check.text);
} catch {}
if (state?.ok === true) pass('forms: configuration, storage and Microsoft sign-in are fine (no email was sent; delivery is proven only by sending a form)');
else {
  const detail = state ? `config: ${state.config}, storage: ${state.storage}, microsoft: ${state.microsoft}` : `status ${check.status}`;
  (formsReady ? fail : warn)(`forms are not ready (${detail}). See docs/moduli-microsoft-365.md`);
}

// ---------------------------------------------------------------- extras
const asset = home.text.match(/href="([^"]*\/_astro\/[^"]+\.css)"/)?.[1];
if (asset) {
  const answer = await get(new URL(asset, site).href, { method: 'HEAD' });
  if (/immutable/.test(answer.headers.get('cache-control') ?? '')) pass('files with a versioned name are cached by browsers');
  else warn('files with a versioned name have no long cache (mod_headers may be off): the site works, but is slower on repeat visits');
}
const analytics = /static\.cloudflareinsights\.com\/beacon\.min\.js/.test(home.text);
console.log(`info  Cloudflare Web Analytics snippet: ${analytics ? 'present' : 'not present'}`);

if (site.protocol === 'https:') {
  const plain = await get(`http://${site.host}${site.pathname}`);
  const ok = [301, 302, 307, 308].includes(plain.status) && (plain.location ?? '').startsWith('https://');
  (ok ? pass : launched ? fail : warn)(`http:// is sent to https:// by the hosting${ok ? '' : ` (got ${plain.status} ${plain.location ?? plain.error ?? ''})`}`);
  if (site.hostname.startsWith('www.')) {
    const bare = await get(`https://${site.hostname.slice(4)}${site.pathname}`);
    const okBare = [301, 302, 307, 308].includes(bare.status) && (bare.location ?? '').startsWith(`https://${site.hostname}`);
    (okBare ? pass : launched ? fail : warn)(`the address without "www" is sent to "www" by the hosting${okBare ? '' : ` (got ${bare.status} ${bare.location ?? bare.error ?? ''})`}`);
  }
}

console.log(`\n${failures === 0 ? 'No failures' : `${failures} failure(s)`}, ${warnings} warning(s).`);
process.exit(failures === 0 ? 0 : 1);
