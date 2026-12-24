<?php
/**
 * Handler of the two website forms ("Talk to a scientist" and "Request a quote").
 *
 * It checks the submission, then sends one email through Microsoft Graph from the
 * configured sender to the configured recipient, with Reply-To set to the visitor.
 * The recipient comes from the configuration, never from the request.
 *
 * Requires PHP 8.0 or later with the cURL extension (mbstring is not needed). Uses no database, no session and no cookie.
 *
 *   GET  form.php?token=1   a signed timestamp that the page must send back with the form
 *   POST form.php           a submission
 *   GET  form.php?check=1   whether configuration, storage and Microsoft sign-in work (sends no email)
 *
 * Files, all in ../biomimx-private/, which .htaccess closes to the web:
 *   form-config.php   tenant, client id, secret, sender, recipient. Uploaded by hand, never in the repository.
 *   forms.json        the fields of each form, copied from src/data/forms.json when the site is built.
 *   data/             created here: signing key, rate-limit counters, log. No personal data.
 */

declare(strict_types=1);

ini_set('display_errors', '0');

const BIOMIMX_FORM = true;

const PRIVATE_DIR = __DIR__ . '/../biomimx-private';
const CONTACT_EMAIL = 'info@biomimx.com';

/** Seconds between opening the form and sending it: less means a script, more means a stale page. */
const MIN_SECONDS = 3;
const MAX_SECONDS = 7200;

/** Rate limits: [how many, in how many seconds]. */
const LIMIT_SEND_PER_VISITOR = [5, 3600];
const LIMIT_SEND_TOTAL = [100, 86400];
const LIMIT_TOKEN_PER_VISITOR = [60, 3600];
const LIMIT_CHECK_TOTAL = [20, 3600];

const MAX_LINKS_IN_MESSAGE = 5;

main();

function main(): void
{
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');
    header('X-Robots-Tag: noindex');

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET' && isset($_GET['token'])) {
        issue_token();
    }
    if ($method === 'GET' && isset($_GET['check'])) {
        health_check();
    }
    if ($method !== 'POST') {
        header('Allow: POST');
        respond(405, ['ok' => false, 'error' => 'method']);
    }
    handle_submission();
}

/* ---------------------------------------------------------------- requests */

function issue_token(): void
{
    $dir = data_dir();
    if ($dir === null) {
        log_event('-', 'unavailable', 'storage-not-writable');
        respond(503, ['ok' => false, 'error' => 'unavailable']);
    }
    if (!rate_allow($dir, 'token:' . visitor_key($dir), LIMIT_TOKEN_PER_VISITOR)) {
        respond(429, ['ok' => false, 'error' => 'rate']);
    }
    respond(200, ['ok' => true, 'token' => sign_token($dir, time())]);
}

function health_check(): void
{
    $result = ['config' => 'ok', 'storage' => 'ok', 'microsoft' => 'not-tested'];

    $dir = data_dir();
    if ($dir === null) {
        $result['storage'] = 'not-writable';
    } elseif (!rate_allow($dir, 'check', LIMIT_CHECK_TOTAL)) {
        respond(429, ['ok' => false, 'error' => 'rate']);
    }

    $config = load_config();
    if (is_string($config)) {
        $result['config'] = $config;
    } else {
        $token = graph_token($config);
        $result['microsoft'] = $token['ok'] ? 'ok' : $token['reason'];
    }

    $ok = $result['config'] === 'ok' && $result['storage'] === 'ok' && $result['microsoft'] === 'ok';
    // Signing in proves the tenant, the application and the secret. Only a real submission proves the mailbox permission.
    respond($ok ? 200 : 503, ['ok' => $ok] + $result);
}

