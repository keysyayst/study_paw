# StudyPaw untuk demo Manajemen Jaringan

Panduan ini mencakup pemasangan aplikasi pada subdomain di server HestiaCP yang sudah tersedia. Siapkan domain milik kelompok, server Linux, akun panel, dan akses terminal yang sesuai. Pembuatan server, VPN, firewall, domain dan tunnel tetap dilakukan di infrastruktur kelompok.

## 1. Pasang aplikasi pada subdomain khusus

Gunakan contoh `study.example.com` dan pengguna Hestia `mahasiswa` sebagai pengganti dalam panduan ini. Ubah semua contoh sesuai server sendiri.

1. Tambahkan subdomain di menu Web Hestia. Pilih versi PHP 8.2–8.5 yang juga tersedia di terminal. Periksa `php -v` dan `php -m`. Laravel memerlukan ekstensi pada daftar di [panduan deployment Laravel 12](https://laravel.com/docs/12.x/deployment). Aktifkan driver PDO MySQL pada CLI dan PHP web server.
2. Siapkan direktori khusus yang kosong untuk aplikasi. Gunakan **Custom document root** dan pilih subdomain yang sama dengan jalur `/StudyPaw/public/`. Tujuannya adalah `/home/mahasiswa/web/study.example.com/public_html/StudyPaw/public/`. Terapkan dan periksa konfigurasi sebelum mengunggah berkas sensitif. Hanya isi direktori `public` yang boleh dilayani web server.
3. Unggah hanya subfolder StudyPaw dari paket bersih ke `public_html` agar berkas `artisan` berada di `public_html/StudyPaw`. Jika mengunggah lewat komputer, pastikan `.env.example` dan `public/.htaccess` ikut tersalin. Hindari folder ganda. Simpan arsip ZIP di luar direktori yang dilayani web server.
4. Pada Apache, gunakan rewrite dengan `public/.htaccess`. Pada Nginx tanpa Apache, gunakan template yang meneruskan rute aplikasi ke `public/index.php` menggunakan `try_files $uri $uri/ /index.php?$query_string;` di blok lokasi utama. Gunakan konfigurasi panel yang sesuai dan hindari cache halaman akun.
5. Berikan akses tulis untuk pengguna proses PHP pada `storage` dan `bootstrap/cache`. Hindari izin tulis untuk semua pengguna. Untuk dukungan PDF 10 MB, siapkan `upload_max_filesize=10M`, `post_max_size=15M` dan batas request web server yang memadai.

Lihat [pengaturan domain HestiaCP](https://hestiacp.com/docs/user-guide/web-domains) untuk opsi root direktori, PHP, SSL, dan log.

## 2. Inisialisasi instalasi baru

Masuk sebagai pengguna pemilik proyek. Jalankan perintah ini dari terminal. Pembuatan kunci cukup sekali untuk setiap instalasi baru. Pertahankan kunci lama ketika melakukan pembaruan atau pemulihan.

```sh
cd /home/mahasiswa/web/study.example.com/public_html/StudyPaw
test -f .env || cp .env.example .env
php artisan key:generate
```

Buat database dan pengguna khusus lewat Hestia. Isi nilai di `.env` sesuai nama lengkap dan kredensial yang diberikan panel. Jangan menyalin kata sandi ke laporan.

```dotenv
APP_ENV=production
APP_DEBUG=false
APP_URL=https://study.example.com
SESSION_SECURE_COOKIE=true
SESSION_DRIVER=database
CACHE_STORE=database
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=mahasiswa_studypaw
DB_USERNAME=mahasiswa_studypaw
DB_PASSWORD="ganti_dengan_kata_sandi_database"
ALLOW_REGISTRATION=true
```

Gunakan database MySQL khusus StudyPaw. Folder mesin Windows dan file batch hanya untuk peluncuran lokal. Data laptop tidak disalin otomatis ke server. Jika membawa data lokal, gunakan cadangan MySQL yang menyertakan tabel lampiran biner dan pulihkan ke database kosong.

```sh
php artisan migrate --force
php artisan studypaw:check
php artisan config:cache
php artisan view:cache
```

Migrasi menyiapkan tabel pengguna, sesi login, cache, tugas, catatan, kartu, referensi, progres, dan log durasi. Entitas belajar menggunakan kolom `kind` dan `data` di tabel `study_items`. Setelah mengubah `.env`, jalankan kembali `php artisan config:cache`.

## 3. Hubungkan domain dan siapkan demo

- Aktifkan HTTPS dan sertifikat yang cocok untuk subdomain. Jika kelompok memakai Cloudflare Tunnel, sambungkan hostname aplikasi ke layanan web internal yang benar. Sesuaikan Host dan nama sertifikat origin untuk virtual host Hestia. Verifikasi koneksi ke origin. Gunakan [panduan published application Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/routing-to-tunnel/).
- Batasi akses panel dan administrasi server sesuai kebijakan VPN kelompok. Arahkan subdomain belajar ke web aplikasi. Jangan menggunakan peluncur lokal `mulai.php` pada server publik.
- Saat menyiapkan akun kelompok, batasi dulu siapa yang dapat membuka situs. Buat akun demo. Sesudah semua akun tersedia, ubah `ALLOW_REGISTRATION=false` dan jalankan `php artisan config:cache` bila pendaftaran publik tidak diperlukan. Hindari memakai data skripsi atau jurnal pribadi dalam demo.
- Alamat `/up` menunjukkan aplikasi berhasil melakukan boot. Gunakan juga `php artisan studypaw:check` untuk memeriksa database dan direktori. Periksa log server bila rute selain halaman awal menghasilkan 404.

## 4. Contoh cron di Hestia

StudyPaw menyediakan pemeriksaan harian pukul 07.00 WIB. Bila ingin mendemokan cron, buat entri Hestia untuk menjalankan scheduler tiap menit sebagai pengguna proyek, sesuaikan path PHP, lalu simpan.

```sh
cd /home/mahasiswa/web/study.example.com/public_html/StudyPaw && /usr/bin/php artisan schedule:run >> storage/logs/scheduler.log 2>&1
```

Untuk demo langsung gunakan `php artisan schedule:list` lalu `php artisan studypaw:check`. Cari hasil aktual di `storage/logs/laravel.log`. Pengujian manual memeriksa perintahnya. Untuk membuktikan penjadwalan, periksa juga log pada waktu eksekusi terjadwal. Timer dan perhitungan tanggal kartu tetap berjalan tanpa cron.

## 5. Urutan demonstrasi dan bukti laporan

| Bagian yang diuji | Bukti yang bisa dikumpulkan |
| --- | --- |
| Subdomain dan HTTPS | Tampilan dari jaringan lain, domain dan sertifikat yang cocok, serta status tunnel bila digunakan. |
| Panel, VPN dan kontrol akses | Perbandingan akses administrasi yang diizinkan dan yang dibatasi, status layanan, serta log firewall atau Fail2ban yang relevan. |
| Web dan database | Buat tugas, buka kembali setelah logout dan login, lalu periksa isinya. |
| Penyimpanan privat | Unggah PDF contoh ke akun A. Verifikasi akun B tidak dapat mengunduh PDF tersebut. |
| Sesi belajar | Atur Pomodoro 1 menit, mulai timer, tunjukkan animasi Mochi dan kenaikan waktu di Statistik. |
| Teknik belajar | Selesaikan Feynman, simpan catatan, ubah menjadi kartu, lalu nilai di Spaced Repetition. Periksa tanggal ulasan berikutnya. |
| Penjadwalan | Tunjukkan konfigurasi cron dan hasil log pemeriksaan yang benar-benar terjadi. |
| Keberlanjutan layanan | Catat hasil pemeriksaan setelah restart terencana dan bukti pemulihan cadangan di lingkungan uji. |

Isi laporan dengan hasil yang benar-benar diamati kelompok. Samarkan token, cookie, kata sandi, dan data identitas. Konfigurasi jaringan dan hasil pengujian server belum termasuk dalam paket aplikasi.
