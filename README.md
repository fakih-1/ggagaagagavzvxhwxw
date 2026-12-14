# AbsensiKu — Dashboard Kehadiran

AbsensiKu adalah aplikasi web absensi sederhana untuk kelas, komunitas, dan tim kecil. Proyek ini sengaja menggunakan **HTML, CSS, JavaScript, Python Flask, dan SQLite** supaya alurnya mudah dipelajari dari frontend sampai database.

## Yang sudah tersedia

Dashboard menampilkan total anggota serta jumlah Hadir, Izin, Sakit, dan Alpa pada tanggal aktif. Kamu dapat menambah, mengubah, mencari, dan menghapus anggota; menambah dan menghapus tanggal; lalu mengubah status kehadiran langsung dari tabel. Nama dan tanggal tidak boleh kosong atau duplikat, dan perubahan disimpan otomatis melalui API Flask.

## Menjalankan di laptop

1. Pastikan Python 3.10 atau lebih baru dan Visual Studio Code sudah terpasang.
2. Buka folder proyek ini di VS Code.
3. Buat virtual environment: `python -m venv .venv`.
4. Aktifkan environment: Windows PowerShell memakai `.venv\\Scripts\\Activate.ps1`, macOS/Linux memakai `source .venv/bin/activate`.
5. Pasang Flask: `pip install -r requirements.txt`.
6. Jalankan aplikasi: `python app.py`.
7. Buka `http://localhost:3000` di browser.

Database lokal otomatis dibuat sebagai `absensiku.db`. Data contoh hanya dibuat ketika database masih kosong. Untuk mengulang dari awal saat belajar, hentikan server lalu hapus file `absensiku.db` dan jalankan kembali.

## Struktur folder

```text
absensiku/
├── app.py                 # Backend Flask dan endpoint JSON
├── requirements.txt       # Dependensi Python
├── absensiku.db           # Database lokal, dibuat otomatis saat dijalankan
├── templates/index.html   # Struktur halaman
├── static/style.css       # Desain responsif
├── static/app.js          # Interaksi dan komunikasi API
├── public/manus-routes.json
├── tests/test_app.py      # Pengujian API dengan database sementara
└── architecture.md        # Catatan arsitektur dan keputusan desain
```

## Hosting gratis yang mudah untuk mencoba

Untuk proyek Flask, **GitHub Pages bukan pilihan yang tepat** karena GitHub Pages hanya menyajikan file statis dan tidak menjalankan Python/Flask atau SQLite. GitHub tetap sangat berguna sebagai tempat menyimpan kode.

Pilihan paling mudah untuk belajar adalah **Render Web Service** atau layanan Python sejenis yang menyediakan start command. Alur umumnya: buat repository GitHub, upload folder proyek, buat Web Service dari repository tersebut, pilih runtime Python, gunakan build command `pip install -r requirements.txt`, gunakan start command `gunicorn app:app`, lalu deploy. Jika layanan meminta port, aplikasi ini sudah membaca environment variable `PORT`.

Catatan penting: SQLite menyimpan file di disk lokal server. Pada paket gratis, server dapat tidur atau dibuat ulang sehingga database dapat kembali ke kondisi awal. Untuk demo belajar itu masih cocok. Jika aplikasi sudah dipakai sungguhan, ganti SQLite dengan PostgreSQL managed dan simpan `DATABASE_URL` sebagai environment variable.

Alternatif untuk latihan singkat adalah PythonAnywhere jika akun gratis dan batasan paketnya sesuai kebutuhanmu. Baca batasan paket terbaru sebelum mempublikasikan aplikasi karena kebijakan layanan hosting dapat berubah.

## Alur upload ke GitHub

1. Buat repository baru, misalnya `absensiku`.
2. Di terminal folder proyek jalankan `git init`, `git add .`, `git commit -m "Buat dashboard absensi"`.
3. Hubungkan repository: `git remote add origin https://github.com/USERNAME/absensiku.git`.
4. Kirim kode dengan `git branch -M main` lalu `git push -u origin main`.
5. Sambungkan repository tersebut ke Render atau layanan Python pilihanmu.
6. Jangan upload `.venv`, file rahasia, atau database pribadi. Tambahkan file `.gitignore` jika diperlukan.

## Pengembangan berikutnya

Setelah versi dasar ini dipahami, langkah yang bagus adalah menambahkan login admin, ekspor CSV, laporan bulanan, dan PostgreSQL. Pelajari dulu hubungan antara form HTML, `fetch()` di JavaScript, route Flask, query SQL, dan hasil JSON; itu adalah pola penting yang dipakai aplikasi ini.
