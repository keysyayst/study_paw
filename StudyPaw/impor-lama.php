<?php

use App\Support\PaperPdf;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Pdo\Sqlite;

if (PHP_SAPI !== 'cli') {
    exit(1);
}
chdir(__DIR__);
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

function stopImport(string $reason): never
{
    fwrite(STDERR, "\nImpor dihentikan. $reason\n");
    exit(1);
}

if (! extension_loaded('pdo_sqlite')) {
    stopImport('Driver pembaca SQLite lama tidak ditemukan.');
}
if (DB::connection()->getDriverName() !== 'mysql') {
    stopImport('Database tujuan harus MySQL.');
}
if (DB::table('users')->exists() || DB::table('study_items')->exists() || DB::table('study_sessions')->exists()) {
    stopImport('Database MySQL ini sudah berisi data. Tidak ada yang ditimpa. Untuk impor gunakan nama database baru melalui ATUR-MYSQL.bat.');
}
echo "Tutup StudyPaw lama terlebih dulu. File lama hanya dibaca.\n";
echo "Tempel alamat folder StudyPaw lama atau file database.sqlite lalu tekan Enter:\n> ";
$input = trim((string) fgets(STDIN), " \r\n\t\"'");
if ($input === '') {
    stopImport('Alamat kosong.');
}
$path = realpath($input);
if (! $path) {
    stopImport('Folder atau file tidak ditemukan.');
}
if (is_dir($path)) {
    foreach (['database/database.sqlite', 'StudyPaw/database/database.sqlite', 'database.sqlite'] as $candidate) {
        if (is_file($path.'/'.$candidate)) {
            $path = realpath($path.'/'.$candidate);
            break;
        }
    }
}
if (! is_file($path) || ! is_readable($path) || strtolower(pathinfo($path, PATHINFO_EXTENSION)) !== 'sqlite') {
    stopImport('Pilih folder StudyPaw lama yang berisi database/database.sqlite.');
}
$oldRoot = dirname($path, 2);
$phase = 'membaca struktur SQLite lama';
$stats = ['users' => 0, 'study_items' => 0, 'study_sessions' => 0, 'pdf' => 0];
try {
    $flags = PHP_VERSION_ID >= 80400 ? Sqlite::ATTR_OPEN_FLAGS : PDO::SQLITE_ATTR_OPEN_FLAGS;
    $readOnly = PHP_VERSION_ID >= 80400 ? Sqlite::OPEN_READONLY : PDO::SQLITE_OPEN_READONLY;
    $old = new PDO('sqlite:'.$path, null, null, [
        $flags => $readOnly, PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $old->exec('PRAGMA query_only = ON');
    $old->exec('PRAGMA trusted_schema = OFF');
    $old->beginTransaction();
    $columns = [
        'users' => 'id,name,email,email_verified_at,password,created_at,updated_at,goal,focus,rest,thesis',
        'study_items' => 'id,user_id,kind,data,example,created_at,updated_at',
        'study_sessions' => 'id,user_id,token,day,mode,topic,seconds,example,created_at,updated_at',
    ];
    foreach ($columns as $table => $fields) {
        $old->query("SELECT $fields FROM $table LIMIT 0")->closeCursor();
    }
    if (! (int) $old->query('SELECT COUNT(*) FROM users')->fetchColumn()) {
        stopImport('Belum ada akun di sumber. Jalankan MULAI-WINDOWS.bat dan daftar langsung.');
    }
    DB::transaction(function () use ($columns, $old, $oldRoot, &$phase, &$stats) {
        foreach ($columns as $table => $fields) {
            $rows = $old->query("SELECT $fields FROM $table ORDER BY id");
            foreach ($rows as $row) {
                $phase = 'menyalin '.$table.' nomor '.(int) $row['id'];
                $raw = null;
                if ($table === 'study_items') {
                    $data = json_decode($row['data'], true, 512, JSON_THROW_ON_ERROR);
                    if ($row['kind'] === 'papers' && ! empty($data['document'])) {
                        $phase = 'membaca PDF untuk jurnal nomor '.(int) $row['id'].'. Pastikan folder storage/app/private/papers lama masih lengkap';
                        $doc = $data['document'];
                        $dir = realpath($oldRoot.'/storage/app/private/papers/'.(int) $row['user_id']);
                        if (! $dir || ! is_string($doc) || ! preg_match('~^papers/'.(int) $row['user_id'].'/[a-zA-Z0-9_-]+\.pdf$~iD', $doc)) {
                            throw new RuntimeException;
                        }
                        $file = realpath($dir.'/'.basename($doc));
                        if (! $file || dirname($file) !== $dir || ! is_file($file) || filesize($file) > 10485760) {
                            throw new RuntimeException;
                        }
                        $raw = file_get_contents($file);
                        if ($raw === false || $raw === '') {
                            throw new RuntimeException;
                        }
                        $data['document'] = true;
                        $row['data'] = json_encode($data, JSON_THROW_ON_ERROR);
                    }
                }
                DB::table($table)->insert($row);
                if ($raw !== null) {
                    $id = (int) $row['id'];
                    PaperPdf::replace($id, $raw);
                    if ($raw !== PaperPdf::read($id)) {
                        throw new RuntimeException;
                    }
                    $stats['pdf']++;
                }
                $stats[$table]++;
            }
            $phase = 'memeriksa jumlah baris '.$table;
            if (DB::table($table)->count() !== $stats[$table]) {
                throw new RuntimeException;
            }
        }
        $old->rollBack();
    });
} catch (Throwable $error) {
    if (isset($old) && $old->inTransaction()) {
        $old->rollBack();
    }
    stopImport('Gagal saat '.$phase.'. Perubahan impor dibatalkan. Pastikan sumber adalah versi SQLite StudyPaw yang lengkap.');
}
printf("Impor selesai. %d akun, %d entri, %d sesi belajar, %d PDF.\n", $stats['users'], $stats['study_items'], $stats['study_sessions'], $stats['pdf']);
echo "Masuk dengan email dan kata sandi akun lama. File lama tetap utuh.\n";
