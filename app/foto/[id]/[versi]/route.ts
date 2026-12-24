import { q } from "@/lib/db";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Foto profil psikolog. Alamatnya berubah setiap kali foto diganti, jadi aman disimpan browser. */
export async function GET(_: Request, ctx: { params: Promise<{ id: string; versi: string }> }) {
  const { id, versi } = await ctx.params;
  const [row] = UUID.test(id)
    ? await q<{ mime: string; data: Uint8Array }>("select mime, data from psychologist_photos where psychologist_id=$1 and version=$2", [id, versi])
    : [];
  if (!row) return new Response("Foto tidak ditemukan", { status: 404 });
  return new Response(new Uint8Array(row.data), {
    headers: {
      "Content-Type": row.mime,
      "Cache-Control": "public, max-age=604800",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Content-Disposition": "inline",
    },
  });
}
