# CAPSGO — SDN 003 Samarinda

Website informasi sekolah dan portal internal untuk SDN 003 Samarinda.

Project ini menggunakan arsitektur terpisah:

- **Backend:** Express + TypeScript + Prisma + MySQL
- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **Autentikasi:** JWT
- **Database:** MySQL 8.4

Dokumen kebutuhan lengkap tersedia di [`PRD.md`](./PRD.md). Dokumen tersebut diambil dari PRD project awal (salinan sumber juga tersedia sebagai [`CAPSGO.md`](./CAPSGO.md)). Beberapa bagian PRD masih berupa rancangan dan belum seluruhnya diimplementasikan pada versi TypeScript ini.

## 1. Persyaratan

Pastikan perangkat sudah memiliki:

- Node.js 20 atau lebih baru
- npm
- MySQL 8.x
- Git (opsional)

Pada komputer pengembangan saat ini, MySQL portable berada di `D:\tools\mysql84` dan Node.js menggunakan versi 24.

## 2. Menyiapkan Database MySQL

Buat database `capsgo` terlebih dahulu. Jika MySQL portable digunakan, jalankan:

```powershell
D:\tools\mysql84\start-mysql.bat
```

Atau jalankan MySQL secara manual, lalu buat database:

```sql
CREATE DATABASE capsgo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Konfigurasi database backend berada di `backend/.env`:

```env
DATABASE_URL="mysql://root:@localhost:3306/capsgo"
JWT_SECRET="ganti-dengan-secret-yang-kuat"
PORT=3001
NODE_ENV=development

# Opsional: feed Instagram resmi
INSTAGRAM_ACCESS_TOKEN=""
INSTAGRAM_USER_ID=""
INSTAGRAM_API_VERSION="v27.0"
INSTAGRAM_POST_LIMIT=6
```

Jangan commit file `.env` ke repository.

Jika kedua variabel Instagram diisi, beranda akan mengambil posting terbaru dari akun Instagram Professional/Creator melalui endpoint backend `/api/public/instagram`. Access token tidak pernah dikirim ke frontend. Jika belum diisi, beranda memakai gambar fallback dan tetap menampilkan tautan ke profil Instagram sekolah.

### Koneksi melalui DBeaver

DBeaver hanya berfungsi sebagai client untuk mengakses MySQL; DBeaver bukan server MySQL. Jalankan server terlebih dahulu dengan:

```powershell
D:\tools\mysql84\start-mysql.bat
```

Buat koneksi baru di DBeaver dengan pengaturan berikut:

| Pengaturan | Nilai |
| --- | --- |
| Driver | MySQL |
| Host | `127.0.0.1` |
| Port | `3306` |
| Database | `capsgo` |
| Username | `root` |
| Password | kosong |

Gunakan `127.0.0.1`, bukan `localhost`, jika DBeaver gagal menemukan server. Klik **Test Connection**, lalu **Finish**.

## 3. Instalasi Backend

Buka PowerShell:

```powershell
cd "D:\KODINGAN WEB\capsgo-new\backend"
npm install
npm run db:push
npm run seed
```

`db:push` membuat atau memperbarui tabel berdasarkan `prisma/schema.prisma`. Seeder membuat akun demo dan data profil sekolah awal.

Jalankan backend:

```powershell
npm run dev
```

Backend tersedia di:

- API: <http://localhost:3001/api>
- Health check: <http://localhost:3001/api/health>

Untuk production build:

```powershell
npm run build
npm start
```

## 4. Instalasi Frontend

Buka terminal baru:

```powershell
cd "D:\KODINGAN WEB\capsgo-new\frontend"
npm install
npm run dev
```

Frontend tersedia di <http://localhost:5173>.

Frontend meneruskan request `/api` ke backend `http://localhost:3001` melalui konfigurasi Vite.

Untuk production build:

```powershell
npm run build
npm run preview
```

## 5. Menjalankan Semua Komponen Sekaligus

Cara termudah pada Windows adalah menjalankan file:

```text
Desktop\Jalankan CAPSGO.bat
```

Script tersebut menjalankan MySQL, backend, dan frontend. Setelah semua aktif, buka <http://localhost:5173>.