function handle_submission(): void
{
    $forms = load_forms();
    $formKey = post_string('form');
    if ($forms === null || !isset($forms[$formKey])) {
        respond(400, ['ok' => false, 'error' => 'form']);
    }
    $form = $forms[$formKey];

    if (!same_origin()) {
        log_event($formKey, 'blocked', 'cross-origin');
        respond(403, ['ok' => false, 'error' => 'origin']);
    }

    $dir = data_dir();
    if ($dir === null) {
        log_event($formKey, 'unavailable', 'storage-not-writable');
        respond(503, ['ok' => false, 'error' => 'unavailable']);
    }

    // Honeypot: a field people never see. A script that fills it is refused. The answer is a failure, not a
    // fake success: if a browser ever filled the field for a real person, they would be told to write by email
    // instead of believing that the message had arrived.
    if (post_string('homepage') !== '') {
        log_event($formKey, 'spam', 'honeypot');
        respond(422, ['ok' => false, 'error' => 'spam']);
    }

    $config = load_config();
    $minSeconds = is_array($config) && isset($config['test']['min_seconds']) ? (int) $config['test']['min_seconds'] : MIN_SECONDS;
    $age = token_age($dir, post_string('token'));
    if ($age === null || $age > MAX_SECONDS) {
        log_event($formKey, 'blocked', $age === null ? 'token-invalid' : 'token-expired');
        respond(400, ['ok' => false, 'error' => 'token']);
    }
    if ($age < $minSeconds) {
        log_event($formKey, 'blocked', 'too-fast');
        respond(400, ['ok' => false, 'error' => 'too-fast']);
    }

    [$values, $invalid] = validate($form);
    if ($invalid !== []) {
        respond(422, ['ok' => false, 'error' => 'validation', 'fields' => $invalid]);
    }

    $spam = spam_reason($values);
    if ($spam !== null) {
        log_event($formKey, 'spam', $spam);
        respond(422, ['ok' => false, 'error' => 'spam']);
    }

    if (
        !rate_allow($dir, 'send:' . visitor_key($dir), LIMIT_SEND_PER_VISITOR)
        || !rate_allow($dir, 'send-total', LIMIT_SEND_TOTAL)
    ) {
        log_event($formKey, 'blocked', 'rate-limit');
        respond(429, ['ok' => false, 'error' => 'rate']);
    }

    if (is_string($config)) {
        log_event($formKey, 'unavailable', 'config-' . $config);
        respond(503, ['ok' => false, 'error' => 'unavailable']);
    }

    $token = graph_token($config);
    if (!$token['ok']) {
        log_event($formKey, 'failed', 'sign-in: ' . $token['reason']);
        respond(502, ['ok' => false, 'error' => 'send']);
    }

    $sent = graph_send($config, $token['token'], build_message($config, $form, $values));
    if (!$sent['ok']) {
        log_event($formKey, 'failed', 'send: ' . $sent['reason']);
        respond(502, ['ok' => false, 'error' => 'send']);
    }

    log_event($formKey, 'sent', '');
    respond(200, ['ok' => true]);
}

/* ---------------------------------------------------------------- answers */

/** Answers in JSON to the page's script, and with a small page to a browser that posted the form without it. */
function respond(int $status, array $payload): void
{
    http_response_code($status);
    $wantsJson = stripos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
    $isPost = ($_SERVER['REQUEST_METHOD'] ?? '') === 'POST';

    if ($wantsJson || !$isPost) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($payload, JSON_UNESCAPED_SLASHES);
        exit;
    }

    header('Content-Type: text/html; charset=utf-8');
    $ok = ($payload['ok'] ?? false) === true;
    $title = $ok ? 'Thank you' : 'Your message could not be sent';
    $text = $ok
        ? 'Your message has been sent.'
        : 'Your message could not be sent. Please go back and try again, or write to';
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">'
        . '<title>' . $title . ' | BiomimX</title></head>'
        . '<body style="font-family: system-ui, sans-serif; max-width: 36rem; margin: 4rem auto; padding: 0 1rem; line-height: 1.6">'
        . '<h1>' . $title . '</h1><p>' . $text
        . ($ok ? '' : ' <a href="mailto:' . CONTACT_EMAIL . '">' . CONTACT_EMAIL . '</a>.')
        . '</p></body></html>';
    exit;
}

