"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PHOTO_PICK_BYTES, PHOTO_TYPES } from "@/lib/config";

const SIDE = 800;

/** Memperkecil foto dan membuang data tersembunyi seperti lokasi pengambilan gambar. */
async function shrink(file: File) {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, SIDE / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  if (!blob) throw new Error("Foto tidak bisa diproses");
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}

/** Formulir tertahan selama foto diproses atau bermasalah, supaya profil tidak tersimpan tanpa foto yang dipilih. */
export function PhotoField({ name, current }: { name: string; current?: string | null }) {
  const pick = useRef<HTMLInputElement>(null);
  const ready = useRef<HTMLInputElement>(null);
  const turn = useRef(0);
  const [preview, setPreview] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [remove, setRemove] = useState(false);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const hold = (message: string) => pick.current?.setCustomValidity(message);
  function clear() {
    turn.current++;
    pick.current!.value = "";
    ready.current!.value = "";
    hold("");
    setPreview(""); setNote(""); setError("");
  }
  function fail(message: string) {
    hold(message);
    setNote("");
    setError(message);
  }

  async function choose(file?: File) {
    if (!file) return clear();
    const mine = ++turn.current;
    ready.current!.value = "";
    setPreview(""); setError(""); setRemove(false);
    if (!PHOTO_TYPES.includes(file.type)) return fail("Foto harus berupa JPG, PNG, atau WebP. Pilih file lain.");
    if (file.size > PHOTO_PICK_BYTES) return fail(`Ukuran foto ${(file.size / 1048576).toFixed(1).replace(".", ",")} MB. Batasnya ${PHOTO_PICK_BYTES / 1048576} MB.`);
    hold("Tunggu sampai foto selesai disiapkan.");
    setNote("Menyiapkan foto…");
    try {
      const small = await shrink(file);
      if (mine !== turn.current) return;
      const box = new DataTransfer();
      box.items.add(small);
      ready.current!.files = box.files;
      hold("");
      setPreview(URL.createObjectURL(small));
      setNote("Foto siap. Tekan tombol simpan di bawah untuk memakainya.");
    } catch {
      if (mine === turn.current) fail("Foto tidak bisa dibaca. Filenya mungkin rusak, jadi coba foto lain.");
    }
  }

  const shown = preview || (remove ? "" : current);
  return (
    <div className="photo-field">
      {shown ? <Image className="avatar big" src={shown} alt={preview ? "Pratinjau foto baru" : `Foto ${name || "psikolog"} saat ini`} width={240} height={240} unoptimized />
        : <span className="avatar big blank">Belum ada foto</span>}
      <div>
        <label className="field"><span>{current ? "Ganti foto profil" : "Foto profil (opsional)"}</span>
          <input ref={pick} type="file" accept={PHOTO_TYPES.join(",")} aria-describedby="foto-info" aria-invalid={!!error} onChange={(e) => choose(e.target.files?.[0])} />
          <small id="foto-info">JPG, PNG, atau WebP, maksimal {PHOTO_PICK_BYTES / 1048576} MB. Pastikan psikolog menyetujui fotonya ditampilkan.</small></label>
        <input ref={ready} type="file" name="photo" hidden tabIndex={-1} aria-hidden="true" />
        {error && <p className="field-error" role="alert">{error}</p>}
        {note && <p className="muted" role="status">{note}</p>}
        {(preview || error) && <button type="button" className="btn ghost small" onClick={clear}>Batal pilih foto</button>}
        {current && !preview && !error && <label className="check"><input type="checkbox" name="remove_photo" checked={remove} onChange={(e) => setRemove(e.target.checked)} /><span>Hapus foto saat ini</span></label>}
      </div>
    </div>
  );
}
