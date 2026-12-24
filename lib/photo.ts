import "server-only";
import { PHOTO_MAX_BYTES } from "./config";

export type Photo = { mime: string; data: Buffer };

/** Jenis file dibaca dari isinya. Nama file dan jenis yang dikirim browser bisa dipalsukan, jadi tidak dipakai. */
function sniff(b: Buffer) {
  if (b.length < 16) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

/** Mengembalikan foto yang sudah diperiksa, pesan kesalahan, atau kosong bila admin tidak memilih foto. */
export async function readPhoto(value: FormDataEntryValue | null): Promise<{ photo?: Photo; error?: string }> {
  if (!(value instanceof File) || value.size === 0) return {};
  if (value.size > PHOTO_MAX_BYTES) return { error: "Foto belum tersimpan karena ukurannya terlalu besar. Pilih ulang fotonya, lalu simpan lagi." };
  const data = Buffer.from(await value.arrayBuffer());
  const mime = sniff(data);
  if (!mime) return { error: "Foto belum tersimpan karena isinya bukan gambar JPG, PNG, atau WebP." };
  return { photo: { mime, data } };
}
