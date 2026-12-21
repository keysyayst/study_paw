# StudyPaw untuk MySQL

Aplikasi belajar dengan Laravel 12, Blade, JavaScript dan MySQL. Versi ini menyimpan akun, materi, sesi, lampiran, progres, timer dan draf Feynman di MySQL. Jalankan layanan MySQL di Laragon setiap kali ingin memakai aplikasi.

## Windows x64

1. Tutup terminal versi lama dengan Ctrl+C. Ekstrak seluruh ZIP ke folder baru yang bisa ditulis, misalnya di Documents.
2. Jalankan **MySQL** di Laragon. Peluncur memakai PHP 8.4.29 yang disertakan di folder mesin. Apache boleh tetap mati.
3. Jika port atau akun MySQL berbeda dari tabel di bawah, buka **ATUR-MYSQL.bat** dan sesuaikan nilai yang diperlukan di Notepad. Simpan dengan Ctrl+S. Jangan mengubah kata sandi server agar sesuai dengan contoh.
4. **Jika punya data versi lama**, jalankan **IMPOR-DATA-LAMA.bat** sebelum membuat akun di versi ini. Ikuti petunjuk impor di bawah.
5. Klik **MULAI-WINDOWS.bat**. Program membuat database dan tabel bila diperlukan. Setelah tulisan **StudyPaw siap** muncul, buka alamat dari terminal jika browser belum terbuka otomatis. Pilih **Daftar gratis** untuk akun baru atau masuk dengan akun hasil impor.
6. Biarkan terminal terbuka. Tekan Ctrl+C untuk berhenti. Jalankan kembali dengan cara yang sama.

### Koneksi lokal bawaan

| Opsi di .env | Nilai |
| --- | --- |
| DB_CONNECTION | mysql |
| DB_HOST | 127.0.0.1 |
| DB_PORT | 3306 |
| DB_DATABASE | studypaw |
| DB_USERNAME | root |
| DB_PASSWORD | Kosong |

Gunakan kredensial instalasi MySQL milikmu. Jika perlu, tulis nilai dengan spasi atau tanda pagar dalam tanda kutip. Akun MySQL berbeda dari akun untuk login di website. Untuk hosting gunakan akun database khusus aplikasi. Database tujuan harus kosong atau sudah berisi instalasi StudyPaw MySQL.

### Memindahkan data lama

- Simpan dulu timer berjalan dan draf Feynman di versi lama sebagai sesi atau catatan. Nilai yang hanya berada di browser versi lama tidak ikut diimpor.
- Setelah menghentikan server lama dan baru, biarkan MySQL tetap aktif. Buka **IMPOR-DATA-LAMA.bat**. Tempel alamat folder lama yang berisi artisan atau file database.sqlite. Contoh folder lama adalah C:\laragon\www\StudyPaw.
- Importir membaca SQLite lama dalam mode baca saja dan mencari lampiran di folder lama. Jangan mencabut atau memindahkan PDF sebelum impor.
- Importir menyalin akun, hash kata sandi, pengaturan, entri, kartu beserta jadwal, riwayat belajar dan lampiran PDF. Sesi login, token pengingat, dan cache lama tidak disalin. Jika lampiran lama tidak ditemukan, transaksi impor akan dibatalkan.
- Setelah jumlah data muncul di terminal, buka **MULAI-WINDOWS.bat** dan masuk menggunakan akun lama. Biarkan folder lama sebagai cadangan.
- Jika tujuan sudah memiliki akun atau data, proses berhenti. Untuk memisahkan data lama, pilih nama baru seperti studypaw_lama lewat **ATUR-MYSQL.bat** dan ulangi impor. Berpindah nama database tidak menghapus database lainnya.

### Memeriksa data

Buka pengelola database di Laragon dan hubungkan ke host dan port yang sama. Refresh daftar database. Di dalam database studypaw, cek tabel berikut setelah melakukan aktivitas di website.

| Tabel | Isi |
| --- | --- |
| users | Akun dan pengaturan |
| study_items | Tugas, catatan, kartu, referensi, progres skripsi dan roadmap. Kolom kind menunjukkan jenis entri. |
| study_sessions | Mode belajar, topik, tanggal dan waktu dalam detik |
| study_workspace | Timer serta empat bagian draf Feynman tiap pengguna |
| study_pdf_parts | Data biner PDF dalam potongan berurutan, terhubung ke study_items |
| sessions | Sesi autentikasi Laravel |

