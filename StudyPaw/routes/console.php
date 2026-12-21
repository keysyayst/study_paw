<?php

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Schema;

Artisan::command('studypaw:check', function () {
    if (DB::connection()->getDriverName() !== 'mysql') {
        $this->error('StudyPaw membutuhkan MySQL.');

        return 1;
    }
    $db = DB::selectOne('SELECT DATABASE() as db_name')->db_name;
    foreach (['users', 'study_items', 'study_sessions', 'study_pdf_parts', 'study_workspace'] as $table) {
        if (! Schema::hasTable($table)) {
            $this->error('Tabel belum siap: '.$table);

            return 1;
        }
    }
    foreach ([storage_path('app/private'), storage_path('framework/views'), base_path('bootstrap/cache')] as $directory) {
        if (! is_writable($directory)) {
            $this->error('Periksa izin tulis: '.$directory);

            return 1;
        }
    }
    $message = 'StudyPaw OK | MySQL aktif di database '.$db.'. Tabel dan direktori siap.';
    Log::info($message);
    $this->info($message);

    return 0;
})->purpose('Cek koneksi database dan direktori StudyPaw');

Schedule::command('studypaw:check')->dailyAt('07:00');