/* ---------------------------------------------------------------- input */

function post_string(string $name): string
{
    $value = $_POST[$name] ?? '';
    return is_string($value) ? trim($value) : '';
}

/** Length in characters of valid UTF-8 text. */
function text_length(string $text): int
{
    return (int) preg_match_all('/./su', $text);
}

/**
 * Checks every field against the form definition.
 * @return array{0: array<string, array{label: string, value: string}>, 1: string[]} values by field name, invalid field names
 */
function validate(array $form): array
{
    $values = [];
    $invalid = [];

    foreach ($form['fields'] as $field) {
        $name = $field['name'];
        $type = $field['type'] ?? 'text';
        $raw = post_string($name);
        $required = ($field['required'] ?? false) === true;
        $max = (int) ($field['maxLength'] ?? 200);
        $value = $raw;
        $ok = true;

        if (preg_match('//u', $raw) !== 1) {
            $ok = false;
        } elseif ($raw === '') {
            $ok = !$required;
        } elseif ($type === 'select') {
            $ok = false;
            foreach ($field['options'] ?? [] as $option) {
                if ($option['value'] === $raw) {
                    $ok = true;
                    $value = $option['label'];
                }
            }
        } elseif ($type === 'textarea') {
            $value = str_replace(["\r\n", "\r"], "\n", $raw);
            $ok = text_length($value) <= $max && !preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $value);
        } else {
            // One-line fields: no line breaks or other control characters.
            $ok = text_length($raw) <= $max && !preg_match('/[\x00-\x1F\x7F]/', $raw);
            if ($ok && $type === 'email') {
                $ok = filter_var($raw, FILTER_VALIDATE_EMAIL) !== false;
            }
            if ($ok && $required && $type !== 'email') {
                $ok = text_length($raw) >= 2;
            }
        }

        if (!$ok) {
            $invalid[] = $name;
        }
        $values[$name] = ['label' => $field['label'], 'value' => $value];
    }

    if (post_string('consent') === '') {
        $invalid[] = 'consent';
    }

    return [$values, $invalid];
}

/** Signs of an advertisement rather than a request. Returns the reason, or null. */
function spam_reason(array $values): ?string
{
    foreach (['name', 'affiliation'] as $name) {
        if (isset($values[$name]) && preg_match('~https?://|www\.~i', $values[$name]['value'])) {
            return 'link-in-' . $name;
        }
    }
    $message = $values['message']['value'] ?? '';
    if (preg_match('~<a\s|\[url[=\]]|\[link[=\]]~i', $message)) {
        return 'markup-in-message';
    }
    if (preg_match_all('~https?://~i', $message) > MAX_LINKS_IN_MESSAGE) {
        return 'too-many-links';
    }
    return null;
}

/** A browser sends Origin (or at least Referer) with a form. It must be this website. */
function same_origin(): bool
{
    $source = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
    $parts = parse_url($source);
    if (!is_array($parts) || !isset($parts['host'])) {
        return false;
    }
    $sourceHost = strtolower($parts['host']) . (isset($parts['port']) ? ':' . $parts['port'] : '');
    // Behind the host's own proxy the public name can arrive in X-Forwarded-Host instead of Host.
    foreach (['HTTP_HOST', 'HTTP_X_FORWARDED_HOST'] as $header) {
        if ($sourceHost !== '' && strtolower($_SERVER[$header] ?? '') === $sourceHost) {
            return true;
        }
    }
    return false;
}

/* ---------------------------------------------------------------- files */

function load_forms(): ?array
{
    $json = @file_get_contents(PRIVATE_DIR . '/forms.json');
    $forms = is_string($json) ? json_decode($json, true) : null;
    return is_array($forms) ? $forms : null;
}