Cadangkan seluruh database beserta kolom biner. Berkas .env memuat kunci aplikasi dan akses basis data. Simpan terpisah secara privat. Jangan mengunggah data atau kredensial ke Git.

## Jalankan dari terminal

Untuk Linux dan macOS dengan MySQL aktif dan PHP 8.2–8.5 yang sudah dikonfigurasi, buka direktori yang berisi `mulai.php` lalu jalankan perintah berikut.

```sh
php mulai.php
```

Pada Ubuntu/Debian dengan PHP bawaan 8.2–8.5, paket untuk lingkungan lokal bisa disiapkan dengan perintah ini.

```sh
sudo apt install php-cli php-mbstring php-xml php-curl php-mysql
```

Peluncur lokal menyiapkan `.env` dari contoh, membuat APP_KEY unik jika masih kosong, memeriksa koneksi dan menyiapkan MySQL, lalu menjalankan migrasi. Server hanya mendengarkan di perangkat ini dan memilih salah satu port 8000–8019. Gunakan alamat dari terminal. Untuk instalasi saja gunakan `php mulai.php --setup`. Untuk impor opsional gunakan perintah php mulai.php --import dengan ekstensi pdo_sqlite sebagai pembaca database lama.

Paket ZIP sudah menyertakan `vendor` dan `composer.lock`. Tidak perlu npm, Vite, Composer, atau API key untuk menjalankan paket lengkap. Jika memakai salinan dari Git tanpa `vendor`, jalankan `composer install --no-dev --prefer-dist` dahulu.

## Panduan singkat

| Menu | Cara menggunakan |
| --- | --- |
| Beranda | Centang tugas, klik judulnya untuk mengedit, dan klik batang grafik untuk melihat durasi per tanggal. Ikon lonceng merangkum tugas dan jadwal ulasan. |
| Ruang Fokus | Isi topik, pilih mode, lalu mulai. Jeda menghentikan hitungan sementara. Centang hijau menyimpan waktu ke Statistik. Panah putar mengatur ulang durasi. |
| Tugas Saya | Atur tanggal, mata kuliah, dan prioritas. Pilih Semua tanggal untuk melihat pekerjaan lama. |
| Smart Notes | Cari berdasarkan judul, isi, atau tag. Pin catatan penting. Buka catatan lalu pilih Jadikan flashcard dan sunting pertanyaan serta jawabannya. |
| Flashcard | Tambah pertanyaan dan jawaban per mata kuliah, lalu pilih latihan bebas atau ulasan terjadwal. |
| Research Manager | Simpan judul, penulis, tahun, DOI, kata kunci, status baca, ringkasan, dan PDF opsional hingga 10 MB. Klik DOI untuk membuka sumber atau unduh lampirannya. |
| Progres Skripsi | Atur judul, tahap, catatan revisi, persentase dan tenggat. Progres total adalah rata-rata seluruh tahap dengan bobot sama. |
| Learning Roadmap | Ketik bidang sendiri atau pilih Programming, Networking, Cybersecurity. Tambahkan target, tautan materi, rencana, tenggat dan persentase. |
| Statistik | Lihat jam per hari, total tujuh hari, riwayat, dan masukkan sesi manual bila lupa menyalakan timer. Hapus entri yang salah lalu masukkan ulang. |
| Pengaturan | Atur nama, target harian, lama fokus dan istirahat, ganti kata sandi, atau hapus data contoh. |

### Empat mode belajar

