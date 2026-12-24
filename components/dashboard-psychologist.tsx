import Link from "next/link";
import type { User } from "@/lib/auth";
import { availability, isOverdue, listBookings, psychologistByUser, roomOpen, roomTimes } from "@/lib/data";
import { hitungHari, jam, WEEKDAYS } from "@/lib/format";
import { BookingRow, NextSession } from "./booking-row";
import { Icon } from "./icons";
import { Empty, Rating } from "./ui";

/** Hanya memakai kode klien dari listBookings. Jangan menambah nama atau kontak klien di sini. */
export async function PsychologistDashboard({ user }: { user: User }) {
  const [p, all] = await Promise.all([psychologistByUser(user.id), listBookings(user)]);
  const hours = await availability(p.id);
  const overdue = all.filter(isOverdue);
  const confirmed = all.filter((b) => b.status === "terkonfirmasi" && !isOverdue(b));
  const today = confirmed.filter((b) => ["Hari ini", ""].includes(hitungHari(b.starts_at)));
  const unpaid = all.filter((b) => b.status === "menunggu");
  const past = all.filter((b) => ["selesai", "dibatalkan", "kedaluwarsa"].includes(b.status)).reverse();
  const [next, ...later] = confirmed;
  return (
    <div className="page">
      <div className="split"><h1>Halo, {user.name}</h1><Link className="btn" href="/jadwal"><Icon name="calendar" />Atur jadwal praktik</Link></div>
      {!p.active && <p className="notice">Profil Anda sedang disembunyikan admin, jadi klien belum bisa memesan sesi baru.</p>}

      <dl className="stats">
        <div><dt>Sesi hari ini</dt><dd>{today.length}</dd></div>
        <div><dt>Sesi mendatang</dt><dd>{confirmed.length}</dd></div>
        <div className={overdue.length ? "warn" : undefined}><dt>Perlu diselesaikan</dt><dd>{overdue.length}</dd></div>
      </dl>

      <div className="dash">
        <div className="dash-main">
          {overdue.length > 0 && <section><h2>Perlu diselesaikan</h2>
            <ul className="bookings">{overdue.map((b) => <BookingRow key={b.id} b={b} anonymous main href={`/sesi/${b.id}#catatan`} label="Tulis ringkasan" note="Waktu sesi sudah lewat. Klien menunggu ringkasan dari Anda." />)}</ul></section>}

          <section><h2>Sesi mendatang</h2>
            {next ? (
              <NextSession b={next} anonymous>
                <p>{next.mode === "offline" ? `Klien datang ke tempat praktik dan menyebutkan kode ${next.partner}.`
                  : roomOpen(next) ? "Ruang konseling sudah bisa dibuka."
                  : `Ruang konseling dibuka pukul ${jam(roomTimes(next).opens)} di hari sesi.`}</p>
                <Link className="btn light" href={`/sesi/${next.id}`}>{next.mode === "online" && roomOpen(next) ? "Masuk ke sesi" : "Buka sesi"}</Link>
              </NextSession>
            ) : <Empty icon="calendar" title="Belum ada sesi yang dipesan."><p>{hours.length ? "Sesi baru muncul di sini setelah klien membayar." : "Isi jadwal praktik dulu supaya klien bisa memesan."}</p></Empty>}
            {later.length > 0 && <ul className="bookings">{later.map((b) => <BookingRow key={b.id} b={b} anonymous href={`/sesi/${b.id}`} label="Buka sesi" />)}</ul>}
          </section>

          {unpaid.length > 0 && <section><h2>Belum dibayar klien</h2>
            <ul className="bookings">{unpaid.map((b) => <BookingRow key={b.id} b={b} anonymous href={`/sesi/${b.id}`} label="Lihat detail" note="Jam ini ditahan sementara dan belum pasti." />)}</ul></section>}

          <section><h2>Riwayat</h2>
            {past.length ? <ul className="bookings">{past.map((b) => <BookingRow key={b.id} b={b} anonymous href={`/sesi/${b.id}`} label={b.status === "selesai" ? "Lihat catatan" : "Lihat detail"} />)}</ul>
              : <p className="muted">Sesi yang selesai atau dibatalkan akan muncul di sini.</p>}
          </section>
        </div>

        <aside className="dash-side">
          <section className="card stack"><h2>Jadwal praktik</h2>
            {hours.length ? (
              <dl className="week-list">{[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const list = hours.filter((h) => h.weekday === d).map((h) => `${String(h.hour).padStart(2, "0")}.00`);
                return <div key={d}><dt>{WEEKDAYS[d]}</dt><dd>{list.length ? list.join(", ") : <span className="muted">Libur</span>}</dd></div>;
              })}</dl>
            ) : <p className="notice">Belum ada jam praktik. Klien belum bisa memesan sesi dengan Anda.</p>}
            <Link className="btn ghost" href="/jadwal">Ubah jadwal</Link></section>
          <section className="card stack"><h2>Profil Anda</h2>
            <Rating p={p} />
            {p.active && <p><Link href={`/psikolog/${p.slug}`}>Lihat profil publik</Link></p>}
            <p className="muted">Foto dan deskripsi profil diubah oleh admin.</p></section>
          <section className="card stack"><span className="badge"><Icon name="shield" /></span><h2>Privasi klien</h2>
            <p className="muted">Klien tampil dengan kode yang sama di setiap sesi. Jangan meminta nama atau kontak lewat chat.</p></section>
        </aside>
      </div>
    </div>
  );
}
