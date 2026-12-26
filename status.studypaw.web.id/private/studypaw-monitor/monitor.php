<?php
declare(strict_types=1);

namespace StudyPaw\Monitor;

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

const TARGET = 'https://focus.studypaw.web.id/masuk';
const PERIODS = [1 => 48, 7 => 56, 30 => 60];
const MAX_INCIDENTS = 50;

// The public file contains only aggregated data and the following labels.
const LABELS = [
    'ok' => 'Tersedia',
    'timeout' => 'Batas waktu terlampaui',
    'network' => 'Koneksi gagal',
    'access' => 'Akses publik terhalang',
    'http' => 'Respons layanan bermasalah',
    'page' => 'Halaman masuk tidak dikenali',
];

function classify(int $error, int $http, string $html): string
{
    if ($error !== 0) {
        return $error === 28 ? 'timeout' : 'network';
    }
    if (in_array($http, [401, 403, 429], true) || ($http >= 300 && $http < 400)) {
        return 'access';
    }
    if ($http !== 200) {
        return 'http';
    }
    foreach (['StudyPaw', 'name="email"', 'name="password"', 'name="_token"'] as $marker) {
        if (!str_contains($html, $marker)) {
            return 'page';
        }
    }
    return 'ok';
}

/** Fetch the public sign-in form without credentials, redirects or saved cookies. */
function probe(): array
{
    $curl = curl_init(TARGET);
    if ($curl === false) {
        throw new \RuntimeException('cURL tidak dapat dimulai.');
    }
    $html = '';
    curl_setopt_array($curl, [
        CURLOPT_CONNECTTIMEOUT_MS => 5000,
        CURLOPT_TIMEOUT_MS => 10000,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_USERAGENT => 'StudyPawAvailability/1.0',
        CURLOPT_HTTPHEADER => ['Accept: text/html', 'Cache-Control: no-cache'],
        CURLOPT_ENCODING => '',
        CURLOPT_WRITEFUNCTION => static function ($handle, string $data) use (&$html): int {
            // Only the first 256 KiB are needed to identify this page.
            $remaining = 262144 - strlen($html);
            if ($remaining > 0) {
                $html .= substr($data, 0, $remaining);
            }
            return strlen($data);
        },
    ]);
    curl_exec($curl);
    $code = classify(curl_errno($curl), (int) curl_getinfo($curl, CURLINFO_HTTP_CODE), $html);
    $ms = max(1, (int) round(curl_getinfo($curl, CURLINFO_TOTAL_TIME) * 1000));
    return [$code, $ms];
}

/** One row per minute. The last valid record wins after an interrupted job. */
function history(string $directory, int $now): array
{
    $rows = [];
    $oldest = date('Y-m-d', $now - 31 * 86400);
    foreach (glob($directory . '/????-??-??.csv') ?: [] as $file) {
        $day = basename($file, '.csv');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/D', $day)) {
            continue;
        }
        if ($day < $oldest) {
            unlink($file);
            continue;
        }
        $lines = file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            throw new \RuntimeException('Riwayat tidak terbaca.');
        }
        foreach ($lines as $line) {
            $row = explode(',', $line);
            if (count($row) !== 3 || !ctype_digit($row[0]) || !ctype_digit($row[1]) || !isset(LABELS[$row[2]])) {
                continue;
            }
            $at = (int) $row[0];
            if ($at <= $now) {
                $rows[intdiv($at, 60)] = [$at, (int) $row[1], $row[2]];
            }
        }
    }
    ksort($rows, SORT_NUMERIC);
    return $rows;
}

function saveAtomic(string $path, string $value, int $mode): void
{
    $tmp = $path . '.tmp';
    if (file_put_contents($tmp, $value, LOCK_EX) !== strlen($value)
        || !chmod($tmp, $mode) || !rename($tmp, $path)) {
        @unlink($tmp);
        throw new \RuntimeException('Gagal menyimpan ' . basename($path));
    }
}

