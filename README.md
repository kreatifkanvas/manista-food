# Manista Food Bali — Aplikasi Web Pemesanan & Owner Dashboard

Platform pemesanan makanan **mobile-first** untuk **Manista Food Bali**, dilengkapi integrasi pembayaran **API Mayar** (QRIS, Virtual Account, E-Wallet), notifikasi otomatis **WhatsApp** ke Customer & Owner (`+62 858-0113-2410`), serta **Owner Dashboard** untuk mengelola menu, data customer, dan invoice pengiriman H-1.

## Fitur Utama

### Alur Customer (Mobile-First & Responsive Desktop)
- **Halaman Menu (`/`)**: Katalog menu langsung tampil dengan foto makanan, pencarian cepat, kategori scrollable pills, banner pengingat H-1, catatan per item, dan floating checkout bar.
- **Data Pemesanan (`/checkout`)**: Ringkasan pesanan editable, input Nama, No. HP / WhatsApp (validasi format Indonesia), Email (opsional), Date Picker Tanggal Pengiriman (default H+1 dengan peringatan H-1), serta Alamat Pengiriman area Bali.
- **Pembayaran Mayar (`/payment/[invoiceNumber]`)**: Badge *Secured by Mayar*, countdown timer, pilihan QRIS (dengan tombol Unduh QRIS), Virtual Account, E-Wallet, auto-polling status, serta mode **Sandbox Lokal** untuk pengujian end-to-end.
- **Pembayaran Berhasil (`/payment/[invoiceNumber]/success`)**: Ringkasan transaksi lunas, konfirmasi pengiriman bukti ke WhatsApp, tombol Hubungi via WA, dan Cetak Struk.

### Alur Owner Dashboard (`/admin`)
- **Login Aman (`/admin/login`)**: Autentikasi JWT via HTTP-only cookie.
  - Email default: `jastipmoccabali@gmail.com`
  - Password default: `manista2026`
- **Kelola Menu (`/admin/menu`)**: Tambah/edit/hapus menu, upload foto menu, tambah kategori, dan toggle cepat status stok (*Tersedia / Habis*).
- **Data Customer (`/admin/customers`)**: KPI Total Customer, Customer Baru Bulan Ini, Repeat Order, pencarian nama/WA, dan tombol cepat **Chat WA**.
- **Data Invoice & Pengiriman (`/admin/invoices`)**: Filter Status Mayar & Tanggal Pengiriman (termasuk filter cepat **Prioritas H-1 Besok**), modal detail invoice, status operasional dapur, log & kirim ulang notifikasi WA, serta halaman cetak invoice/PDF.

## Menjalankan Secara Lokal

```bash
npm install
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) untuk halaman Customer, dan [http://localhost:3000/admin/login](http://localhost:3000/admin/login) untuk Owner Dashboard.

## Konfigurasi Production & Deploy cPanel (Node.js 24 + MySQL)

Proyek ini sudah dilengkapi `server.js` (Phusion Passenger), skema Prisma **MySQL** (`prisma/schema.prisma`), serta file SQL siap impor phpMyAdmin (`prisma/mysql-init.sql`).

Ikuti panduan lengkap step-by-step di **[DEPLOY_CPANEL.md](./DEPLOY_CPANEL.md)**.

Ringkasan konfigurasi `.env` berdasarkan `.env.example`:
- **Database MySQL cPanel**: Isi `DATABASE_URL="mysql://USER:PASS@127.0.0.1:3306/DB_NAME"`.
- **Mayar Live/Sandbox**: Isi `MAYAR_API_KEY`, `MAYAR_BASE_URL` (`https://api.mayar.id` untuk production), dan daftarkan URL webhook `https://manistafoodbali.com/api/webhooks/mayar` di dashboard Mayar.
- **WhatsApp Gateway**: Ubah `WA_PROVIDER` ke `fonnte`, `wablas`, atau `meta` lalu isi token kredensial yang sesuai.

