# Backend API - Kasir & Inventaris Apotek (`backend-apotek`)

RESTful API terpusat untuk sistem e-commerce, kasir, inventaris, dan pengantaran Apotek PT Sistem Kode. API ini dibangun menggunakan **Express.js**, **Prisma ORM**, dan **PostgreSQL** (`apotek_db`), serta dilengkapi autentikasi **JWT** dengan *Role-Based Access Control* (`ADMIN`, `KASIR`, `DRIVER`, `USER`) untuk menghubungkan:

- **Frontend Web (`Next.js`)**: Katalog produk publik (melihat daftar obat, harga, stok, deskripsi, dan pencarian tanpa login) serta panel manajemen inventaris khusus Admin. Saat pengguna mengklik produk di Web, pengguna dapat diarahkan ke aplikasi Mobile menggunakan *deep link* (`mobileUrl`).
- **Frontend Mobile (`React Native`)**: Aplikasi transaksi (`PICKUP` & `DELIVERY`) untuk `USER`, operasional kasir untuk `KASIR`, serta pengantaran pesanan `DELIVERY` untuk `DRIVER` (mendukung pembayaran QRIS & COD).

---

## 🔐 Daftar Role & Hak Akses

Sistem mendukung 4 role pengguna:

| Role | Deskripsi | Hak Akses |
| :--- | :--- | :--- |
| `ADMIN` | Administrator apotek | Akses penuh: mengelola master produk (`POST`/`PUT`/`DELETE /api/products`), melihat & memperbarui status semua pesanan (`GET /api/orders`, `PATCH /api/orders/:id/status`), melihat detail pesanan, serta memantau daftar pesanan siap diantar (`GET /api/orders/driver/available`). |
| `KASIR` | Petugas kasir apotek | Membuat pesanan langsung (`POST /api/orders`), melihat semua pesanan dengan filter (`GET /api/orders`), melihat detail pesanan (`GET /api/orders/:id`), dan memperbarui status pesanan (`PATCH /api/orders/:id/status`). Tidak dapat mengubah/menghapus master produk (`ADMIN` only). |
| `DRIVER` | Kurir pengantaran apotek | Melihat pesanan `DELIVERY` berstatus `SIAP_DIANTAR` (`GET /api/orders/driver/available`), melihat daftar pengantaran sendiri (`GET /api/orders/driver/my-deliveries`), mengambil pesanan (`PATCH /api/orders/:id/take-delivery`), melihat detail pesanan yang ditugaskan (`GET /api/orders/:id`), dan menyelesaikan pengantaran (`PATCH /api/orders/:id/complete-delivery`). |
| `USER` | Pelanggan (default registrasi publik) | Role otomatis untuk setiap akun baru dari `POST /api/auth/register`. Dapat melihat katalog produk, membuat pesanan (`POST /api/orders`), melihat riwayat pesanan sendiri (`GET /api/orders/my-orders`), dan melihat detail pesanan miliknya (`GET /api/orders/:id`). |

> Endpoint `POST /api/auth/register` selalu memaksa `role` menjadi `USER` sehingga registrasi publik tidak dapat membuat akun `ADMIN`, `KASIR`, atau `DRIVER`.

---

## 🛠️ Tech Stack

- **Runtime & Framework**: Node.js, Express.js (`^5.3.0`)
- **Database & ORM**: PostgreSQL (`apotek_db`), Prisma ORM (`@prisma/client` & `prisma`)
- **Autentikasi & Keamanan**: JWT (`jsonwebtoken`), `bcryptjs`, `cors`
- **Payment Gateway**: Midtrans Core API (`midtrans-client`)
- **Konfigurasi Environment**: `dotenv`
- **Development Tool**: `nodemon`

---

## 📁 Struktur Folder

