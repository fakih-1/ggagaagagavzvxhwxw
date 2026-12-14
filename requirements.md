# Requirements AbsensiKu

## Fitur inti
- Pengguna dapat menambah, mencari, mengubah, dan menghapus nama anggota.
- Pengguna dapat menambah tanggal absensi, memilih tanggal aktif, dan menghapus tanggal.
- Pengguna dapat mengatur status tiap anggota: Hadir, Izin, Sakit, atau Alpa.
- Dashboard menampilkan total anggota dan ringkasan status pada tanggal aktif.
- Data tersimpan persisten di database melalui backend Python/Flask.
- Input nama dan tanggal divalidasi agar tidak kosong atau duplikat.
- Antarmuka nyaman digunakan di laptop, tablet, dan ponsel.
- Pengguna menerima umpan balik sukses atau error.

## Non-functional
- Struktur kode ramah pemula: HTML, CSS, JavaScript, Python, dan SQLite mudah ditemukan.
- Tabel absensi dapat digulir secara horizontal di layar sempit tanpa merusak layout.
- Aplikasi harus dapat dijalankan lokal dengan `python app.py` setelah dependensi dipasang.
- Proyek menyertakan panduan hosting gratis dan catatan bahwa GitHub Pages hanya untuk frontend statis, bukan Flask + SQLite.
