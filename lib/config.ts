// Ganti nama, kontak, dan alamat praktik di sini.
export const SITE = {
  name: "Temu Teduh",
  tagline: "Konseling psikolog online dan tatap muka",
  email: "halo@example.com",
};

// Versi kebijakan privasi yang disetujui pengguna saat mendaftar.
export const PRIVACY_VERSION = "2026-12-23";

/**
 * Mode demo: pembayaran disimulasikan, akun contoh dibuat otomatis, dan ruang
 * konseling bisa dibuka kapan saja. Aktif saat `npm run dev`; di produksi mati
 * kecuali DEMO_MODE=true.
 */
export const DEMO = process.env.DEMO_MODE
  ? process.env.DEMO_MODE === "true"
  : process.env.NODE_ENV !== "production";

export const SERVICES = [
  { id: "individu", name: "Konseling individu", desc: "Cemas, stres, sedih berkepanjangan, atau hal yang sulit diceritakan ke orang lain." },
  { id: "keluarga", name: "Konseling keluarga", desc: "Komunikasi orang tua dan anak, konflik di rumah, dan pola asuh." },
  { id: "hubungan", name: "Konseling hubungan", desc: "Pasangan, persiapan menikah, perselisihan, dan perpisahan." },
  { id: "akademik", name: "Konseling akademik", desc: "Motivasi belajar, tekanan kuliah, dan pilihan jurusan." },
  { id: "diri", name: "Konseling pengembangan diri", desc: "Kepercayaan diri, arah karier, kebiasaan, dan batasan diri." },
] as const;

export const serviceName = (id: string) => SERVICES.find((s) => s.id === id)?.name ?? id;

export const PAYMENT_METHODS = ["QRIS", "Virtual account", "E-wallet"] as const;
export const HOLD_MINUTES = 30;
export const SESSION_MINUTES = 60;
// Ruang online dibuka sekian menit sebelum jadwal, dan ditutup sekian menit setelah sesi berakhir.
export const ROOM_BEFORE_MINUTES = 15;
export const ROOM_AFTER_MINUTES = 30;
// Klien bisa mengubah atau membatalkan sesi sendiri sampai sekian jam sebelum jadwal.
export const CHANGE_HOURS = 24;

// Foto diperkecil di browser admin sebelum dikirim, jadi file aslinya boleh lebih besar dari batas server.
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const PHOTO_PICK_BYTES = 8 * 1024 * 1024;
export const PHOTO_MAX_BYTES = 700 * 1024;
export const SHORT_BIO_MAX = 160;

export const STATUS: Record<string, string> = {
  menunggu: "Menunggu pembayaran",
  terkonfirmasi: "Terkonfirmasi",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
  kedaluwarsa: "Kedaluwarsa",
};
