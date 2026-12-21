<?php

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
$required = ['ctype', 'curl', 'dom', 'fileinfo', 'filter', 'hash', 'mbstring', 'openssl', 'pcre', 'PDO', 'pdo_mysql', 'session', 'tokenizer', 'xml'];
$missing = array_filter($required, fn ($ext) => ! extension_loaded($ext));
if ($missing) {
    fwrite(STDERR, 'Ekstensi PHP tidak tersedia: '.implode(', ', $missing)."\n");
    exit(1);
}
echo "Ekstensi PHP dan driver PDO MySQL siap.\n";
