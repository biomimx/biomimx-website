<?php
/**
 * Configuration of the website forms. Template: contains no real value.
 *
 * How to use it (full steps in docs/moduli-microsoft-365.md):
 *   1. Copy this file and name the copy form-config.php.
 *   2. Fill in the three values taken from Microsoft Entra.
 *   3. Upload form-config.php to the folder "biomimx-private" of the web space, next to this file.
 *
 * form-config.php holds a secret: never put it in the repository, in an email or in a chat.
 */

// Asked for directly from the web, this file answers "not found" and shows nothing.
if (!defined('BIOMIMX_FORM')) {
    http_response_code(404);
    exit;
}

return [
    // Microsoft Entra, application "BX - Sito WordPress", page "Overview".
    'tenant_id' => '',      // Directory (tenant) ID
    'client_id' => '',      // Application (client) ID

    // The "Value" of the client secret created for the new website. Not the "Secret ID".
    'client_secret' => '',

    // The mailbox the emails are sent from, and the one that receives them.
    'sender' => 'webmaster@biomimx.com',
    'recipient' => 'info@biomimx.com',
];
