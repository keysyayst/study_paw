<?php
declare(strict_types=1);

namespace StudyPaw\Monitor;

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/monitor.php';

function expect(bool $value, string $label): void
{
    if (!$value) {
        throw new \RuntimeException("Gagal menguji $label");
    }
}

$body = 'StudyPaw <input name="email"><input name="password"><input name="_token">';
expect(classify(0, 200, $body) === 'ok', 'formulir');
expect(classify(0, 200, '<html></html>') === 'page', 'halaman pengganti');
expect(classify(0, 302, $body) === 'access', 'pengalihan');
expect(classify(0, 503, $body) === 'http', 'kesalahan layanan');
expect(classify(28, 0, '') === 'timeout' && classify(7, 0, '') === 'network', 'koneksi');
expect(snapshot([])['last'] === null, 'tanpa data');
$rows = [];
$end = intdiv(time(), 60);
foreach ([43200, 43199, 10080, 10079, 1440, 1439] as $age) {
    $rows[$end - $age] = [($end - $age) * 60, 90, 'ok'];
}
foreach ([7 => 'timeout', 6 => 'network', 5 => 'ok', 4 => 'http', 2 => 'access', 1 => 'ok', 0 => 'page'] as $age => $code) {
    $rows[$end - $age] = [($end - $age) * 60, $code === 'ok' ? 120 : 2000, $code];
}
$result = snapshot($rows);
expect(!$result['last']['ok'] && $result['last']['ms'] === null, 'kegagalan terakhir');
foreach ([1 => 8, 7 => 10, 30 => 12] as $period => $count) {
    $window = $result['windows'][$period];
    expect($window['total'] === $count, 'batas periode');
    expect(array_sum(array_column($window['bins'], 'total')) === $count, 'cakupan grafik');
    expect($window['incidentCount'] === 4, 'jumlah gangguan');
    expect(array_column($window['events'], 'state') === ['ongoing', 'resolved', 'unknown', 'resolved'], 'jeda dan pemulihan');
    expect($window['events'][3]['count'] === 2, 'penggabungan gangguan');
}
expect($result['windows'][1]['ok'] === 3 && $result['windows'][1]['ms'] === 110, 'rata-rata hanya saat tersedia');
echo "Semua uji lokal lulus. Tidak ada permintaan ke situs atau perubahan data.\n";

