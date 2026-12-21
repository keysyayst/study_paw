<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Support\Str;

class Examples
{
    public static function populate(User $user): void
    {
        $date = fn ($days) => today()->addDays($days)->toDateString();
        $add = fn ($kind, $data) => $user->items()->create(compact('kind', 'data') + ['example' => true]);

        foreach ([
            ['Baca jurnal tentang Zero Trust', 'Skripsi', 'Sedang', true],
            ['Review flashcard protokol TCP/IP', 'Jaringan', 'Rendah', false],
            ['Kerjakan modul praktikum VPN', 'Manajemen Jaringan', 'Sedang', false],
            ['Revisi latar belakang Bab I', 'Skripsi', 'Tinggi', false],
        ] as [$title,$subject,$priority,$done]) {
            $add('tasks', compact('title', 'subject', 'priority', 'done') + ['day' => $date(0)]);
        }
        foreach ([
            ['Konsep Zero Trust', 'Keamanan Jaringan', 'Setiap akses perlu dievaluasi. Apa identitas pengguna, kondisi perangkat, dan sumber daya yang diminta?', 'skripsi, akses'],
            ['MQTT dan CoAP', 'Sistem Terdistribusi', "MQTT menggunakan pola publish/subscribe dengan broker.\nCoAP dapat memakai pola request/response pada perangkat terbatas.", 'IoT, protokol'],
            ['Cara kerja VPN', 'Manajemen Jaringan', "VPN menghubungkan perangkat atau jaringan melalui terowongan virtual.\n\nContoh penggunaan\nMengakses panel server kampus dari rumah setelah login ke VPN.", 'tunneling, jaringan'],
        ] as [$title,$subject,$body,$tags]) {
            $add('notes', compact('title', 'subject', 'body', 'tags') + ['pinned' => false]);
        }
        foreach ([
            ['Apa peran broker MQTT?', 'Menerima pesan dari publisher dan meneruskannya ke subscriber sesuai topik.', 'IoT'],
            ['Apa yang dimaksud dengan latency?', 'Waktu yang dibutuhkan data untuk berpindah dari sumber ke tujuan.', 'Jaringan'],
            ['Apa fungsi DNS?', 'Memetakan nama domain ke data seperti alamat IP.', 'Jaringan'],
            ['Apa perbedaan TCP dan UDP?', 'TCP menyediakan aliran data berurutan dan andal. UDP mengirim datagram tanpa jaminan urutan atau pengiriman.', 'Jaringan'],
        ] as [$question,$answer,$subject]) {
            $add('cards', compact('question', 'answer', 'subject') + ['due' => $date(0), 'interval' => 0, 'reviews' => 0]);
        }
        $add('papers', ['title' => 'Zero Trust Architecture', 'authors' => 'S. Rose, O. Borchert, S. Mitchell, S. Connelly',
            'year' => 2020, 'doi' => '10.6028/NIST.SP.800-207', 'keywords' => 'Zero Trust, NIST',
            'body' => 'Laporan teknis NIST untuk dibaca saat menyusun landasan teori.', 'status' => 'Belum dibaca']);
        foreach (['Bab I · Pendahuluan', 'Bab II · Tinjauan pustaka', 'Bab III · Metode penelitian', 'Implementasi dan pengujian', 'Bab IV · Hasil dan pembahasan', 'Bab V · Penutup'] as $i => $title) {
            $add('thesis', ['title' => $title, 'progress' => [80, 45, 20, 0, 0, 0][$i], 'day' => $date($i * 10 + 4),
                'body' => $i === 0 ? 'Hubungkan rumusan masalah dengan tujuan penelitian.' : '']);
        }
        foreach (['Programming' => 'Buat API dengan Laravel', 'Networking' => 'Simulasikan routing di GNS3', 'Cybersecurity' => 'Pelajari prinsip least privilege'] as $subject => $title) {
            $add('roadmap', compact('title', 'subject') + ['progress' => 25, 'day' => $date(14), 'body' => '', 'link' => null]);
        }
        foreach ([45, 75, 40, 110, 65, 105, 85] as $i => $minutes) {
            $user->sessionsLog()->create(['token' => Str::uuid()->toString(), 'day' => $date($i - 6),
                'mode' => 'Manual', 'topic' => 'Belajar jaringan', 'seconds' => $minutes * 60, 'example' => true]);
        }
    }
}