/** @return array|string the configuration, or why it cannot be used: "missing" or "incomplete" */
function load_config()
{
    $file = PRIVATE_DIR . '/form-config.php';
    if (!is_file($file)) {
        return 'missing';
    }
    // Read the file as it is now: PHP may otherwise keep using a copy from before the secret was renewed.
    if (function_exists('opcache_invalidate')) {
        @opcache_invalidate($file, true);
    }
    try {
        $config = include $file;
    } catch (\Throwable $error) {
        // A typing mistake in the file, for example a missing quote.
        return 'incomplete';
    }
    if (!is_array($config)) {
        return 'incomplete';
    }
    foreach (['tenant_id', 'client_id', 'client_secret', 'sender', 'recipient'] as $key) {
        if (!isset($config[$key]) || !is_string($config[$key]) || trim($config[$key]) === '') {
            return 'incomplete';
        }
        $config[$key] = trim($config[$key]);
    }
    if (
        filter_var($config['sender'], FILTER_VALIDATE_EMAIL) === false
        || filter_var($config['recipient'], FILTER_VALIDATE_EMAIL) === false
        || !preg_match('/^[A-Za-z0-9.-]+$/', $config['tenant_id'])
    ) {
        return 'incomplete';
    }
    return $config;
}

/** The folder for the signing key, the counters and the log. Null when it cannot be written. */
function data_dir(): ?string
{
    $dir = PRIVATE_DIR . '/data';
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
        return null;
    }
    if (!is_dir($dir . '/rate') && !@mkdir($dir . '/rate', 0700) && !is_dir($dir . '/rate')) {
        return null;
    }
    return is_writable($dir) ? $dir : null;
}

/** A random key made on first use. It signs the timestamps and hides the visitors' addresses in the counters. */
function secret_key(string $dir): string
{
    $file = $dir . '/signing.key';
    $key = @file_get_contents($file);
    if (is_string($key) && strlen($key) === 64) {
        return $key;
    }
    $handle = @fopen($file, 'x');
    if ($handle !== false) {
        fwrite($handle, bin2hex(random_bytes(32)));
        fclose($handle);
        @chmod($file, 0600);
    }
    $key = @file_get_contents($file);
    if (!is_string($key) || strlen($key) !== 64) {
        respond(503, ['ok' => false, 'error' => 'unavailable']);
    }
    return $key;
}

function log_event(string $form, string $outcome, string $detail): void
{
    $dir = data_dir();
    if ($dir === null) {
        return;
    }
    $file = $dir . '/form.log';
    if (@filesize($file) > 262144) {
        @rename($file, $file . '.1');
    }
    $line = gmdate('Y-m-d\TH:i:s\Z') . "\t" . $form . "\t" . $outcome . "\t" . preg_replace('/\s+/', ' ', $detail) . "\n";
    @file_put_contents($file, $line, FILE_APPEND | LOCK_EX);
}

/* ---------------------------------------------------------------- spam protection */

function sign_token(string $dir, int $time): string
{
    return $time . '.' . hash_hmac('sha256', 'form-token:' . $time, secret_key($dir));
}

/** Age in seconds of a token issued by sign_token(), or null when it is not one. */
function token_age(string $dir, string $token): ?int
{
    if (!preg_match('/^(\d{10})\.([0-9a-f]{64})$/', $token, $match)) {
        return null;
    }
    if (!hash_equals(sign_token($dir, (int) $match[1]), $token)) {
        return null;
    }
    $age = time() - (int) $match[1];
    return $age < 0 ? null : $age;
}

/**
 * The visitor's network address, stored only as a keyed hash.
 * X-Forwarded-For is included because behind the host's proxy REMOTE_ADDR can be the same for everyone.
 * A sender can forge that header to look like many visitors: the total limit holds in that case.
 */
function visitor_key(string $dir): string
{
    $address = ($_SERVER['REMOTE_ADDR'] ?? 'unknown') . '|' . ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? '');
    return hash_hmac('sha256', $address, secret_key($dir));
}

