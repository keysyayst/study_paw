<?php

// Peluncur lokal StudyPaw. Tidak mengubah PHP global atau instalasi Laragon.
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

chdir(__DIR__);

function gagal(string $message): void
{
    fwrite(STDERR, "\nStudyPaw: ".$message."\n");
    exit(1);
}

if (PHP_VERSION_ID < 80200 || PHP_VERSION_ID >= 80600) {
    gagal('PHP '.PHP_VERSION.' berada di luar rentang 8.2-8.5. Di Windows, jalankan MULAI-WINDOWS.bat di folder utama.');
}
if (! is_file('vendor/autoload.php')) {
    gagal('Folder vendor belum lengkap. Ekstrak seluruh ZIP dulu.');
}
$portable = in_array('--portable', $argv, true);
if ($portable && (PHP_OS_FAMILY !== 'Windows' || PHP_VERSION_ID !== 80429 || PHP_INT_SIZE !== 8)) {
    gagal('Gunakan mesin PHP 8.4.29 x64 yang disertakan dalam paket.');
}
foreach (['bootstrap/cache', 'storage/framework/cache/data', 'storage/framework/sessions', 'storage/framework/views', 'storage/app/private', 'storage/logs', 'database'] as $dir) {
    if (! is_dir($dir) && ! @mkdir($dir, 0775, true)) {
        gagal('Tidak dapat membuat '.$dir.'. Pilih lokasi yang bisa ditulis.');
    }
    if (! is_writable($dir)) {
        gagal('Tidak dapat menulis ke '.$dir);
    }
}
echo 'Versi aktif: PHP '.PHP_VERSION.' | '.PHP_BINARY."\n";

$import = in_array('--import', $argv, true);
$flags = [];
if ($portable) {
    // -n digunakan pada proses utama, pemeriksaan, migrasi DAN web server.
    $dir = dirname(PHP_BINARY).DIRECTORY_SEPARATOR.'ext';
    $flags = ['-n', '-d', 'extension_dir='.$dir];
    foreach (['openssl', 'curl', 'mbstring', 'fileinfo', 'pdo_mysql'] as $extension) {
        $filename = 'php_'.$extension.'.dll';
        if (! is_file($dir.DIRECTORY_SEPARATOR.$filename)) {
            gagal("File mesin/ext/$filename tidak ditemukan.");
        }
        array_push($flags, '-d', 'extension='.$filename);
    }
}
foreach (['upload_max_filesize=10M', 'post_max_size=15M', 'memory_limit=256M',
    'date.timezone=Asia/Jakarta', 'log_errors=1', 'error_reporting=-1',
    'error_log='.__DIR__.'/storage/logs/php.log'] as $setting) {
    array_push($flags, '-d', $setting);
}
function childProcess(array $arguments)
{
    global $flags;
    $p = proc_open(array_merge([PHP_BINARY], $flags, $arguments), [STDIN, STDOUT, STDERR], $pipes, __DIR__);
    if (! is_resource($p)) {
        gagal('Proses PHP gagal dijalankan. Cek izin folder.');
    }

    return $p;
}
function runCheck(array $arguments, string $error): void
{
    $process = childProcess($arguments);
    if (proc_close($process) !== 0) {
        gagal($error);
    }
}

runCheck(['cek-mesin.php'], 'Periksa daftar ekstensi dan storage/logs/php.log.');
if (! file_exists('.env') && ! @copy('.env.example', '.env')) {
    gagal('Tidak bisa membuat .env. Pastikan folder lengkap dan dapat ditulis.');
}
$config = file_get_contents('.env');
if ($config === false) {
    gagal('Tidak bisa membaca .env.');
}
if (preg_match('/^APP_ENV=production\s*$/m', $config)) {
    gagal('Peluncur hanya untuk lokal. Untuk server, lihat TUBES-MANJAR.md.');
}
if (preg_match('/^APP_KEY=[ \t]*\r?$/m', $config)) {
    $config = preg_replace('/^APP_KEY=[ \t]*\r?$/m', 'APP_KEY=base64:'.base64_encode(random_bytes(32)), $config);
    if (file_put_contents('.env', $config, LOCK_EX) === false) {
        gagal('Tidak bisa menulis .env.');
    }
}
runCheck(['siap-mysql.php'], 'Periksa MySQL di Laragon dan konfigurasi StudyPaw/.env.');
runCheck(['artisan', 'migrate', '--force', '--no-interaction'], 'Migrasi gagal. Periksa storage/logs/laravel.log.');
runCheck(['artisan', 'studypaw:check'], 'Pemeriksaan aplikasi gagal.');
if ($import) {
    if ($portable) {
        array_push($flags, '-d', 'extension=php_pdo_sqlite.dll');
    }
    runCheck(['impor-lama.php'], 'Impor belum selesai. Database lama tidak diubah.');
    exit(0);
}
if (in_array('--setup', $argv, true)) {
    exit(0);
}

$address = null;
for ($port = 8000; $port < 8020; $port++) {
    $socket = @stream_socket_server("tcp://127.0.0.1:$port");
    if ($socket) {
        fclose($socket);
        $address = "127.0.0.1:$port";
        break;
    }
}
if (! $address) {
    gagal('Port lokal 8000-8019 sedang dipakai. Tutup jendela StudyPaw lama dan coba lagi.');
}
$flags = array_merge($flags, ['-d', 'display_errors=0', '-d', 'display_startup_errors=0']);
$server = childProcess(['-S', $address, '-t', 'public']);

// Verifikasi halaman login sebenarnya, bukan hanya status port atau /up.
function loginReady(string $address): bool
{
    $socket = @stream_socket_client('tcp://'.$address, $errno, $errstr, 0.5);
    if (! $socket) {
        return false;
    }
    stream_set_timeout($socket, 5);
    fwrite($socket, "GET /masuk HTTP/1.1\r\nHost: ".$address."\r\nAccept: text/html\r\nConnection: close\r\n\r\n");
    $response = stream_get_contents($socket);
    fclose($socket);

    return is_string($response) && preg_match('~^HTTP/1\.[01] 200 ~', $response)
        && str_contains($response, 'StudyPaw') && str_contains($response, 'name="email"')
        && str_contains($response, 'name="_token"') && ! str_contains($response, 'Deprecated:');
}

$ready = false;
for ($i = 0; $i < 12; $i++) {
    usleep(250000);
    if (! proc_get_status($server)['running']) {
        break;
    }
    if (loginReady($address)) {
        $ready = true;
        break;
    }
}
if (! $ready) {
    if (proc_get_status($server)['running']) {
        proc_terminate($server);
    }
    proc_close($server);
    gagal('Halaman masuk belum merespons dengan benar. Lihat storage/logs/laravel.log dan storage/logs/php.log. Bila perlu, kirim tangkapan layar pesan pertama tanpa informasi akun.');
}
$url = 'http://'.$address.'/';
echo "\nStudyPaw siap. Halaman masuk terverifikasi (HTTP 200).\nBuka ".$url."\nBiarkan jendela ini terbuka. Tekan Ctrl+C untuk berhenti.\n\n";
if (PHP_OS_FAMILY === 'Windows' && ! in_array('--no-browser', $argv, true)) {
    $browser = @popen('start "" "'.$url.'"', 'r');
    if (is_resource($browser)) {
        pclose($browser);
    }
}
exit(proc_close($server));
