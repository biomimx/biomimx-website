// Tests the form handler (server/api/form.php) with PHP's built-in server and a local stand-in for
// Microsoft's sign-in and Graph endpoints. No request leaves this machine and no real email is sent.
//
//   npm run test:forms        needs the "php" command with the cURL extension
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const site = await mkdtemp(join(tmpdir(), 'biomimx-forms-'));
const privateDir = join(site, 'biomimx-private');
const MOCK_PORT = 8971;
const PHP_PORT = 8972;
const ORIGIN = `http://127.0.0.1:${PHP_PORT}`;
const ENDPOINT = `${ORIGIN}/api/form.php`;
const SECRET = 'test-secret-that-must-never-appear-in-an-answer';

// ---------------------------------------------------------------- stand-in for Microsoft

/** How the stand-in answers: "ok", "secret-expired", "forbidden" or "busy-once". */
let mode = 'ok';
/** Requests received since the last reset. */
let received = [];

const mock = createServer((request, response) => {
  let body = '';
  request.on('data', (chunk) => (body += chunk));
  request.on('end', () => {
    const entry = { url: request.url, headers: request.headers, body };
    received.push(entry);
    const json = (status, data, headers = {}) => {
      response.writeHead(status, { 'Content-Type': 'application/json', ...headers });
      response.end(JSON.stringify(data));
    };

    if (request.url === '/test-tenant/oauth2/v2.0/token') {
      if (mode === 'secret-expired') {
        return json(401, {
          error: 'invalid_client',
          error_description: 'AADSTS7000222: The provided client secret keys for app are expired.',
          error_codes: [7000222],
        });
      }
      return json(200, { token_type: 'Bearer', expires_in: 3599, access_token: 'mock-access-token' });
    }
    if (request.url === '/v1.0/users/webmaster%40biomimx.com/sendMail') {
      if (mode === 'forbidden') return json(403, { error: { code: 'ErrorAccessDenied', message: 'Access is denied.' } });
      if (mode === 'busy-once') {
        mode = 'ok';
        return json(503, { error: { code: 'ServiceUnavailable', message: 'Busy.' } }, { 'Retry-After': '1' });
      }
      response.writeHead(202);
      return response.end();
    }
    json(404, { error: { code: 'NotFound' } });
  });
});

// ---------------------------------------------------------------- site under test

await cp(join(root, 'server'), site, { recursive: true });
await cp(join(root, 'src/data/forms.json'), join(privateDir, 'forms.json'));

const writeConfig = (overrides = {}) =>
  writeFile(
    join(privateDir, 'form-config.php'),
    `<?php
if (!defined('BIOMIMX_FORM')) { http_response_code(404); exit; }
return ${toPhp({
      tenant_id: 'test-tenant',
      client_id: 'test-client',
      client_secret: SECRET,
      sender: 'webmaster@biomimx.com',
      recipient: 'info@biomimx.com',
      test: { login_url: `http://127.0.0.1:${MOCK_PORT}`, graph_url: `http://127.0.0.1:${MOCK_PORT}`, min_seconds: 1 },
      ...overrides,
    })};
