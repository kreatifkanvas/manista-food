# Panduan Deploy Manista Food Bali ke cPanel (Node.js 24 + MySQL)

Proyek ini sudah dikonfigurasi agar siap langsung dipasang pada hosting **cPanel** yang mendukung **Setup Node.js App (Node.js 24.22.1 / Phusion Passenger)** dan **MySQL**.

---

## Langkah 1 — Buat Database MySQL di cPanel

1. Masuk ke **cPanel** → buka **MySQL® Database Wizard** (atau **Manage My Databases**).
2. Buat Database baru, misalnya: `cpaneluser_manista`.
3. Buat User MySQL baru, misalnya: `cpaneluser_manistauser` dan buat password yang kuat.
   - **Tips:** Hindari karakter spesial seperti `@`, `#`, `?`, `%` pada password agar tidak perlu URL-encoding di `DATABASE_URL` (atau jika memakai karakter tersebut, encode `@` menjadi `%40`, `#` menjadi `%23`).
4. Berikan hak akses **ALL PRIVILEGES** ke user tersebut pada database yang baru dibuat, lalu klik **Make Changes**.
5. Catat:
   - Host: `127.0.0.1` (atau `localhost`)
   - Port: `3306`
   - Database Name: `cpaneluser_manista`
   - Username: `cpaneluser_manistauser`
   - Password: `PasswordAnda`

---

## Langkah 2 — Upload / Clone Source Code ke cPanel

Anda dapat memilih salah satu dari dua cara:

### Cara A (Direkomendasikan): Git™ Version Control di cPanel
1. Buka menu **Git™ Version Control** di cPanel → klik **Create**.
2. Aktifkan **Clone a Repository**:
   - **Clone URL:** `https://github.com/kreatifkanvas/manista-food.git`
   - **Repository Path:** `/home/cpaneluser/manista-food` (letakkan di luar `public_html` agar file `.env` aman).
   - **Repository Name:** `manista-food`
3. Klik **Create**.

### Cara B: Upload ZIP via File Manager
1. Zip seluruh folder proyek **kecuali** folder `node_modules/`, `.next/`, dan file `.env` lokal.
2. Buat folder `/home/cpaneluser/manista-food` di **File Manager**, upload ZIP-nya, lalu klik **Extract**.

---

## Langkah 3 — Buat File `.env` di Folder Aplikasi

1. Di **File Manager**, buka folder `/home/cpaneluser/manista-food`.
2. Salin `.env.example` menjadi `.env`, lalu klik **Edit** dan sesuaikan nilainya:

```env
NODE_ENV="production"
DATABASE_URL="mysql://cpaneluser_manistauser:PasswordAnda@127.0.0.1:3306/cpaneluser_manista"
NEXT_PUBLIC_APP_URL="https://manistafoodbali.com"
JWT_SECRET="buat-string-acak-panjang-minimal-32-karakter-disini"
OWNER_WHATSAPP_NUMBER="6285801132410"

# Mayar API (Kosongkan MAYAR_API_KEY dulu jika ingin tes mode simulasi)
MAYAR_API_KEY=""
MAYAR_BASE_URL="https://api.mayar.id"
MAYAR_WEBHOOK_SECRET="token-rahasia-webhook-anda"

# WhatsApp Gateway (simulation | fonnte | wablas | meta)
WA_PROVIDER="simulation"
FONNTE_TOKEN=""
```

3. Pastikan folder `public/uploads` ada dengan permission `755` agar Owner bisa upload foto menu baru.

---

## Langkah 4 — Setup Node.js App di cPanel

1. Buka menu **Setup Node.js App** di cPanel → klik **Create Application**.
2. Isi konfigurasi berikut:
   - **Node.js version:** `24.22.1` (atau versi 20/22/24 yang tersedia)
   - **Application mode:** `Production`
   - **Application root:** `manista-food` (sesuai folder di Langkah 2)
   - **Application URL:** pilih domain atau subdomain Anda (misal `manistafoodbali.com`)
   - **Application startup file:** `server.js`