```text
backend-apotek/
├── prisma/
│   ├── schema.prisma          # Skema database (Role, DeliveryMethod, PaymentMethod, OrderStatus, User, Product, Order, OrderItem)
│   └── seed.js                # Seeder akun default (ADMIN, KASIR, DRIVER, USER) & 5 produk obat awal
├── src/
│   ├── config/
│   │   ├── midtrans.js        # Konfigurasi Midtrans Core API
│   │   └── prisma.js          # Instance PrismaClient
│   ├── controllers/
│   │   ├── authController.js  # Logika register & login (JWT)
│   │   ├── productController.js # Logika CRUD katalog produk & pencarian
│   │   └── orderController.js # Logika transaksi order (PICKUP & DELIVERY) & alur DRIVER
│   ├── middlewares/
│   │   └── authMiddleware.js  # Middleware verifyToken & authorizeRole
│   ├── routes/
│   │   ├── authRoutes.js      # Route /api/auth
│   │   ├── productRoutes.js   # Route /api/products
│   │   └── orderRoutes.js     # Route /api/orders
│   └── index.js               # Entry point Express server
├── .env                       # Konfigurasi environment lokal (tidak di-commit)
└── package.json
```

---

## 🚀 Panduan Instalasi & Menjalankan di Lokal

### 1. Install Dependencies
Pastikan Node.js dan PostgreSQL sudah terpasang serta berjalan di komputer lokal, lalu jalankan:
```bash
npm install
```

### 2. Buat Database PostgreSQL
Buat database baru bernama `apotek_db` di PostgreSQL lokal (melalui pgAdmin, DBeaver, atau `psql`):
```sql
CREATE DATABASE apotek_db;
```

### 3. Konfigurasi `.env`
Sesuaikan file `.env` di root proyek dengan kredensial PostgreSQL lokal kamu:
```env
PORT=5000
DATABASE_URL="postgresql://postgres:PASSWORD_KAMU@localhost:5432/apotek_db?schema=public"
JWT_SECRET="rahasia_jwt_apotek_2026"
MIDTRANS_SERVER_KEY="SB-Mid-server-xxxx"
MIDTRANS_CLIENT_KEY="SB-Mid-client-xxxx"
MIDTRANS_IS_PRODUCTION=false
```

> **Catatan Versi Prisma:** Pastikan versi `prisma` CLI dan `@prisma/client` di `package.json` selaras (misalnya sama-sama Prisma 6: `npm install prisma@6 @prisma/client@6`) agar perintah klasik `npx prisma migrate dev`, `npx prisma generate`, dan `npx prisma db seed` dengan `prisma/schema.prisma` berjalan tanpa konflik dengan Prisma 8 RC.

### 4. Migrasi Database
Jalankan migrasi Prisma untuk membuat seluruh tabel dan enum di `apotek_db`:
```bash
npx prisma migrate dev --name init
```

### 5. Seeding Data Awal
Jalankan seeder untuk mengisi 4 akun default (`ADMIN`, `KASIR`, `DRIVER`, `USER`) dan 5 contoh produk apotek:
```bash
npx prisma db seed
```

### 6. Jalankan Server
Untuk mode *development* (auto-reload dengan `nodemon`):
```bash
npm run dev
```
Untuk mode produksi:
```bash
npm start
```
Server akan berjalan di: `http://localhost:5000`

---

## 👤 Akun Default Hasil Seeder

| Role | Nama | Email | Password |
| :--- | :--- | :--- | :--- |
| `ADMIN` | Admin Apotek | `admin@apotek.com` | `admin123` |
| `KASIR` | Kasir Apotek | `kasir@apotek.com` | `kasir123` |
| `DRIVER` | Driver Apotek | `driver@apotek.com` | `driver123` |
| `USER` | User Apotek | `user@apotek.com` | `user123` |

> **Perhatian:** Seluruh password disimpan dalam bentuk hash (`bcryptjs`) di database. Segera ubah password default jika proyek digunakan di lingkungan *production*.

Seeder juga menambahkan 5 produk awal (idempoten, tidak akan duplikat jika dijalankan ulang):
1. **Paracetamol 500mg** — Rp5.000 (Stok: 100)
2. **Amoxicillin 500mg** — Rp12.000 (Stok: 50)
3. **Vitamin C 1000mg** — Rp25.000 (Stok: 80)
4. **OBH Combi** — Rp18.000 (Stok: 60)
5. **Antasida Doen** — Rp7.000 (Stok: 90)

---

## 🔄 Alur Status Pesanan (Order Status Flow)

Semua enum `OrderStatus` yang tersedia: `PENDING`, `DIBAYAR`, `DIPROSES`, `SIAP_DIAMBIL`, `SIAP_DIANTAR`, `DIANTAR`, `SELESAI`, `DIBATALKAN`.

