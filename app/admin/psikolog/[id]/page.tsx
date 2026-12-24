import type { Metadata } from "next";
import Link from "next/link";
import { PsychologistForm } from "@/components/forms";
import { requireRole } from "@/lib/auth";
import { psychologistForAdmin } from "@/lib/data";

export const metadata: Metadata = { title: "Ubah profil psikolog" };

export default async function Page({ params, searchParams }: PageProps<"/admin/psikolog/[id]">) {
  await requireRole("admin");
  const p = await psychologistForAdmin((await params).id);
  const { id, name, license, education, experience_years, short_bio, bio, approach, expertise, services, modes, address, price, photo, is_sample } = p;
  return (
    <div className="page mid">
      <p><Link href="/admin">Kembali ke Admin</Link></p>
      {(await searchParams).baru && <p className="notice good" role="status">{name} sudah ditambahkan. Minta psikolog masuk dan mengisi jadwal praktik supaya klien bisa memesan.</p>}
      <div className="split"><h1>Ubah profil {name}</h1>{p.active && <Link href={`/psikolog/${p.slug}`}>Lihat profil di website</Link>}</div>
      <PsychologistForm p={{ id, name, license, education, experience_years, short_bio, bio, approach, expertise, services, modes, address, price, photo, is_sample }} />
    </div>
  );
}