3. Klik **Create**.
4. Setelah dibuat, **salin perintah virtual environment** yang ditampilkan di bagian atas halaman Setup Node.js App (bentuknya mirip `source /home/cpaneluser/nodevenv/manista-food/24/bin/activate && cd /home/cpaneluser/manista-food`).

---

## Langkah 5 — Install Dependency, Migrasi MySQL & Build

Buka menu **Terminal** di cPanel (atau login via SSH), lalu jalankan perintah berikut satu per satu:

```bash
# 1. Masuk ke virtual environment Node.js cPanel (tempel perintah yang disalin dari Langkah 4)
source /home/cpaneluser/nodevenv/manista-food/24/bin/activate && cd /home/cpaneluser/manista-food

# 2. Install dependency
npm install

# 3. Generate Prisma Client, buat tabel MySQL, & isi data awal (Owner + 6 menu contoh)
npm run cpanel:setup

# 4. Build Next.js untuk production
NODE_OPTIONS="--max-old-space-size=1536" npm run build
```

> **Catatan jika cPanel Anda tidak memiliki akses Terminal/SSH:**
> - Klik tombol **Run NPM Install** pada halaman *Setup Node.js App*.
> - Untuk membuat tabel MySQL tanpa Terminal, buka **phpMyAdmin** → pilih database Anda → tab **Import** → upload file `prisma/mysql-init.sql`.
> - Untuk build Next.js jika RAM shared hosting terbatas (terkena error *Out of Memory*), Anda bisa menjalankan `npm run build` di komputer lokal (dengan `DATABASE_URL` diarahkan sementara atau cukup `prisma generate && next build`), lalu upload folder `.next` yang sudah jadi ke cPanel.

---

## Langkah 6 — Jalankan Aplikasi & Verifikasi

1. Kembali ke **Setup Node.js App** → klik tombol **Restart**.
2. Buka browser dan uji:
   - **Halaman Customer:** `https://manistafoodbali.com`
   - **Owner Dashboard:** `https://manistafoodbali.com/admin/login`
     - Email default: `jastipmoccabali@gmail.com`
     - Password default: `manista2026` *(segera ganti di database atau tambahkan akun baru untuk keamanan production)*

---

## Langkah 7 — Aktivasi Mayar Live & WhatsApp Otomatis

1. **Mayar Dashboard (`mayar.id`):**
   - Ambil API Key (Read & Write) di **Settings → API Keys**, lalu masukkan ke `MAYAR_API_KEY` pada `.env`.
   - Daftarkan URL Webhook di **Integration → Webhook**:
     `https://manistafoodbali.com/api/webhooks/mayar`
2. **WhatsApp Gateway (Fonnte / Wablas / Meta Cloud API):**
   - Ubah `WA_PROVIDER` di `.env` (misal `"fonnte"`) dan isi token Anda (`FONNTE_TOKEN="..."`).
3. Setelah mengubah `.env`, selalu klik **Restart** di menu **Setup Node.js App** cPanel (atau buat/ubah timestamp file `tmp/restart.txt`).

---

## Troubleshooting Umum cPanel

| Masalah | Penyebab & Solusi |
| :--- | :--- |
| **503 / Error saat start** | Cek file `stderr.log` di folder `manista-food`. Pastikan **Application startup file** diisi `server.js` dan folder `.next` sudah ada hasil `npm run build`. |
| **Prisma Engine Error (OpenSSL)** | Jalankan ulang `npx prisma generate` dari dalam virtual environment Node.js cPanel, lalu Restart app. |
| **Access denied for MySQL** | Periksa ulang `DATABASE_URL` di `.env`, pastikan host `127.0.0.1`, user sudah diberi **ALL PRIVILEGES**, dan karakter khusus password sudah di-URL-encode. |
| **Out of Memory saat `npm run build`** | Gunakan `NODE_OPTIONS="--max-old-space-size=1024" npm run build` atau build lokal lalu upload folder `.next`. |
| **Foto menu yang diupload hilang setelah redeploy** | Jangan menimpa folder `public/uploads/` saat update kode via File Manager (jika pakai `git pull`, folder ini sudah aman karena ada di `.gitignore`). |