1. **Pesanan `PICKUP` (Ambil di Apotek):**
   ```text
   PENDING → DIPROSES → SIAP_DIAMBIL → SELESAI
   ```
   - `ongkir` selalu dihitung server sebesar `0` dan `alamatPengiriman` bernilai `null`.
   - Aturan transisi status ketat (loncatan atau mundur ditolak dengan `400 Bad Request`):
     - `PENDING` / `DIBAYAR` → `DIPROSES` atau `DIBATALKAN`
     - `DIPROSES` → `SIAP_DIAMBIL` atau `DIBATALKAN`
     - `SIAP_DIAMBIL` → `SELESAI` atau `DIBATALKAN`
     - `SELESAI` & `DIBATALKAN` bersifat **terminal** (tidak dapat diubah lagi).
   - Status `SIAP_DIANTAR` dan `DIANTAR` tidak diizinkan untuk pesanan `PICKUP`.

2. **Pesanan `DELIVERY` (Antar ke Alamat):**
   ```text
   PENDING → DIPROSES → SIAP_DIANTAR → DIANTAR → SELESAI
   ```
   - `alamatPengiriman` wajib diisi.
   - `ongkir` dihitung **sepenuhnya oleh server** sebesar `10000` (`DEFAULT_DELIVERY_FEE`). Nilai `ongkir` yang dikirim client di `req.body` diabaikan.
   - Aturan transisi status ketat:
     - `PENDING` / `DIBAYAR` → `DIPROSES` atau `DIBATALKAN`
     - `DIPROSES` → `SIAP_DIANTAR` atau `DIBATALKAN`
     - `SIAP_DIANTAR` → `DIBATALKAN` (Admin/Kasir tidak dapat langsung mengubah ke `DIANTAR`)
     - `DIANTAR` → hanya driver yang ditugaskan yang dapat menyelesaikan ke `SELESAI` via `PATCH /api/orders/:id/complete-delivery`.
     - `SELESAI` & `DIBATALKAN` bersifat **terminal** (tidak dapat diubah lagi).
   - Status `SIAP_DIAMBIL` tidak diizinkan untuk pesanan `DELIVERY`.
   - Saat berstatus `SIAP_DIANTAR`, `DRIVER` mengambil pesanan melalui `PATCH /api/orders/:id/take-delivery` (`SIAP_DIANTAR` → `DIANTAR`), lalu menyelesaikannya melalui `PATCH /api/orders/:id/complete-delivery` (`DIANTAR` → `SELESAI`).

3. **Status Tambahan:**
   - `DIBAYAR`: Digunakan setelah pembayaran (mis. QRIS) dikonfirmasi.
   - `DIBATALKAN`: Bersifat terminal. Saat pesanan dibatalkan dari status aktif, stok produk dikembalikan ke inventaris **hanya satu kali** (dilindungi update bersyarat dalam transaksi DB).

---

## 📚 Dokumentasi Endpoint API

Base URL lokal: `http://localhost:5000`

### Ringkasan Seluruh Endpoint

