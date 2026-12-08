# GateLand — Dashboard Web Admin

Dashboard Web Admin adalah portal pengelolaan perumahan **Klaster GateLand** yang ditujukan untuk pengurus/admin RT/RW. Aplikasi ini dibangun dengan **Next.js (App Router)** dan terhubung langsung ke **GateLand Backend REST API & MySQL** yang sama dengan Aplikasi Mobile Warga (Flutter).

---

## Anggota Kelompok (Joker Team)

| Nama Lengkap | NIM |
| :--- | :--- |
| **Sabila Rahma Aulia** | 253140707111120 |
| **Bunga Fienya Rochma** | 253140707111091 |
| **Clara Tri Dianingsih** | 253140707111112 |

---

## Deskripsi & Fitur Utama

1. **Login Khusus Admin:** Autentikasi aman khusus akun admin terhubung ke endpoint `/api/auth/admin/login` dengan proteksi middleware sesi.
2. **Dashboard Ringkasan & Visualisasi:** Menampilkan statistik jumlah penghuni, total iuran terkumpul, tunggakan, status gerbang perumahan, dan aktivitas terbaru secara real-time.
3. **Manajemen Penghuni:** Melihat daftar seluruh warga terdaftar, memeriksa kelengkapan data hunian, serta melakukan verifikasi akun warga baru.
4. **Manajemen Iuran & Verifikasi Pembayaran:** Membuat tagihan iuran (massal seluruh warga atau per blok tertentu), memantau transaksi QRIS otomatis, serta menyetujui/menolak konfirmasi transfer bank manual.
5. **Manajemen Pengumuman:** Menerbitkan, mengedit, dan menghapus pengumuman klaster yang langsung masuk ke halaman beranda dan notifikasi aplikasi mobile warga.
6. **Laporan & Pengaturan:** Rekapitulasi data keuangan perumahan dan ekspor laporan.

---

## Arsitektur & Teknologi

* **Framework:** Next.js 16 (App Router) & React 19
* **Bahasa:** TypeScript
* **Styling & Ikon:** Tailwind CSS 4 & `lucide-react`
* **Validasi:** Zod
* **Integrasi Backend:** REST API (`gateland-backend`) di `http://localhost:3000` dengan database MySQL 8.0 + Prisma ORM.

### Ekosistem Repository GateLand
* **Backend API:** `https://github.com/sabilrra/gateland-backend`
* **Aplikasi Mobile (Flutter):** `https://github.com/sabilrra/gatelandproject`

---

## Panduan Menjalankan Website Admin

1. Pastikan server backend `gateland-backend` dan Docker MySQL sudah menyala di port `3000`.
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Buat file `.env.local`** di root `gateland-admin`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3000
   ```
4. **Jalankan server development (berjalan di port `3001`):**
   ```bash
   npm run dev
   ```
5. Buka browser dan akses **`http://localhost:3001`**.

---

## Hasil Pengujian

* Pengujian sinkronisasi data Web Admin -> MySQL -> Aplikasi Mobile Flutter (pembuatan tagihan, penerbitan pengumuman, dan verifikasi pembayaran) berjalan sesuai alur.
* Pengujian beban dengan **500+ data dummy** dari `npm run seed500` pada tabel penghuni, tagihan, dan transaksi berhasil dirender dengan lancar.

---

## Pembagian Tugas Anggota Kelompok

* **Sabila Rahma Aulia:** Backend REST API (Express.js, Prisma, MySQL, Docker), sistem OTP WhatsApp & Email, QRIS & pembayaran, AI Chatbot Gita & keamanan AI, arsitektur MVVM Flutter, dan integrasi API ke Website Admin.
* **Clara Tri Dianingsih:** Pengembangan antarmuka dan struktur halaman Dashboard Web Admin (Next.js), komponen fitur, autentikasi admin, dan pengelolaan data pada dashboard.
* **Bunga Fienya Rochma:** Desain UI/UX, pengembangan komponen interaktif & state conditional di Web Admin, pengujian sistem, serta penyusunan materi presentasi.
