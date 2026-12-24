import type { Metadata } from "next";
import Link from "next/link";
import { ScheduleForm } from "@/components/forms";
import { requireRole } from "@/lib/auth";
import { SESSION_MINUTES } from "@/lib/config";
import { availability, psychologistByUser } from "@/lib/data";

export const metadata: Metadata = { title: "Jadwal praktik" };

export default async function Page() {
  const user = await requireRole("psikolog");
  const p = await psychologistByUser(user.id);
  const rows = await availability(p.id);
  return (
    <div className="page">
      <p><Link href="/dashboard">Kembali ke dashboard</Link></p>
      <div className="intro"><h1>Jadwal praktik mingguan</h1>
        <p className="lead">Pilih jam mulai sesi yang bisa dipesan klien setiap minggu, dalam WIB. Satu sesi {SESSION_MINUTES} menit. Sesi yang sudah dipesan tidak ikut berubah.</p></div>
      <ScheduleForm slots={rows.map((r) => `${r.weekday}-${r.hour}`)} />
    </div>
  );
}