| Kategori | Metode | Endpoint | Status Akses / Role | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| Health Check | `GET` | `/` | Publik | Cek status server API |
| Auth | `POST` | `/api/auth/register` | Publik | Registrasi akun baru (role dipaksa ke `USER`) |
| Auth | `POST` | `/api/auth/login` | Publik | Login dan mendapatkan JWT (masa berlaku `1d`) |
| Products | `GET` | `/api/products` | Publik | Ambil semua produk (mendukung query `?search=`) |
| Products | `GET` | `/api/products/:id` | Publik | Ambil detail 1 produk berdasarkan ID |
| Products | `POST` | `/api/products` | `ADMIN` | Tambah produk baru |
| Products | `PUT` | `/api/products/:id` | `ADMIN` | Perbarui data/harga/stok/keterangan produk |
| Products | `DELETE` | `/api/products/:id` | `ADMIN` | Hapus produk berdasarkan ID |
| Orders | `POST` | `/api/orders` | `USER`, `KASIR` | Buat pesanan baru (`PICKUP` / `DELIVERY`) dalam transaksi DB |
| Orders | `GET` | `/api/orders/my-orders` | `USER` | Riwayat pesanan milik user yang login |
| Orders | `GET` | `/api/orders` | `ADMIN`, `KASIR` | Semua pesanan (filter `?status=` & `?metodePengiriman=`) |
| Orders | `GET` | `/api/orders/:id` | Pemilik, `ADMIN`, `KASIR`, atau `DRIVER` yang ditugaskan | Detail 1 pesanan lengkap beserta item & produk |
| Orders | `PATCH` | `/api/orders/:id/status` | `ADMIN`, `KASIR` | Perbarui status pesanan |
| Orders (Driver) | `GET` | `/api/orders/driver/available` | `DRIVER`, `ADMIN` | Daftar pesanan `DELIVERY` berstatus `SIAP_DIANTAR` |
| Orders (Driver) | `GET` | `/api/orders/driver/my-deliveries` | `DRIVER` | Daftar pengantaran milik driver yang login |
| Orders (Driver) | `PATCH` | `/api/orders/:id/take-delivery` | `DRIVER` | Ambil pesanan (`SIAP_DIANTAR` → `DIANTAR`) |
| Orders (Driver) | `PATCH` | `/api/orders/:id/complete-delivery` | `DRIVER` | Selesaikan pengantaran (`DIANTAR` → `SELESAI`) |

> Untuk seluruh endpoint terproteksi, kirimkan header:
> ```http
> Authorization: Bearer <JWT_TOKEN>
> ```

---

### Detail Endpoint Auth & Products

#### 1. `POST /api/auth/register` (Publik)
**Request Body:**
```json
{
  "nama": "Budi Santoso",
  "email": "budi@example.com",
  "password": "password123"
}
```
**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Registrasi berhasil",
  "data": {
    "id": 5,
    "nama": "Budi Santoso",
    "email": "budi@example.com",
    "role": "USER"
  }
}
```

#### 2. `POST /api/auth/login` (Publik)
**Request Body:**
```json
{
  "email": "admin@apotek.com",
  "password": "admin123"
}
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Login berhasil",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "nama": "Admin Apotek",
      "email": "admin@apotek.com",
      "role": "ADMIN"
    }
  }
}
```

#### 3. `GET /api/products` (Publik)
Mendukung pencarian *case-insensitive* pada `namaProduk` menggunakan `?search=`.
- Contoh: `GET /api/products?search=para`

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Berhasil mengambil data produk",
  "data": [
    {
      "id": 1,
      "namaProduk": "Paracetamol 500mg",
      "harga": 5000,
      "stok": 100,
      "keterangan": "Obat penurun demam dan pereda nyeri ringan hingga sedang (strip 10 kaplet).",
      "createdAt": "2026-12-21T14:00:00.000Z",
      "updatedAt": "2026-12-21T14:00:00.000Z",
      "mobileUrl": "apotekapp://product/1"
    }
  ]
}
```

#### 4. `GET /api/products/:id` (Publik)
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Berhasil mengambil detail produk",
  "data": {
    "id": 1,
    "namaProduk": "Paracetamol 500mg",
    "harga": 5000,
    "stok": 100,
    "keterangan": "Obat penurun demam dan pereda nyeri ringan hingga sedang (strip 10 kaplet).",
    "createdAt": "2026-12-21T14:00:00.000Z",
    "updatedAt": "2026-12-21T14:00:00.000Z",
    "mobileUrl": "apotekapp://product/1"
  }
}
```

#### 5. `POST /api/products` (`ADMIN`)
**Request Body:**
```json
{
  "namaProduk": "Bodrex Flu & Batuk",
  "harga": 8000,
  "stok": 40,
  "keterangan": "Meredakan gejala flu dan batuk (strip 4 kaplet)."
}
```
**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Produk berhasil ditambahkan",
  "data": {
    "id": 6,
    "namaProduk": "Bodrex Flu & Batuk",
    "harga": 8000,
    "stok": 40,
    "keterangan": "Meredakan gejala flu dan batuk (strip 4 kaplet).",
    "createdAt": "2026-12-21T14:05:00.000Z",
    "updatedAt": "2026-12-21T14:05:00.000Z"
  }
}
```

