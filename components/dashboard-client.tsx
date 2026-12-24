import Link from "next/link";
import type { User } from "@/lib/auth";
import { isOverdue, listBookings, msUntil, ownClientCode, roomOpen, roomTimes } from "@/lib/data";
import { jam } from "@/lib/format";
import { BookingRow, NextSession } from "./booking-row";
import { Countdown } from "./countdown";
import { Icon } from "./icons";
import { Empty } from "./ui";

export async function ClientDashboard({ user }: { user: User }) {
  const [all, code] = await Promise.all([listBookings(user), ownClientCode(user)]);
  const unpaid = all.filter((b) => b.status === "menunggu");
  const confirmed = all.filter((b) => b.status === "terkonfirmasi" && !isOverdue(b));
  const waiting = all.filter(isOverdue);
  const unrated = all.filter((b) => b.status === "selesai" && !b.rating).reverse();
  const past = all.filter((b) => ["selesai", "dibatalkan", "kedaluwarsa"].includes(b.status)).reverse();
  const [next, ...later] = confirmed;
  return (
    <div className="page">
      <div className="split"><h1>Halo, {user.name}</h1><Link className="btn accent" href="/psikolog"><Icon name="calendar" />Buat janji baru</Link></div>

      {unpaid.length > 0 && (
        <section className="todo" aria-labelledby="bayar">
          <h2 id="bayar">Menunggu pembayaran Anda</h2>
          <ul>{unpaid.map((b) => (
            <li key={b.id}><div><strong>{b.partner}</strong><p>Belum terkonfirmasi. Sisa waktu bayar <Countdown ms={msUntil(b.hold_until!)} /></p></div><Link className="btn small" href={`/bayar/${b.id}`} aria-label={`Bayar sekarang, sesi dengan ${b.partner}`}>Bayar sekarang</Link></li>
          ))}</ul>
        </section>
      )}

      <div className="dash">
        <div className="dash-main">
          <section><h2>Sesi mendatang</h2>
            {next ? (
              <NextSession b={next}>
                <p>{next.mode === "offline" ? "Buka detail sesi untuk melihat alamat praktik dan kode yang disebutkan saat datang."
                  : roomOpen(next) ? "Ruang konseling sudah bisa dibuka."
                  : `Ruang konseling dibuka pukul ${jam(roomTimes(next).opens)} di hari sesi.`}</p>
                <Link className="btn light" href={`/sesi/${next.id}`}>{next.mode === "online" && roomOpen(next) ? "Masuk ke sesi" : "Lihat detail sesi"}</Link>
              </NextSession>
            ) : (
              <Empty icon="calendar" title="Anda belum punya sesi yang terkonfirmasi."><p>Pilih psikolog dan jam yang cocok untuk memulai.</p><Link className="btn" href="/psikolog">Cari psikolog</Link></Empty>
            )}
            {later.length > 0 && <ul className="bookings">{later.map((b) => <BookingRow key={b.id} b={b} href={`/sesi/${b.id}`} label="Lihat detail" />)}</ul>}
          </section>

          {waiting.length > 0 && <section><h2>Menunggu ringkasan psikolog</h2>
            <ul className="bookings">{waiting.map((b) => <BookingRow key={b.id} b={b} href={`/sesi/${b.id}`} label="Buka sesi" note="Waktu sesi sudah lewat. Ringkasan muncul setelah psikolog menyelesaikan sesi." />)}</ul></section>}

          <section><h2>Riwayat</h2>
            {past.length ? <ul className="bookings">{past.map((b) => <BookingRow key={b.id} b={b} href={`/sesi/${b.id}`} label={b.status === "selesai" ? "Lihat hasil" : "Lihat detail"} />)}</ul>
              : <p className="muted">Sesi yang selesai atau dibatalkan akan muncul di sini.</p>}
          </section>
        </div>

        <aside className="dash-side">
          {unrated.length > 0 && (
            <section className="card stack"><h2>Beri penilaian</h2>
              <p className="muted">Nilai Anda membantu klien lain memilih. Nama Anda tidak ditampilkan.</p>
              <ul className="links">{unrated.slice(0, 3).map((b) => <li key={b.id}><Link href={`/sesi/${b.id}#nilai`}>Nilai sesi dengan {b.partner}<Icon name="arrow" /></Link></li>)}</ul></section>
          )}
          <section className="card stack"><span className="badge"><Icon name="shield" /></span><h2>Identitas Anda</h2>
            <p>Psikolog mengenal Anda sebagai <strong>Klien {code}</strong>, bukan nama, email, atau nomor telepon.</p>
            <p><Link href="/privasi">Cara kami menjaga privasi</Link></p></section>
        </aside>
      </div>
    </div>
  );
}
