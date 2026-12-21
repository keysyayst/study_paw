<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

if (PHP_SAPI !== 'cli') {
    exit(1);
}
chdir(__DIR__);
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

function failSetup(string $why): never
{
    fwrite(STDERR, "\n".$why."\n");
    exit(1);
}

if (config('database.default') !== 'mysql') {
    failSetup('Isi DB_CONNECTION=mysql di StudyPaw/.env. Jangan menyalin .env dari versi SQLite.');
}
$c = config('database.connections.mysql');
$db = (string) $c['database'];
$port = (int) $c['port'];
$host = (string) $c['host'];
if (! preg_match('/^[a-zA-Z0-9_-]{1,64}$/D', $db) || in_array(strtolower($db), ['sys', 'mysql', 'information_schema', 'performance_schema'])) {
    failSetup('DB_DATABASE harus nama database khusus StudyPaw. Gunakan huruf, angka, tanda minus atau garis bawah.');
}
if (! preg_match('/^[a-z0-9.:-]+$/iD', $host) || $port < 1 || $port > 65535) {
    failSetup('Periksa DB_HOST dan DB_PORT.');
}
if ($c['username'] === 'root' && ! in_array($host, ['127.0.0.1', 'localhost', '::1'], true)) {
    failSetup('Untuk MySQL di server lain, gunakan pengguna database khusus StudyPaw.');
}
echo "Memeriksa MySQL pada $host:$port ...\n";
try {
    $pdo = new PDO("mysql:host=$host;port=$port;charset=utf8mb4", $c['username'], $c['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 5,
    ] + $c['options']);
    try {
        $pdo->exec("USE `$db`");
    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? 0) !== 1049) {
            throw $e;
        }
        $pdo->exec("CREATE DATABASE `$db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $pdo->exec("USE `$db`");
        echo "Database $db berhasil dibuat.\n";
    }
    $tables = $pdo->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
    if ($tables && (! in_array('migrations', $tables, true) ||
        ! $pdo->query("SELECT COUNT(*) FROM migrations WHERE migration='2026_01_01_000001_create_study_tables'")->fetchColumn())) {
        failSetup("Database $db sudah berisi tabel lain. Pilih DB_DATABASE baru di StudyPaw/.env. Tidak ada tabel yang dihapus.");
    }
    if (DB::selectOne('SELECT DATABASE() AS current_db')->current_db !== $db) {
        failSetup('Nama database yang dibuka Laravel berbeda. Periksa pengaturan dan cache konfigurasi.');
    }
    echo "Terhubung ke MySQL, database $db.\n";
} catch (Throwable $e) {
    $number = $e instanceof PDOException ? (int) ($e->errorInfo[1] ?? 0) : 0;
    failSetup(match ($number) {
        2002,2003,2005 => "MySQL belum terjangkau. Jalankan MySQL di Laragon dan cek port $port.",
        1045,1698 => 'Login MySQL gagal. Buka ATUR-MYSQL.bat dan sesuaikan DB_USERNAME serta DB_PASSWORD.',
        1044,1142 => "Akun MySQL belum memiliki izin membuat atau memakai $db. Buat database melalui pengelola MySQL dan beri akses ke pengguna aplikasi.",
        default => "Pemeriksaan MySQL gagal (kode $number). Cek driver, kredensial dan izin akun pada database khusus StudyPaw."
    });
}