/** Split incidents at monitoring gaps. Never infer recovery from missing samples. */
function incidents(array $rows): array
{
    $all = [];
    $current = null;
    $previous = null;
    foreach ($rows as $minute => [$at, $ms, $code]) {
        if ($current !== null && $minute !== $previous + 1) {
            $current['state'] = 'unknown';
            $all[] = $current;
            $current = null;
        }
        if ($code !== 'ok') {
            $current ??= [
                'start' => $at, 'state' => 'ongoing', 'reason' => LABELS[$code],
                'recovered' => null, 'count' => 0,
            ];
            $current['last'] = $at;
            $current['count']++;
        } elseif ($current !== null) {
            $current['state'] = 'resolved';
            $current['recovered'] = $at;
            $all[] = $current;
            $current = null;
        }
        $previous = $minute;
    }
    if ($current !== null) {
        $all[] = $current;
    }
    return array_reverse($all);
}

/** Rolling windows aligned to minutes. No check means no sample in either denominator. */
function snapshot(array $rows): array
{
    $result = ['version' => 1, 'last' => null, 'windows' => []];
    if (!$rows) {
        return $result;
    }
    $end = array_key_last($rows) + 1;
    [$at, $elapsed, $code] = $rows[$end - 1];
    $result['last'] = [
        'at' => $at, 'ok' => $code === 'ok', 'label' => LABELS[$code],
        'ms' => $code === 'ok' ? $elapsed : null,
    ];
    $incidents = incidents($rows);
    foreach (PERIODS as $days => $size) {
        $minutes = $days * 1440;
        $start = $end - $minutes;
        $width = intdiv($minutes, $size);
        $bins = array_fill(0, $size, ['total' => 0, 'ok' => 0, 'ms' => null]);
        $count = $ok = $sum = 0;
        foreach ($rows as $key => [$time, $ms, $reason]) {
            if ($key < $start) {
                continue;
            }
            $index = intdiv($key - $start, $width);
            $count++;
            $bins[$index]['total']++;
            if ($reason === 'ok') {
                $ok++;
                $sum += $ms;
                $bins[$index]['ok']++;
                $bins[$index]['ms'] += $ms;
            }
        }
        foreach ($bins as $index => $bin) {
            if ($bin['ok']) {
                $bins[$index]['ms'] = (int) round($bin['ms'] / $bin['ok']);
            }
        }
        $events = array_values(array_filter($incidents, static fn(array $item) => $item['last'] >= $start * 60));
        $result['windows'][$days] = [
            'from' => $start * 60, 'to' => $end * 60, 'total' => $count, 'ok' => $ok,
            'ms' => $ok ? (int) round($sum / $ok) : null, 'bins' => $bins,
            'incidentCount' => count($events), 'events' => array_slice($events, 0, MAX_INCIDENTS),
        ];
    }
    return $result;
}

function run(string $directory, string $destination, callable $probe): void
{
    if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) {
        throw new \RuntimeException('Folder riwayat tidak dapat dibuat.');
    }
    $lock = fopen($directory . '/check.lock', 'c');
    if (!$lock) {
        throw new \RuntimeException('Kunci pemantauan tidak tersedia.');
    }
    if (!flock($lock, LOCK_EX | LOCK_NB)) {
        fclose($lock);
        return;
    }
    try {
        $now = time();
        $minute = intdiv($now, 60);
        $rows = history($directory, $now);
        if (!isset($rows[$minute])) {
            [$code, $ms] = $probe();
            if (!isset(LABELS[$code]) || !is_int($ms) || $ms < 0) {
                throw new \RuntimeException('Hasil pemeriksaan tidak valid.');
            }
            $path = $directory . '/' . date('Y-m-d', $now) . '.csv';
            $today = is_file($path) ? file_get_contents($path) : '';
            if ($today === false) {
                throw new \RuntimeException('Riwayat hari ini tidak terbaca.');
            }
            saveAtomic($path, $today . "$now,$ms,$code\n", 0600);
            $rows[$minute] = [$now, $ms, $code];
        }
        saveAtomic($destination, json_encode(snapshot($rows), JSON_THROW_ON_ERROR) . "\n", 0644);
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