#### 6. `PUT /api/products/:id` (`ADMIN`)
**Request Body (semua field opsional):**
```json
{
  "harga": 8500,
  "stok": 35
}
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Produk berhasil diperbarui",
  "data": {
    "id": 6,
    "namaProduk": "Bodrex Flu & Batuk",
    "harga": 8500,
    "stok": 35,
    "keterangan": "Meredakan gejala flu dan batuk (strip 4 kaplet).",
    "createdAt": "2026-12-21T14:05:00.000Z",
    "updatedAt": "2026-12-21T14:10:00.000Z"
  }
}
```

#### 7. `DELETE /api/products/:id` (`ADMIN`)
Menghapus produk berdasarkan `id`. Jika produk sudah pernah digunakan pada riwayat pesanan (`OrderItem`), API mengembalikan `409 Conflict` (`"Produk tidak dapat dihapus karena sudah memiliki riwayat pesanan."`).

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Produk berhasil dihapus"
}
```

---

### Detail Endpoint Orders (`/api/orders`)

#### 8. `POST /api/orders` (`USER`, `KASIR`)
Membuat pesanan baru di dalam `prisma.$transaction`: memvalidasi stok, menghitung `ongkir` secara otomatis di server (`0` untuk `PICKUP`, `10000` untuk `DELIVERY` — nilai `ongkir` dari client diabaikan), menghitung `totalHarga`, dan mengurangi `stok` produk secara otomatis.

**Contoh Request Body — `PICKUP`:**
```json
{
  "metodePengiriman": "PICKUP",
  "metodePembayaran": "QRIS",
  "catatan": "Diambil sore sekitar jam 17.00",
  "items": [
    { "productId": 1, "qty": 2 },
    { "productId": 3, "qty": 1 }
  ]
}
```

**Contoh Request Body — `DELIVERY`:**
```json
{
  "metodePengiriman": "DELIVERY",
  "metodePembayaran": "COD",
  "alamatPengiriman": "Jl. Merdeka No. 12, Jakarta Pusat",
  "catatan": "Titip di pos satpam jika tidak di tempat",
  "items": [
    { "productId": 1, "qty": 2 },
    { "productId": 4, "qty": 1 }
  ]
}
```

**Contoh Response (`201 Created` — `DELIVERY`):**
```json
{
  "success": true,
  "message": "Pesanan berhasil dibuat",
  "data": {
    "id": 1,
    "userId": 4,
    "driverId": null,
    "metodePengiriman": "DELIVERY",
    "metodePembayaran": "COD",
    "alamatPengiriman": "Jl. Merdeka No. 12, Jakarta Pusat",
    "catatan": "Titip di pos satpam jika tidak di tempat",
    "ongkir": 10000,
    "totalHarga": 38000,
    "status": "PENDING",
    "createdAt": "2026-12-21T14:30:00.000Z",
    "updatedAt": "2026-12-21T14:30:00.000Z",
    "user": {
      "id": 4,
      "nama": "User Apotek",
      "email": "user@apotek.com",
      "role": "USER"
    },
    "driver": null,
    "orderItems": [
      {
        "id": 1,
        "orderId": 1,
        "productId": 1,
        "qty": 2,
        "hargaSatuan": 5000,
        "product": {
          "id": 1,
          "namaProduk": "Paracetamol 500mg",
          "harga": 5000,
          "stok": 98,
          "keterangan": "Obat penurun demam dan pereda nyeri ringan hingga sedang (strip 10 kaplet)."
        }
      },
      {
        "id": 2,
        "orderId": 1,
        "productId": 4,
        "qty": 1,
        "hargaSatuan": 18000,
        "product": {
          "id": 4,
          "namaProduk": "OBH Combi",
          "harga": 18000,
          "stok": 59,
          "keterangan": "Sirup obat batuk hitam untuk meredakan batuk berdahak (botol 100ml)."
        }
      }
    ]
  }
}
```

#### 9. `GET /api/orders/my-orders` (`USER`)
Mengambil seluruh riwayat pesanan milik user yang sedang login lengkap dengan `orderItems` dan detail produk.

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Berhasil mengambil riwayat pesanan",
  "data": [ /* array objek Order seperti contoh di atas */ ]
}
```

