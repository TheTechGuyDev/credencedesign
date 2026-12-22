<?php
// Receives the contact form and emails it. The address is set in config.php (see config.sample.php).
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');

function done(bool $ok, string $message, int $code = 200): void {
    http_response_code($code);
    echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}
function field(string $key, int $max): string {
    $v = $_POST[$key] ?? '';
    return is_string($v) ? mb_substr(trim($v), 0, $max) : '';
}

// Always answer in a form the page can read, even if the server fails
ini_set('display_errors', '0');
set_exception_handler(function (Throwable $e): void {
    error_log('contact.php: ' . $e->getMessage());
    done(false, 'The message was not sent because of a problem on our side. Please try again later.', 500);
});

// TEMPORARY: server check
if (isset($_GET['servercheck'])) {
    $c = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : null;
    echo json_encode(['php' => PHP_VERSION, 'mail' => function_exists('mail'), 'fsockopen' => function_exists('fsockopen'), 'stream_socket_client' => function_exists('stream_socket_client'), 'config' => is_array($c), 'temp' => is_writable(sys_get_temp_dir())]);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') done(false, 'Please use the contact form.', 405);
$thanks = 'Thank you. Your message has been sent and we will reply as soon as possible.';
if (field('website', 200) !== '') done(true, $thanks); // hidden field that only bots fill in

$oneLine = fn(string $s): string => preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $s) ?? '';
$name    = $oneLine(field('name', 100));
$email   = field('email', 150);
$phone   = $oneLine(field('phone', 40));
$service = $oneLine(field('service', 80));
$message = field('message', 5000);

if ($name === '' || $message === '') done(false, 'Please fill in your name and message.', 422);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) done(false, 'Please check your email address.', 422);

$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
$to   = $config['to'] ?? '';
$from = $config['from'] ?? '';
if (!filter_var($to, FILTER_VALIDATE_EMAIL) || !filter_var($from, FILTER_VALIDATE_EMAIL)) {
    error_log('contact.php: config.php is missing or has no valid addresses');
    done(false, 'The message was not sent because the form is not set up yet.', 503);
}

// At most 5 messages an hour from one visitor
$file = sys_get_temp_dir() . '/cdb-contact-' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
$recent = array_filter(array_map('intval', explode("\n", (string) @file_get_contents($file))), fn($t) => $t > time() - 3600);
if (count($recent) >= 5) done(false, 'You have sent several messages already. Please try again in an hour.', 429);

$body = "Name: $name\nEmail: $email\nPhone: " . ($phone ?: '-') . "\nService: " . ($service ?: '-') . "\n\n$message\n";
$sent = mail($to, '=?UTF-8?B?' . base64_encode("Website message from $name") . '?=', $body, [
    'From' => $from, 'Reply-To' => $email, 'Content-Type' => 'text/plain; charset=UTF-8',
]);
if (!$sent) done(false, 'The message was not sent. Please try again later.', 500);
@file_put_contents($file, implode("\n", [...$recent, time()]), LOCK_EX);
done(true, $thanks);