Jika port sudah digunakan, tutup proses lama terlebih dahulu atau hentikan proses berdasarkan port `3001` dan `5173`.

Jika Vite menampilkan pesan bahwa project sudah berjalan di port `5174`, berarti masih ada proses frontend lama. Tutup proses tersebut, kemudian jalankan kembali frontend. Launcher CAPSGO otomatis membersihkan proses pada port `5173` dan `5174`.

## 6. Akun Demo

| Role | Username | Password |
| --- | --- | --- |
| Operator | `operator` | `password123` |
| Guru | `guru_budi` | `password123` |

Akun tersebut hanya untuk development. Ganti password dan `JWT_SECRET` sebelum deployment.

## 7. Fitur yang Sudah Tersedia

### Website publik

- Beranda
- Profil sekolah
- Daftar guru
- Fasilitas
- Ekstrakurikuler
- Kegiatan sekolah
- Prestasi siswa
- Kontak sekolah

### Backend API

- Login dan validasi akun
- JWT authentication
- Pembatasan role Operator dan Guru
- Endpoint profil sekolah
- Endpoint data publik
- CRUD dasar konten Operator
- Pengelolaan akun Guru oleh Operator
- Endpoint dashboard dan profil Guru

### Antarmuka internal

- Login
- Dashboard Operator dasar
- Dashboard Guru dasar
- Layout/sidebar terpisah untuk Operator dan Guru

## 8. Pekerjaan yang Belum Selesai

Bagian berikut masih perlu dikembangkan sesuai PRD:

- Halaman CRUD lengkap pada frontend Operator
- Jadwal mengajar dan data kelas Guru
- Data siswa dan pembatasan berdasarkan penugasan
- Modul absensi
- Pengelolaan folder dan dokumen
- Upload foto dan file dengan penyimpanan aman
- Modul koperasi
- Pagination, pencarian, dan filter pada tabel
- Validasi form frontend yang lebih lengkap
- Pengujian otomatis backend dan frontend
- Audit log, backup, dan konfigurasi deployment produksi

Modul absensi dan koperasi sebaiknya tidak diselesaikan berdasarkan asumsi. Ikuti keputusan sekolah yang tercatat pada bagian keputusan terbuka di `PRD.md`.

## 9. Struktur Folder

```text
capsgo-new/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   └── src/
│       ├── index.ts
│       ├── seed.ts
│       ├── lib/
│       ├── middleware/
│       └── routes/
├── frontend/
│   ├── src/
│   │   ├── layouts/
│   │   ├── lib/
│   │   └── pages/
│   └── vite.config.ts
├── PRD.md
├── CAPSGO.md
└── README.md
```

## 10. Perintah Pemeriksaan

Backend:

```powershell
cd "D:\KODINGAN WEB\capsgo-new\backend"
npm run build
```

Frontend:

```powershell
cd "D:\KODINGAN WEB\capsgo-new\frontend"
npm run build
```

Tes manual health check:

```powershell
Invoke-WebRequest http://localhost:3001/api/health
```

Hasil yang diharapkan:

```json
{"status":"ok"}
```

## 11. Catatan Deployment

- Gunakan database MySQL production terpisah.
- Gunakan `JWT_SECRET` acak dan kuat.
- Jangan gunakan akun demo di production.
- Set `NODE_ENV=production`.
- Bangun frontend dengan `npm run build`.
- Jalankan backend hasil build dengan `npm start`.
- Gunakan reverse proxy seperti Nginx atau layanan hosting yang mendukung Node.js.
- Aktifkan HTTPS.
- Buat backup database dan file upload secara berkala.
- Jangan menampilkan data siswa, absensi, atau dokumen internal pada halaman publik tanpa izin.

## 12. Referensi Kebutuhan

PRD lengkap: [`PRD.md`](./PRD.md)

Catatan: PRD awal mendeskripsikan Laravel + Inertia, sedangkan implementasi aktif sekarang menggunakan Express API dan React Vite terpisah. Kebutuhan fitur dan aturan akses dari PRD tetap menjadi acuan, tetapi instruksi teknis pada README ini adalah acuan menjalankan project aktif.
