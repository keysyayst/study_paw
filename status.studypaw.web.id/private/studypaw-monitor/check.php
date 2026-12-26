<?php
declare(strict_types=1);

namespace StudyPaw\Monitor;

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

if (PHP_VERSION_ID < 80200 || !extension_loaded('curl') || !extension_loaded('ctype')) {
    fwrite(STDERR, "Gunakan PHP CLI 8.2+ dengan cURL dan ctype.\n");
    exit(1);
}

date_default_timezone_set('Asia/Jakarta');
umask(0077);
require __DIR__ . '/monitor.php';

try {
    $root = dirname(__DIR__, 2) . '/public_html';
    if (!is_dir($root) || !is_writable($root)) {
        throw new \RuntimeException('Periksa lokasi dan izin tulis public_html untuk pemilik domain.');
    }
    run(__DIR__ . '/data', $root . '/live.json', __NAMESPACE__ . '\\probe');
    if (in_array('--show', $argv, true)) {
        $data = json_decode(file_get_contents($root . '/live.json'), true, 512, JSON_THROW_ON_ERROR);
        $last = $data['last'];
        if ($last) {
            echo date('d-m-Y H:i:s', $last['at']) . ' WIB | ' . $last['label']
                 . ($last['ok'] ? ' | ' . $last['ms'] . ' ms' : '') . PHP_EOL;
        } else {
            echo "Pemeriksaan masih berjalan. Coba lagi sebentar.\n";
        }
    }
} catch (\Throwable $error) {
    fwrite(STDERR, 'StudyPaw — ' . $error->getMessage() . PHP_EOL);
    exit(1);
}

