import "server-only";

// Email dan nomor HP Indonesia. Polanya sengaja sempit supaya dosis, tanggal, dan skor tidak ikut hilang.
const EMAIL = /[^\s@<>(),;:]+@[^\s@<>(),;:]+\.[a-z]{2,}/gi;
const PHONE = /(?<!\d)(?:\+?62|0)[\s.()-]{0,3}8[1-9](?:\d{7,10}|\d{0,2}(?:[\s.-]{1,3}\d{2,5}){2,4})(?!\d)/g;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Menyamarkan kontak dan nama lengkap akun di dalam teks yang ditulis klien.
 * Nama yang hanya satu kata tidak disamarkan, karena bisa sama dengan kata biasa (Indah, Cinta, Bunga).
 */
export function contactMask(c: { name: string; phone: string }) {
  const digits = c.phone.replace(/\D/g, "").replace(/^(62|0)/, "");
  const own = digits.length >= 7 ? new RegExp(`(?<!\\d)(?:\\+?62|0)?[\\s.()-]{0,3}${[...digits].join("[\\s.()-]{0,3}")}(?!\\d)`, "g") : null;
  const words = c.name.trim().split(/\s+/);
  const name = words.length > 1 ? new RegExp(`(?<!\\p{L})${words.map(escape).join("\\s+")}(?!\\p{L})`, "giu") : null;

  return (text: string) => {
    let out = text.replace(EMAIL, "[email disamarkan]");
    if (own) out = out.replace(own, "[nomor disamarkan]");
    out = out.replace(PHONE, "[nomor disamarkan]");
    return name ? out.replace(name, "[nama disamarkan]") : out;
  };
}
