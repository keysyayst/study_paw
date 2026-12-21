<?php

// Jalankan dengan php tests/smoke.php. Pemeriksaan MySQL memakai satu transaksi sementara.
use App\Http\Controllers\StudyController;
use App\Models\User;
use App\Support\Examples;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

if (PHP_SAPI !== 'cli') {
    exit;
}
chdir(dirname(__DIR__));
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();
function checkThat($ok, $name)
{
    if (! $ok) {
        throw new RuntimeException('Gagal: '.$name);
    }
    echo "OK | $name\n";
}
checkThat(DB::connection()->getDriverName() === 'mysql', 'Driver MySQL aktif');
DB::beginTransaction();
try {
    $prefix = 'test'.Str::random(10);
    $makeUser = fn ($name) => User::create(['name' => $name, 'email' => $prefix.$name.'@example.org', 'password' => Str::random(20)]);
    $a = $makeUser('key');
    $b = $makeUser('mochi');
    Examples::populate($a);
    $controller = new StudyController;
    $as = function ($user, $data = []) {
        $request = Request::create('/', 'POST', $data);
        $request->setUserResolver(fn () => $user);

        return $request;
    };
    checkThat($a->items()->count() > 0 && ! $b->items()->exists(), 'Contoh hanya muncul di akun yang memilihnya');
    $task = $controller->store($as($a, ['title' => 'Baca modul', 'subject' => 'Jaringan', 'priority' => 'Sedang', 'day' => today()->toDateString(), 'done' => false]), 'tasks');
    try {
        $controller->delete($as($b), $task->id);
        throw new RuntimeException('Akses lintas akun tidak boleh terjadi');
    } catch (ModelNotFoundException $e) {
        checkThat(true, 'Akun lain tidak bisa menghapus tugas');
    }
    $card = $a->items()->where('kind', 'cards')->firstOrFail();
    $review = $controller->review($as($a, ['grade' => 'good']), $card->id);
    checkThat($review->data['due'] === today()->addDays(2)->toDateString(), 'Jadwal kartu setelah ulasan');
    $log = ['mode' => 'Pomodoro', 'topic' => 'Uji', 'token' => (string) Str::uuid(), 'parts' => [
        ['day' => today()->subDay()->toDateString(), 'seconds' => 120],
        ['day' => today()->toDateString(), 'seconds' => 180],
    ]];
    $controller->record($as($a, $log));
    $controller->record($as($a, $log));
    checkThat((int) $a->sessionsLog()->where('token', $log['token'])->sum('seconds') === 300, 'Kirim ulang tidak menggandakan waktu');
    $controller->clearExamples($as($a));
    checkThat($a->items()->count() === 1 && $a->sessionsLog()->count() === 2, 'Bersihkan contoh tanpa menghapus entri pribadi');

} finally {
    DB::rollBack();
}
echo "Transaksi uji dibatalkan. Tidak ada akun uji yang disimpan.\n";
