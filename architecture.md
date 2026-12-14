# Arsitektur & Desain AbsensiKu

## Arsitektur
AbsensiKu adalah aplikasi Flask monolitik yang menyajikan HTML/CSS/JavaScript dari folder `templates/` dan `static/`, dengan SQLite sebagai penyimpanan persisten lokal. API JSON digunakan oleh JavaScript untuk anggota, tanggal, dan status absensi. Struktur dibuat sederhana agar mudah dipahami pemula dan mudah dipindahkan ke hosting Python.

## Design direction
Tiga arah gaya yang dipertimbangkan:
- **Editorial campus dashboard** — 0.06: panel informatif dengan aksen hijau segar dan tipografi editorial.
- **Neon productivity cockpit** — 0.03: gelap, kontras tinggi, dan sangat teknikal.
- **Soft pastel planner** — 0.08: warna lembut seperti aplikasi jurnal.

**Pilihan:** Editorial campus dashboard.

### Design Movement
Modern editorial productivity UI dengan pengaruh Swiss grid, dashboard SaaS, dan kartu data yang terasa seperti halaman planner akademik.

### Core Principles
1. Prioritaskan data yang sedang dikerjakan: tanggal aktif, anggota, dan status.
2. Gunakan hierarki tipografi yang kuat agar pengguna pemula langsung tahu langkah berikutnya.
3. Gabungkan permukaan putih hangat dengan aksen hijau zamrud agar terasa profesional tetapi ramah.
4. Semua aksi penting harus terlihat, dapat dibatalkan secara mental, dan memberi umpan balik.

### Color Philosophy
Latar `#F5F7F2` memberi rasa tenang seperti kertas kerja; hijau zamrud `#147D64` menjadi signature brand color untuk menandai aksi dan kehadiran; navy tinta `#14231F` memberi kontras editorial; kuning madu dan coral dipakai khusus untuk status agar informasi cepat terbaca.

### Layout Paradigm
Sidebar navigasi tetap di desktop, berubah menjadi header kompak di mobile. Area utama memakai satu kolom alur kerja dengan ringkasan di atas dan tabel absensi di bawah; bukan dashboard penuh widget yang memecah perhatian.

### Signature Elements
- Wordmark dengan simbol titik kehadiran dan garis cek.
- Kartu ringkasan dengan angka besar dan label singkat.
- Status badge berbentuk pil dengan warna semantik konsisten.

### Interaction Philosophy
Aksi primer selalu dekat dengan konteksnya: tambah anggota di panel anggota, tambah tanggal di panel tanggal, dan ubah status langsung di tabel. Modal dipakai hanya untuk data baru; penghapusan meminta konfirmasi.

### Animation
Gunakan transisi 160–220ms untuk hover, toast, dan pembukaan modal. Hindari animasi dekoratif yang mengganggu input. Baris baru mendapat highlight singkat, dan loading memakai skeleton/teks kecil yang tenang.

### Typography System
Gunakan `Plus Jakarta Sans` untuk antarmuka dan `DM Mono` untuk angka/tanggal kecil. H1 tebal dan rapat, judul panel 18px, body 14–15px, label 11px uppercase dengan letter spacing.

### Brand Essence
Pendamping absensi harian untuk kelas, komunitas, dan tim kecil yang membuat pencatatan kehadiran terasa rapi dan mudah dipelajari. **Ramah, teratur, sigap.**

### Brand Voice
Judul dan CTA singkat, jelas, dan suportif.
- “Atur kehadiran tanpa ribet.”
- “Pilih tanggal, lalu tandai status setiap anggota.”

### Wordmark & Logo
Logo berupa lingkaran kecil seperti titik hadir yang disambungkan ke garis cek pendek, ditempatkan di samping wordmark “AbsensiKu”.

### Signature Brand Color
Emerald attendance `#147D64`.