#### 10. `GET /api/orders` (`ADMIN`, `KASIR`)
Mengambil seluruh pesanan. Mendukung query filter opsional:
- `?status=PENDING` (atau `DIBAYAR`, `DIPROSES`, `SIAP_DIAMBIL`, `SIAP_DIANTAR`, `DIANTAR`, `SELESAI`, `DIBATALKAN`)
- `?metodePengiriman=DELIVERY` (atau `PICKUP`)
- Contoh gabungan: `GET /api/orders?status=SIAP_DIANTAR&metodePengiriman=DELIVERY`

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Berhasil mengambil semua pesanan",
  "data": [ /* array objek Order */ ]
}
```

#### 11. `GET /api/orders/:id` (Pemilik, `ADMIN`, `KASIR`, atau `DRIVER` yang ditugaskan)
Mengambil detail satu pesanan berdasarkan ID. Mengembalikan `403 Forbidden` jika user lain mencoba mengakses.

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Berhasil mengambil detail pesanan",
  "data": { /* objek Order lengkap */ }
}
```

#### 12. `PATCH /api/orders/:id/status` (`ADMIN`, `KASIR`)
Memperbarui status pesanan.

**Request Body:**
```json
{
  "status": "SIAP_DIANTAR"
}
```
**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Status pesanan berhasil diperbarui menjadi SIAP_DIANTAR",
  "data": { /* objek Order terbaru */ }
}
```

#### 13. `GET /api/orders/driver/available` (`DRIVER`, `ADMIN`)
Menampilkan daftar pesanan `DELIVERY` yang berstatus `SIAP_DIANTAR` dan belum diambil driver mana pun.

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Berhasil mengambil daftar pesanan siap diantar",
  "data": [ /* array objek Order */ ]
}
```

#### 14. `GET /api/orders/driver/my-deliveries` (`DRIVER`)
Menampilkan daftar pesanan yang ditugaskan kepada driver yang sedang login.

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Berhasil mengambil daftar pengantaran saya",
  "data": [ /* array objek Order */ ]
}
```

#### 15. `PATCH /api/orders/:id/take-delivery` (`DRIVER`)
Menugaskan driver yang sedang login ke pesanan `DELIVERY` berstatus `SIAP_DIANTAR` dan mengubah statusnya menjadi `DIANTAR`. (Tidak memerlukan request body.)

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Pesanan berhasil diambil untuk diantar",
  "data": { /* objek Order dengan driverId terisi dan status "DIANTAR" */ }
}
```

#### 16. `PATCH /api/orders/:id/complete-delivery` (`DRIVER`)
Menandai pesanan yang sedang diantar oleh driver login menjadi `SELESAI`. (Tidak memerlukan request body.)

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Pengantaran selesai. Status pesanan diperbarui menjadi SELESAI.",
  "data": { /* objek Order dengan status "SELESAI" */ }
}
```

---

### Contoh Response Error Umum

- **401 Unauthorized** (token tidak dikirim / tidak valid / kedaluwarsa):
  ```json
  {
    "success": false,
    "message": "Token tidak ditemukan. Silakan login terlebih dahulu."
  }
  ```
- **403 Forbidden** (role tidak memiliki akses):
  ```json
  {
    "success": false,
    "message": "Akses ditolak. Anda tidak memiliki izin untuk mengakses resource ini."
  }
  ```
- **404 Not Found**:
  ```json
  {
    "success": false,
    "message": "Pesanan tidak ditemukan"
  }
  ```

---

## 🔗 Catatan Penggunaan `mobileUrl` (Deep Link Web → Mobile)

Setiap respons pada `GET /api/products` dan `GET /api/products/:id` menyertakan properti dinamis `mobileUrl` dengan format:

```text
apotekapp://product/{id}
```

Contoh penggunaan pada integrasi tim Frontend:
- **Tim Web (`Next.js`)**: Saat pengguna mengklik kartu produk atau tombol *"Beli di Aplikasi"*, arahkan browser ke nilai `product.mobileUrl` (misalnya `<a href={product.mobileUrl}>Beli di Aplikasi</a>`) agar sistem operasi perangkat membuka aplikasi Mobile langsung ke halaman detail produk tersebut.
- **Tim Mobile (`React Native`)**: Daftarkan URL scheme `apotekapp://` pada konfigurasi linking (React Navigation / Expo Linking) dengan mapping rute `product/:id` menuju layar detail produk sehingga pengguna langsung melihat produk yang dipilih dari Web.
