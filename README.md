# Temu Teduh: website konseling psikolog

Next.js 16 (App Router), TypeScript, dan PostgreSQL.

## Menjalankan di komputer

Butuh Node.js 20.9 atau lebih baru.

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Database lokal dibuat otomatis di folder `.data`. Hapus folder itu untuk mengulang dari awal.

`npm run dev` berjalan dalam mode demo. Kata sandi akun demo dibuat acak di komputer Anda, disimpan di `.env.local`, dan ditampilkan di terminal.

| Peran | Email |
| --- | --- |
| Klien | klien@demo.test |
| Psikolog | ratna@demo.test, bagas@demo.test, maria@demo.test, yusuf@demo.test, ni@demo.test |
| Admin | admin@demo.test |

Untuk mencoba video call, buka sesi yang sama sebagai klien dan sebagai psikolog di dua browser berbeda.

## Mengubah isi

- Nama website, email, dan daftar layanan: `lib/config.ts`
- Warna dan tampilan: `app/globals.css`
- Kebijakan privasi: `app/privasi/page.tsx`
- Ilustrasi layanan: `components/service-art.tsx` (digambar sendiri, tanpa gambar dari situs lain)
- Psikolog: masuk sebagai admin, buka halaman Admin, lalu tekan Ubah profil. Foto, deskripsi singkat, keahlian, layanan, alamat, dan tarif diubah di sana.

## Foto dan penilaian psikolog

- Foto disimpan di database (tabel `psychologist_photos`), bukan di folder website, karena file di server Netlify hilang setiap kali deploy.
- Admin memilih JPG, PNG, atau WebP sampai 8 MB. Browser memperkecilnya dan membuang data lokasi, lalu server memeriksa lagi isi dan ukurannya. Nama file asli tidak dipakai. Batasnya ada di `lib/config.ts`.
- Bintang dan jumlah ulasan dihitung dari tabel `evaluations`, yang hanya terisi setelah klien menilai sesi yang selesai. Komentar klien tidak ditampilkan di profil.
- Database lama mendapat tabel dan kolom baru otomatis saat server mulai. Data yang sudah ada tidak berubah.

## Keamanan kode publik

- Tidak ada kata sandi, API key, atau data orang sungguhan di kode. Semua psikolog dan akun demo fiktif.
- Rahasia hanya dibaca dari environment variables. Daftarnya ada di `.env.example`, tanpa isi.
- `.env.local` dan `.data` diabaikan oleh Git. Mengunggah lewat situs GitHub (seret file) tidak memeriksa aturan itu, jadi jangan pernah menyeret `.env.local`, `.data`, atau `node_modules`.
- Kata sandi pengguna disimpan sebagai hash scrypt, dan token login disimpan sebagai hash.

## Privasi klien

- Psikolog melihat klien sebagai kode acak yang tetap, misalnya `Klien 7F3A92B1` (kolom `users.client_code`). Database lama mendapat kolom ini otomatis saat server mulai.
- Klien dan psikolog memakai query terpisah di `lib/data.ts`. Query psikolog tidak mengambil nama, email, telepon, ID akun, atau nomor referensi pembayaran. Pertahankan aturan ini saat menambah fitur, termasuk notifikasi.
- Nama lengkap akun, email, dan nomor HP di keluhan, chat, dan komentar disamarkan di server (`lib/mask.ts`). Teks aslinya tetap tersimpan di database. Nama panggilan, akun media sosial, dan petunjuk lain tidak tertangkap.
- Klien mengubah atau membatalkan jadwal sendiri sampai `CHANGE_HOURS` jam sebelum sesi (`lib/config.ts`). Pembatalan masuk daftar pengembalian dana.
- Ini pseudonim, bukan anonim. Pengelola database, admin yang memproses pengembalian dana, dan penyedia pembayaran masih bisa mengenali klien.
- Belum ada halaman untuk mencocokkan kode dengan akun saat keadaan darurat. Pengelola harus mencarinya di database, jadi siapkan prosedurnya sebelum layanan dibuka.

## Memasang di Netlify

Website ini punya server dan database, jadi harus dipasang lewat GitHub. Netlify Drop (seret folder) hanya untuk website statis.

1. **Database.** Buat proyek PostgreSQL, misalnya paket gratis di neon.com. Salin connection string yang diawali `postgresql://`.
2. **GitHub.** Buat repository, lalu unggah isi folder ini dari zip yang baru diekstrak dan belum pernah dijalankan.
3. **Netlify.** Pilih Add new project, lalu Import an existing project, dan pilih repository tadi. Pengaturan build sudah ada di `netlify.toml`.
4. **Environment variables.** Isi sebelum menekan Deploy:

| Nama | Isi |
| --- | --- |
| `DATABASE_URL` | connection string dari langkah 1 |
| `DEMO_MODE` | `true` untuk tugas atau presentasi |
| `DEMO_PASSWORD` | kata sandi akun demo buatan Anda, minimal 12 karakter |

5. Tekan Deploy. Tabel dan akun demo dibuat saat website pertama kali dibuka.

Setelah mengubah environment variables, jalankan deploy ulang. `DEMO_PASSWORD` hanya dipakai saat akun demo pertama kali dibuat, jadi mengubahnya nanti butuh database yang baru.

Dalam mode demo siapa pun bisa mendaftar, jadi jangan pakai untuk data sungguhan. Chat dan video call memeriksa pembaruan setiap beberapa detik, dan itu memakai kuota Netlify selama halaman sesi terbuka.

## Sebelum dibuka untuk klien sungguhan

1. Siapkan PostgreSQL dan isi `DATABASE_URL`. Tabel dibuat otomatis.
2. Isi `ADMIN_EMAIL` dan `ADMIN_PASSWORD`. Jangan aktifkan `DEMO_MODE`.
3. Hubungkan payment gateway di fungsi `pay` (`lib/actions.ts`). Tanpa itu, hanya sesi bertarif Rp0 yang bisa dipesan sampai selesai. Tandai lunas hanya dari notifikasi server gateway yang sudah diverifikasi.
4. Siapkan server TURN (`TURN_URL`) supaya video call tersambung di jaringan kantor atau seluler yang ketat. Bila terisi, sambungan klien selalu lewat server ini sehingga alamat IP-nya tidak terkirim ke psikolog. Tanpa TURN, alamat IP klien bisa terlihat.
5. Pasang HTTPS. Kamera dan login tidak berfungsi tanpa HTTPS.
6. Tinjau kebijakan privasi dengan ahli hukum, dan pastikan enkripsi serta cadangan database aktif.

Belum tersedia: lupa kata sandi, verifikasi email, dan pengingat jadwal lewat email atau WhatsApp.

## Tampilan HP dan desktop

Tata letak menyesuaikan lebar layar mulai dari 320 piksel. Di layar sampai 720 piksel, menu atas menjadi tombol Menu (`components/nav.tsx`). Aturan ukuran layar ada di bagian akhir `app/globals.css`.