- **Pomodoro** dimulai dengan 25 menit fokus dan 5 menit istirahat. Fokus penuh tersimpan otomatis. Mulai istirahat dengan tombolnya atau lewati. Setiap empat putaran penuh ada jeda tiga kali lebih panjang. Durasi istirahat tidak masuk statistik.
- **Feynman** memandu pilihan konsep, penjelasan sederhana, pemeriksaan pemahaman dan analogi. Simpan hasilnya ke Smart Notes. Gunakan stopwatch dan centang hijau terpisah untuk mencatat durasi.
- **Active Recall** memungkinkan latihan semua kartu. Jawab sendiri, tampilkan kunci lalu nilai ingatanmu. Jadwal ulasan tetap sama.
- **Spaced Repetition** hanya mengambil kartu yang sudah waktunya diulas. Lupa menjadwalkan ulang hari ini pada latihan berikutnya. Sulit memberi jeda 1 hari. Ingat menggandakan jeda sebelumnya dengan minimum 2 hari. Mudah mengalikan tiga dengan minimum 4 hari. Maksimum 365 hari. Ini penjadwalan sederhana dengan penilaian mandiri.

### Data dan privasi

- Jadwal menggunakan WIB. Grafik menampilkan sesi tersimpan. Sesi yang melintasi tengah malam dipisah per tanggal. Dua mode kartu mulai menghitung waktu saat latihan dimulai. Setelah selesai, tekan centang hijau. Stopwatch berhenti otomatis pada 12 jam.
- Timer dan draf Feynman otomatis disimpan per akun di MySQL. Jeda timer jika ingin menghentikan hitungan dan tunggu indikator simpan draf sebelum menutup tab. Gunakan satu tab aktif saat menyunting agar perubahan terakhir tetap konsisten.
- Laravel tetap membuat log dan cache tampilan di folder storage. Browser memakai cookie untuk login. Aplikasi membaca dan menulis data belajar melalui MySQL.
- Untuk membersihkan data simulasi, pilih **Pengaturan → Hapus data contoh**. Entri yang sudah kamu edit menjadi data pribadi. Penilaian pada kartu contoh ikut dihapus bersama kartunya.
- Tidak ada akun atau kata sandi bawaan. Perubahan kata sandi tersedia setelah masuk. Pemulihan lewat email belum disediakan.

## Pemeriksaan dan pemecahan masalah

```sh
php artisan studypaw:check
php tests/smoke.php
```

Perintah pertama memeriksa database dan akses tulis direktori aplikasi. Pengujian kedua menjalankan pemeriksaan dengan akun uji dalam transaksi MySQL yang dibatalkan setelah pemeriksaan. Gunakan database pengujian yang sudah dimigrasi. Kedua perintah CLI ini untuk PHP 8.2–8.5 yang sudah mengaktifkan ekstensi terkait. Peluncur Windows menjalankan pemeriksaan kesiapan secara otomatis.

| Kendala | Langkah yang bisa dicoba |
| --- | --- |
| PHP tidak ditemukan atau terlalu lama | Periksa `where.exe php` dan `php -v`. Gunakan peluncur di folder utama untuk memanggil PHP bawaan paket. |
| could not find driver | Aktifkan `extension=pdo_mysql` di php.ini yang dipakai CLI, kemudian mulai ulang. |
| ZIP sulit diekstrak | Ekstrak ke folder pendek di luar OneDrive, misalnya langsung ke `C:\` atau `D:\`. Pastikan folder vendor utuh. |
| Halaman 419 | Muat ulang halaman dan masuk kembali di alamat yang sama. Izinkan cookie. |
| File PDF ditolak | Pastikan PDF asli, berekstensi .pdf dan ukurannya maksimal 10 MB. Periksa batas PHP dan web server. |
| Halaman 500 | Baca `storage/logs/laravel.log`, periksa ekstensi PHP dan izin tulis direktori storage, bootstrap/cache dan database. |

## Peta kode

- `routes/web.php` dan `app/Http/Controllers` menangani akun, data pribadi, durasi dan penjadwalan kartu.
- `app/Support/Examples.php` berisi data demo opsional. `database/migrations` berisi struktur tabel.
- `resources/views` berisi Blade, tampilan masuk/daftar, dan animasi SVG Mochi.
- `public/assets/app.js` mengelola halaman dan interaksi, `timer.js` menghitung durasi, `ui.js` menyediakan komponen, dan `style.css` mengatur tampilan responsif.
- Ikon Lucide, font Nunito dan Plus Jakarta Sans disertai lisensi di `public/assets` dan `public/assets/fonts`. Lisensi dependensi PHP terdapat di setiap paket dalam `vendor`.

Panduan untuk demo server tersedia di [TUBES-MANJAR.md](TUBES-MANJAR.md).