`,
  );

function toPhp(value) {
  if (value && typeof value === 'object') {
    return `[${Object.entries(value).map(([key, item]) => `'${key}' => ${toPhp(item)}`).join(', ')}]`;
  }
  return typeof value === 'number' ? String(value) : `'${String(value).replaceAll("'", "\\'")}'`;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const resetCounters = () => rm(join(privateDir, 'data/rate'), { recursive: true, force: true });
const log = async () => (await readFile(join(privateDir, 'data/form.log'), 'utf8').catch(() => '')).trim().split('\n');
const lastLog = async () => (await log()).at(-1) ?? '';

const valid = {
  contact: {
    form: 'contact',
    interest: 'study',
    topic: 'uheart',
    name: 'Ada Lovelace',
    affiliation: 'Analytical Engines Ltd',
    email: 'ada@example.org',
    message: 'We would like to test three compounds.\nSecond line, with an accent: perché.',
    consent: 'on',
    homepage: '',
  },
  quote: {
    form: 'quote',
    package: 'starting',
    kit: 'stretch-10',
    name: 'Grace Hopper',
    affiliation: 'Navy Lab',
    email: 'grace@example.org',
    message: '',
    consent: 'on',
    homepage: '',
  },
};

async function getToken() {
  const response = await fetch(`${ENDPOINT}?token=1`, { headers: { Accept: 'application/json', Origin: ORIGIN } });
  return (await response.json()).token;
}

/** Posts a form like the page does. `options.token` replaces the token; `options.wait` the pause before sending. */
async function submit(fields, options = {}) {
  const token = 'token' in options ? options.token : await getToken();
  await sleep(options.wait ?? 1100);
  const body = new URLSearchParams(fields);
  if (token !== null) body.set('token', token);
  received = [];
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { Accept: options.accept ?? 'application/json', ...(options.origin === null ? {} : { Origin: options.origin ?? ORIGIN }) },
    body,
  });
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: response.status, data, text, mail: mailOf(received) };
}

const mailOf = (requests) => {
  const send = requests.find((entry) => entry.url.endsWith('/sendMail'));
  return send ? { authorization: send.headers.authorization, ...JSON.parse(send.body) } : null;
};

// ---------------------------------------------------------------- tests

const results = [];
function check(name, condition, detail = '') {
  results.push({ name, ok: Boolean(condition) });
  console.log(`${condition ? 'ok  ' : 'FAIL'}  ${name}${condition || !detail ? '' : `\n      ${detail}`}`);
}

async function run() {
  // --- before the configuration file exists
  let response = await fetch(`${ENDPOINT}?check=1`);
  let data = await response.json();
  check('check without configuration reports it missing', response.status === 503 && data.config === 'missing', JSON.stringify(data));

  // Without the configuration file the real minimum time (3 seconds) applies.
  let result = await submit(valid.contact, { wait: 3200 });
  check('submission without configuration fails cleanly', result.status === 503 && result.data?.error === 'unavailable' && !result.mail, result.text);
  await resetCounters();

  await writeConfig({ client_secret: '' });
  data = await (await fetch(`${ENDPOINT}?check=1`)).json();
  check('check with an empty secret reports the configuration incomplete', data.config === 'incomplete', JSON.stringify(data));

  await writeFile(join(privateDir, 'form-config.php'), "<?php\nreturn ['client_secret' => 'it's broken'];\n");
  data = await (await fetch(`${ENDPOINT}?check=1`)).json();
  check('check with a typing mistake in the configuration reports it incomplete', data.config === 'incomplete', JSON.stringify(data));

  await writeConfig();

  // --- success
  mode = 'ok';
  data = await (await fetch(`${ENDPOINT}?check=1`)).json();
  check('check with a working configuration is ok', data.ok === true && data.microsoft === 'ok', JSON.stringify(data));

  result = await submit(valid.contact);
  check('contact form: accepted', result.status === 200 && result.data?.ok === true, result.text);
  const tokenRequest = new URLSearchParams(received.find((entry) => entry.url.endsWith('/token'))?.body ?? '');
  check(
    'sign-in uses client credentials for Graph',
    tokenRequest.get('grant_type') === 'client_credentials' &&
      tokenRequest.get('client_id') === 'test-client' &&
      tokenRequest.get('client_secret') === SECRET &&
      tokenRequest.get('scope') === 'https://graph.microsoft.com/.default',
    tokenRequest.toString(),
  );
  const mail = result.mail;
  check('email is sent with the access token', mail?.authorization === 'Bearer mock-access-token');
  check(
    'email goes only to the configured recipient',
    mail?.message.toRecipients.length === 1 && mail.message.toRecipients[0].emailAddress.address === 'info@biomimx.com',
    JSON.stringify(mail?.message.toRecipients),
  );
  check(
    'reply-to is the visitor',
    mail?.message.replyTo[0].emailAddress.address === 'ada@example.org' && mail.message.replyTo[0].emailAddress.name === 'Ada Lovelace',
  );
  check('email has no cc or bcc', mail && !('ccRecipients' in mail.message) && !('bccRecipients' in mail.message));
  check('email is plain text and kept in Sent Items', mail?.message.body.contentType === 'Text' && mail.saveToSentItems === true);
  check('subject names the form and the sender', mail?.message.subject === 'Website: Talk to a scientist - Ada Lovelace, Analytical Engines Ltd', mail?.message.subject);
  const content = mail?.message.body.content ?? '';
  check(
    'body shows the labels of the choices, the message and its accents',
    content.includes('I am interested in: Running a study with BiomimX (services)') &&
      content.includes('Model or application: uHeart (cardiac safety)') &&
      content.includes('Work email: ada@example.org') &&
      content.includes('Second line, with an accent: perché.') &&
      content.includes(`Sent from ${ORIGIN}/contact/`),
    content,
  );
  check('log records the sending without personal data', (await lastLog()).endsWith('contact\tsent') && !(await log()).join('\n').includes('ada@example.org'));

  result = await submit(valid.quote);
  check(
    'quote form: accepted with an empty optional message',
    result.status === 200 && result.mail?.message.subject === 'Website: Request a quote - Grace Hopper, Navy Lab' && !result.mail.message.body.content.includes('Your message:'),
    result.text,
  );
  check(
    'quote form: body shows package and kit',
    result.mail?.message.body.content.includes('I am interested in: Starting package (3 uBeat® Platform kits and uBoX controller)') &&
      result.mail.message.body.content.includes('uBeat® Platform kit: uBeat® Stretch 10% kit'),
  );
  await resetCounters();

  // --- invalid input
  const invalid = async (name, changes, fields) => {
    const outcome = await submit({ ...valid.contact, ...changes });
    check(
      `invalid input: ${name}`,
      outcome.status === 422 && outcome.data?.error === 'validation' && JSON.stringify(outcome.data.fields) === JSON.stringify(fields) && !outcome.mail,
      outcome.text,
    );
  };
  await invalid('missing name', { name: '' }, ['name']);
  await invalid('malformed email', { email: 'ada@' }, ['email']);
  await invalid('unknown choice', { interest: 'free-money' }, ['interest']);
  await invalid('missing message', { message: '   ' }, ['message']);
  await invalid('missing consent', { consent: '' }, ['consent']);
  await invalid('message too long', { message: 'x'.repeat(5001) }, ['message']);
  await invalid('line break in the name (header injection attempt)', { name: 'Ada\r\nBcc: victim@example.org' }, ['name']);
  await invalid('several fields at once', { name: '', email: 'nope', consent: '' }, ['name', 'email', 'consent']);
  await invalid('control character in a one-line field', { affiliation: 'Acme\u0000Corp' }, ['affiliation']);

  result = await submit({ ...valid.contact, form: 'newsletter' });
  check('unknown form is refused', result.status === 400 && result.data?.error === 'form' && !result.mail, result.text);
  result = await submit({ ...valid.contact, recipient: 'attacker@example.org', to: 'attacker@example.org' });
  check('a recipient sent with the form is ignored', result.mail?.message.toRecipients[0].emailAddress.address === 'info@biomimx.com');
  await resetCounters();

  // --- spam
  result = await submit({ ...valid.contact, homepage: 'https://spam.example' });
  check('spam: honeypot filled is refused and no email is sent', result.status === 422 && result.data?.error === 'spam' && !result.mail && (await lastLog()).includes('honeypot'), result.text);

  result = await submit(valid.contact, { token: null });
  check('spam: no token is refused', result.status === 400 && result.data?.error === 'token' && !result.mail, result.text);

  result = await submit(valid.contact, { token: `${Math.floor(Date.now() / 1000) - 60}.${'a'.repeat(64)}` });
  check('spam: forged token is refused', result.status === 400 && result.data?.error === 'token' && !result.mail, result.text);

  result = await submit(valid.contact, { wait: 0 });
  check('spam: form sent immediately after opening is refused', result.status === 400 && result.data?.error === 'too-fast' && !result.mail, result.text);

  result = await submit(valid.contact, { origin: 'https://evil.example' });
  check('spam: post from another website is refused', result.status === 403 && result.data?.error === 'origin' && !result.mail, result.text);

  result = await submit(valid.contact, { origin: null });
  check('spam: post without Origin or Referer is refused', result.status === 403 && !result.mail, result.text);

  result = await submit({ ...valid.contact, name: 'Buy now www.spam.example' });
  check('spam: link in the name is refused', result.status === 422 && result.data?.error === 'spam' && !result.mail, result.text);

  result = await submit({ ...valid.contact, message: Array.from({ length: 6 }, (_, i) => `https://spam.example/${i}`).join(' ') });
  check('spam: message made of links is refused', result.status === 422 && result.data?.error === 'spam' && !result.mail, result.text);

  result = await submit({ ...valid.contact, message: 'Our paper: https://doi.org/10.1000/xyz and the dataset https://example.org/data' });
  check('a message with two links is accepted', result.status === 200 && result.mail, result.text);
  await resetCounters();

  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await submit(valid.contact, { wait: 1100 })).status);
  check('spam: the sixth message in an hour from one visitor is refused', statuses.join(',') === '200,200,200,200,200,429', statuses.join(','));
  await resetCounters();

  // --- Microsoft failures
  mode = 'forbidden';
  result = await submit(valid.contact);
  check('Graph refuses (permission missing): the visitor gets a failure', result.status === 502 && result.data?.error === 'send', result.text);
  check('Graph refuses: the log says why', (await lastLog()).includes('http-403 ErrorAccessDenied (the application is not allowed to send from webmaster@biomimx.com)'), await lastLog());
  check('the answer never contains the secret or Microsoft details', !result.text.includes(SECRET) && !result.text.includes('ErrorAccessDenied'));

  mode = 'secret-expired';
  result = await submit(valid.contact);
  check('expired secret: the visitor gets a failure and no email is attempted', result.status === 502 && result.data?.error === 'send' && !result.mail, result.text);
  check('expired secret: the log names it', (await lastLog()).includes('sign-in: secret-expired'), await lastLog());
  data = await (await fetch(`${ENDPOINT}?check=1`)).json();
  check('expired secret: the check names it', data.ok === false && data.microsoft === 'secret-expired', JSON.stringify(data));

  mode = 'busy-once';
  result = await submit(valid.contact);
  check('Graph busy once: the handler tries again and succeeds', result.status === 200 && result.mail, result.text);

  mode = 'ok';
  await writeConfig({ test: { login_url: 'http://127.0.0.1:9', graph_url: 'http://127.0.0.1:9', min_seconds: 1 } });
  result = await submit(valid.contact);
  check('Microsoft unreachable: failure, logged as a network error', result.status === 502 && (await lastLog()).includes('sign-in: network'), `${result.text} ${await lastLog()}`);
  await writeConfig();
  await resetCounters();

  // --- other answers
  result = await submit({ ...valid.contact, email: 'nope' }, { accept: 'text/html' });
  check('without JavaScript a failure is a page that gives the email address', result.status === 422 && result.text.includes('<h1>Your message could not be sent</h1>') && result.text.includes('mailto:info@biomimx.com'), result.text);

  response = await fetch(ENDPOINT);
  check('a plain GET is refused', response.status === 405);

  response = await fetch(`${ORIGIN}/biomimx-private/form-config.php`);
  const configText = await response.text();
  check('the configuration file shows nothing when asked for directly', response.status === 404 && configText === '', `${response.status} ${configText}`);

  response = await fetch(`${ENDPOINT}?token=1`);
  check('answers set no cookie and are not cached', !response.headers.has('set-cookie') && response.headers.get('cache-control') === 'no-store');

  const example = await readFile(join(root, 'server/biomimx-private/form-config.example.php'), 'utf8');
  check('the template in the repository holds no secret', /'client_secret' => '',/.test(example) && /'tenant_id' => '',/.test(example));
}

// ---------------------------------------------------------------- start, run, stop

await new Promise((resolve) => mock.listen(MOCK_PORT, '127.0.0.1', resolve));
const php = spawn('php', ['-S', `127.0.0.1:${PHP_PORT}`, '-t', site], { stdio: ['ignore', 'ignore', 'pipe'] });
let phpErrors = '';
php.stderr.on('data', (chunk) => {
  const text = String(chunk);
  if (/PHP (Warning|Notice|Deprecated|Fatal|Parse)/.test(text)) phpErrors += text;
});
php.on('error', () => {
  console.error('The "php" command was not found. Install PHP with the cURL extension to run this test.');
  process.exit(1);
});

try {
  for (let i = 0; i < 50; i++) {
    if (await fetch(ENDPOINT).then(() => true, () => false)) break;
    await sleep(100);
  }
  await run();
  check('PHP reported no warning or notice', phpErrors === '', phpErrors);
} finally {
  php.kill();
  mock.close();
  await rm(site, { recursive: true, force: true });
}

const failed = results.filter((entry) => !entry.ok);
console.log(`\n${results.length - failed.length} of ${results.length} checks passed.`);
process.exit(failed.length > 0 ? 1 : 0);
