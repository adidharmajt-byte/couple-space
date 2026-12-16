# Our Little Space — starter prototype

Ini adalah prototipe frontend untuk konsep Couple Space:
- PAP dengan catatan, coretan bebas, stiker, dan undo
- Status Mood
- Galeri PAP
- Kapsul kenangan pilihan + tanggal anniversary
- Alur buat kode pasangan / gabung dengan kode

## Penting: status prototipe
Versi ini berjalan sebagai demo lokal di satu browser menggunakan `localStorage`.
Kode ruang yang dibuat di satu HP **belum bisa dipakai di HP pasangan**. Untuk sinkronisasi dua perangkat, foto online, login/otorisasi, dan kode pasangan sungguhan, hubungkan ke backend seperti Supabase (paket gratis tersedia dengan batas pemakaian).

Jangan unggah foto pribadi ke versi demo ini di perangkat bersama.

## Menjalankan
Buka `index.html` di browser, atau unggah folder ini ke hosting statis. Untuk versi produksi, jangan gunakan demo lokal sebagai penyimpanan foto pribadi.

## Langkah berikutnya untuk versi online
1. Buat proyek Supabase.
2. Jalankan `supabase.sql` di SQL Editor.
3. Buat bucket Storage privat bernama `couple-photos`.
4. Hubungkan autentikasi dan database dari frontend.
5. Terapkan kebijakan RLS agar hanya dua anggota ruang yang dapat membaca/menulis data.
6. Hosting frontend melalui Cloudflare Pages atau GitHub Pages.

File SQL di paket ini adalah rancangan tabel awal, bukan konfigurasi keamanan lengkap. Aktifkan RLS dan uji kebijakan akses sebelum memasukkan foto pribadi.


## Tema visual
Versi ini memakai palet ceria terinspirasi nuansa komedi anime Crayon Shin-chan: merah, kuning, biru langit, dan krem. Ini adalah interpretasi warna/orisinal, bukan aset karakter resmi.