/**
 * Counts one more event for $bucket and says whether it is still within the limit.
 * @param array{0: int, 1: int} $limit how many, in how many seconds
 */
function rate_allow(string $dir, string $bucket, array $limit): bool
{
    [$max, $window] = $limit;
    $now = time();
    $file = $dir . '/rate/' . hash('sha256', $bucket) . '.json';

    $handle = @fopen($file, 'c+');
    if ($handle === false) {
        return false;
    }
    flock($handle, LOCK_EX);
    $times = json_decode((string) stream_get_contents($handle), true);
    $times = is_array($times) ? array_values(array_filter($times, static fn ($t) => is_int($t) && $t > $now - $window)) : [];
    $allowed = count($times) < $max;
    if ($allowed) {
        $times[] = $now;
    }
    ftruncate($handle, 0);
    rewind($handle);
    fwrite($handle, (string) json_encode($times));
    flock($handle, LOCK_UN);
    fclose($handle);

    if (random_int(1, 50) === 1) {
        foreach (glob($dir . '/rate/*.json') ?: [] as $old) {
            if (@filemtime($old) < $now - 2 * 86400) {
                @unlink($old);
            }
        }
    }
    return $allowed;
}

/* ---------------------------------------------------------------- Microsoft Graph */

/** @return array{status: int, body: string, retryAfter: int} status 0 means the request itself failed */
function http_post(string $url, array $headers, string $body): array
{
    $retryAfter = 0;
    $curl = curl_init($url);
    curl_setopt_array($curl, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HEADERFUNCTION => static function ($curl, string $line) use (&$retryAfter): int {
            if (stripos($line, 'Retry-After:') === 0) {
                $retryAfter = (int) trim(substr($line, 12));
            }
            return strlen($line);
        },
    ]);
    $response = curl_exec($curl);
    $status = (int) curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    return ['status' => is_string($response) ? $status : 0, 'body' => is_string($response) ? $response : '', 'retryAfter' => $retryAfter];
}

/** Test settings may replace Microsoft's addresses, and only with an address on this same machine. */
function service_url(array $config, string $key, string $default): string
{
    $url = $config['test'][$key] ?? null;
    if (is_string($url) && preg_match('~^http://(127\.0\.0\.1|localhost)(:\d+)?$~', $url)) {
        return $url;
    }
    return $default;
}

/** @return array{ok: bool, token?: string, reason?: string} */
function graph_token(array $config): array
{
    $url = service_url($config, 'login_url', 'https://login.microsoftonline.com')
        . '/' . rawurlencode($config['tenant_id']) . '/oauth2/v2.0/token';
    $response = http_post($url, ['Content-Type: application/x-www-form-urlencoded'], http_build_query([
        'grant_type' => 'client_credentials',
        'client_id' => $config['client_id'],
        'client_secret' => $config['client_secret'],
        'scope' => 'https://graph.microsoft.com/.default',
    ]));

    $data = json_decode($response['body'], true);
    if ($response['status'] === 200 && is_array($data) && isset($data['access_token']) && is_string($data['access_token'])) {
        return ['ok' => true, 'token' => $data['access_token']];
    }
    if ($response['status'] === 0) {
        return ['ok' => false, 'reason' => 'network'];
    }

    // https://learn.microsoft.com/en-us/entra/identity-platform/reference-error-codes
    $codes = is_array($data) && isset($data['error_codes']) && is_array($data['error_codes']) ? $data['error_codes'] : [];
    $reasons = [7000222 => 'secret-expired', 7000215 => 'secret-invalid', 700016 => 'application-not-found', 90002 => 'tenant-not-found'];
    foreach ($reasons as $code => $reason) {
        if (in_array($code, $codes, true)) {
            return ['ok' => false, 'reason' => $reason];
        }
    }
    $error = is_array($data) && isset($data['error']) && is_string($data['error']) ? $data['error'] : 'unknown';
    return ['ok' => false, 'reason' => 'http-' . $response['status'] . ' ' . $error];
}

/** @return array{ok: bool, reason?: string} */
function graph_send(array $config, string $token, array $message): array
{
    $url = service_url($config, 'graph_url', 'https://graph.microsoft.com')
        . '/v1.0/users/' . rawurlencode($config['sender']) . '/sendMail';
    $body = (string) json_encode(['message' => $message, 'saveToSentItems' => true], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    $headers = ['Authorization: Bearer ' . $token, 'Content-Type: application/json'];

    $response = http_post($url, $headers, $body);
    if (in_array($response['status'], [429, 503, 504], true)) {
        // Busy: one more try after a short wait.
        sleep(max(1, min(3, $response['retryAfter'])));
        $response = http_post($url, $headers, $body);
    }
    if ($response['status'] === 202) {
        return ['ok' => true];
    }
    if ($response['status'] === 0) {
        return ['ok' => false, 'reason' => 'network'];
    }

    $data = json_decode($response['body'], true);
    $code = is_array($data) && isset($data['error']['code']) && is_string($data['error']['code']) ? $data['error']['code'] : 'unknown';
    $hint = '';
    if ($response['status'] === 403) {
        $hint = ' (the application is not allowed to send from ' . $config['sender'] . ')';
    } elseif ($response['status'] === 404) {
        $hint = ' (mailbox ' . $config['sender'] . ' not found)';
    }
    return ['ok' => false, 'reason' => 'http-' . $response['status'] . ' ' . $code . $hint];
}

/** The email: plain text, addressed to the configured recipient, with Reply-To set to the visitor. */
function build_message(array $config, array $form, array $values): array
{
    $name = $values['name']['value'];
    $email = $values['email']['value'];

    $lines = ['New request from the website form "' . $form['name'] . '".', ''];
    foreach ($values as $field => $entry) {
        if ($field === 'message' || $entry['value'] === '') {
            continue;
        }
        $lines[] = $entry['label'] . ': ' . $entry['value'];
    }
    if (($values['message']['value'] ?? '') !== '') {
        $lines[] = '';
        $lines[] = $values['message']['label'] . ':';
        $lines[] = $values['message']['value'];
    }
    $lines[] = '';
    $lines[] = '--';
    $lines[] = 'Sent from ' . page_url($form['page']) . ' on ' . sent_time() . '.';
    $lines[] = 'The sender accepted the privacy policy. Reply to this email to answer ' . $name . '.';

    $subject = 'Website: ' . $form['name'] . ' - ' . $name . ', ' . $values['affiliation']['value'];

    return [
        'subject' => preg_match('/^.{0,200}/su', $subject, $match) === 1 ? $match[0] : 'Website: ' . $form['name'],
        'body' => ['contentType' => 'Text', 'content' => implode("\n", $lines)],
        'toRecipients' => [['emailAddress' => ['address' => $config['recipient']]]],
        'replyTo' => [['emailAddress' => ['address' => $email, 'name' => $name]]],
    ];
}

function sent_time(): string
{
    try {
        return (new DateTimeImmutable('now', new DateTimeZone('Europe/Rome')))->format('j F Y \a\t H:i') . ' (Italian time)';
    } catch (Exception $exception) {
        return gmdate('j F Y \a\t H:i') . ' UTC';
    }
}

/** The address of the form's page, for the footer of the email. */
function page_url(string $page): string
{
    $host = preg_replace('/[^A-Za-z0-9.:-]/', '', $_SERVER['HTTP_HOST'] ?? '');
    $base = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/form.php'))), '/');
    $https = ($_SERVER['HTTPS'] ?? '') !== '' && ($_SERVER['HTTPS'] ?? '') !== 'off';
    return ($https ? 'https://' : 'http://') . $host . $base . $page;
}
