import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Chat } from "@/components/chat";
import { Countdown } from "@/components/countdown";
import { EvaluationForm, NotesForm, RescheduleForm } from "@/components/forms";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, Stars, Status, Steps } from "@/components/ui";
import { VideoRoom } from "@/components/video-room";
import { cancelByClient, cancelByPsychologist } from "@/lib/actions";
import { requireUser } from "@/lib/auth";
import { CHANGE_HOURS, DEMO, serviceName, SESSION_MINUTES } from "@/lib/config";
import { canChange, getBooking, isOverdue, msUntil, openSlots, privateNotes, roomOpen, roomTimes, type Booking } from "@/lib/data";
import { hitungHari, jam, rupiah, tanggal } from "@/lib/format";

export const metadata: Metadata = { title: "Sesi konseling" };

function iceServers(): RTCIceServer[] {
  const { TURN_URL, TURN_USERNAME, TURN_CREDENTIAL } = process.env;
  const servers: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
  if (TURN_URL) servers.push({ urls: TURN_URL, username: TURN_USERNAME, credential: TURN_CREDENTIAL });
  return servers;
}

const PAID: Record<string, string> = { lunas: "lunas", perlu_refund: "menunggu pengembalian dana", refund: "dana sudah dikembalikan" };

/** Keterangan status dan langkah berikutnya, sesuai peran dan cara bertemu. */
function explain(b: Booking): { icon: IconName; title: string; body: string } {
  const client = b.view === "klien";
  if (b.status === "menunggu") return { icon: "wallet", title: "Menunggu pembayaran klien", body: "Jam ini ditahan sementara. Sesi baru pasti setelah klien membayar." };
  if (b.status === "kedaluwarsa") return { icon: "clock", title: "Batas waktu pembayaran sudah lewat", body: client ? "Sesi ini tidak jadi dipesan dan tidak ada dana yang ditagih. Jamnya sudah dilepas, jadi pilih jam lagi bila masih membutuhkan." : "Klien tidak menyelesaikan pembayaran, jadi jam ini sudah dilepas." };
  if (b.status === "dibatalkan") return {
    icon: "cross", title: "Sesi ini dibatalkan",
    body: b.pay_status === "perlu_refund" ? (client ? `Pembayaran ${rupiah(b.price)} sudah masuk daftar pengembalian dana dan sedang menunggu diproses admin.` : "Pembayaran klien masuk daftar pengembalian dana admin.")
      : b.pay_status === "refund" ? "Dana sudah dikembalikan oleh admin." : client ? "Tidak ada pembayaran yang tercatat untuk sesi ini." : "Klien tidak melakukan pembayaran untuk sesi ini.",
  };
  if (b.status === "selesai") return { icon: "note", title: "Sesi sudah selesai", body: client ? "Ringkasan dan saran psikolog ada di bawah ini. Anda bisa membacanya lagi kapan saja." : "Klien sudah bisa membaca ringkasan Anda. Catatan masih bisa diperbaiki." };
  if (isOverdue(b)) return { icon: "clock", title: "Waktu sesi sudah lewat", body: client ? "Ringkasan akan muncul di halaman ini setelah psikolog menyelesaikan sesi. Bila sesi belum terlaksana, tulis di chat." : "Isi ringkasan di bawah, lalu selesaikan sesi supaya klien bisa membacanya." };
  return b.mode === "online"
    ? { icon: "check", title: "Sesi terkonfirmasi", body: `Sesi berlangsung lewat video call di halaman ini. ${client ? "Anda" : "Klien"} tidak perlu memasang aplikasi.` }
    : { icon: "check", title: "Sesi terkonfirmasi", body: client ? "Datang ke tempat praktik sesuai waktu dan alamat di bawah ini." : "Klien akan datang ke tempat praktik Anda." };
}

export default async function Page({ params, searchParams }: PageProps<"/sesi/[id]">) {
  const { id } = await params;
  const { baru, batal } = await searchParams;
  const user = await requireUser(`/sesi/${id}`);
  const b = await getBooking(id, user);
  const psy = b.view === "psikolog";
  if (b.status === "menunggu" && !psy) redirect(`/bayar/${id}`);
  const partner = b.partner;
  const change = !psy && canChange(b);
  const talk = ["terkonfirmasi", "selesai"].includes(b.status);
  const done = b.status === "selesai";
  const online = b.mode === "online";
  const active = b.status === "terkonfirmasi" && !isOverdue(b);
  const open = online && roomOpen(b);
  const { opens, closes } = roomTimes(b);
  const info = explain(b);
  const fresh = baru && active && !psy;

  return (
    <div className="page">
      {fresh && <Steps now={4} />}
      {fresh && <p className="notice good" role="status"><strong>Pemesanan berhasil.</strong> Jadwal Anda sudah terkonfirmasi. Halaman ini juga bisa dibuka lagi dari dashboard.</p>}
      {batal && b.status !== "dibatalkan" && <p className="notice bad" role="alert">Sesi ini tidak jadi dibatalkan. Status terbarunya ada di bawah ini.</p>}
      <p><Link href="/dashboard">Kembali ke dashboard</Link></p>
      <header className="session-head">
        <Avatar name={partner} photo={b.photo} size="mid" anonymous={psy} />
        <div><h1>Sesi dengan {partner}</h1><p className="lead">{tanggal(b.starts_at)}, {jam(b.starts_at)}{active && hitungHari(b.starts_at) && ` (${hitungHari(b.starts_at).toLowerCase()})`}</p></div>
        <Status s={b.status} />
      </header>

      <section className={`state ${b.status}`} aria-label="Status sesi">
        <span className="badge"><Icon name={info.icon} /></span>
        <div><h2>{info.title}</h2><p>{info.body}</p>
          {b.view === "klien" && ["dibatalkan", "kedaluwarsa"].includes(b.status) && <div className="row"><Link className="btn" href={`/psikolog/${b.psy_slug}?layanan=${b.service}&mode=${b.mode}#jadwal`}>Pilih jam lagi</Link><Link className="btn ghost" href="/psikolog">Lihat psikolog lain</Link></div>}
        </div>
      </section>

      {done && b.view === "klien" && (
        <section className="result">
          <h2>Hasil konseling</h2>
          <h3>Ringkasan sesi</h3><p className="pre">{b.summary}</p>
          {b.recommendation && <><h3>Rekomendasi tindak lanjut</h3><p className="pre">{b.recommendation}</p></>}
          {b.follow_up && <><h3>Sesi berikutnya</h3><p>Disarankan sekitar {tanggal(`${b.follow_up}T12:00:00+07:00`)}.</p></>}
          <div className="row"><Link className="btn accent" href={`/psikolog/${b.psy_slug}?layanan=${b.service}&mode=${b.mode}#jadwal`}>Pesan sesi berikutnya</Link></div>
        </section>
      )}

      {active && online && (
        <section className="card access" aria-labelledby="akses">
          <h2 id="akses">Cara masuk ke sesi online</h2>
          <dl className="facts">
            <dt>Ruang dibuka</dt><dd><strong>{tanggal(opens)}, {jam(opens)}</strong></dd>
            <dt>Sesi dimulai</dt><dd>{jam(b.starts_at)}, selama {SESSION_MINUTES} menit</dd>
            <dt>Ruang ditutup</dt><dd>{jam(closes)}</dd>
          </dl>
          <ol className="how">
            <li>Buka halaman ini saat ruang sudah dibuka. Tautannya selalu ada di dashboard.</li>
            <li>Tekan <strong>Masuk ke ruang konseling</strong>, lalu izinkan kamera dan mikrofon.</li>
            <li>Tunggu sampai {psy ? "klien" : "psikolog"} masuk. Pakai earphone supaya percakapan tidak terdengar orang lain.</li>
          </ol>
          {!open && <p className="notice">Ruang dibuka dalam <Countdown ms={msUntil(opens)} />. Tombol masuk muncul sendiri di halaman ini.</p>}
          {DEMO && <p className="notice">Mode demo: ruang konseling bisa dicoba sekarang, tanpa menunggu jadwal.</p>}
        </section>
      )}
      {open && <VideoRoom id={id} caller={!psy} partner={partner} iceServers={iceServers()} relayOnly={!psy && !!process.env.TURN_URL} />}
      {active && !online && (
        <section className="card access" aria-labelledby="akses">
          <h2 id="akses">Pertemuan tatap muka</h2>
          <dl className="facts">
            <dt>Waktu</dt><dd><strong>{tanggal(b.starts_at)}, {jam(b.starts_at)}</strong>, selama {SESSION_MINUTES} menit</dd>
            <dt>Lokasi</dt><dd><strong>{b.psy_address || "Alamat belum diisi. Tanyakan lewat chat."}</strong></dd>
            <dt>{psy ? "Kode klien" : "Saat datang"}</dt><dd>{psy ? `Klien menyebutkan kode ${partner}.` : <>Sebutkan kode <strong>Klien {b.client_code}</strong>. Anda tidak perlu menyebutkan nama.</>}</dd>
          </dl>
          {!psy && <p className="muted">Bila terlambat atau kesulitan menemukan lokasi, tulis di chat pada halaman ini.</p>}
        </section>
      )}

      <div className="session">
        <div>
          {psy && talk && (
            <section className="card" id="catatan">
              <h2>Catatan sesi</h2>
              <NotesForm id={id} done={done} privateNotes={await privateNotes(id)} summary={b.summary ?? ""} recommendation={b.recommendation ?? ""} followUp={b.follow_up ?? ""} />
            </section>
          )}
          {done && (b.rating ? (
            <section className="card" id="nilai"><h2>Penilaian sesi</h2><p className="rate"><Stars value={b.rating} /><strong aria-hidden="true">{b.rating} dari 5</strong></p>{b.comment && <p className="pre">{b.comment}</p>}</section>
          ) : psy ? <p className="muted">Klien belum menilai sesi ini.</p> : <section className="card" id="nilai"><h2>Nilai sesi ini</h2><EvaluationForm id={id} /></section>)}
          <section className="card">
            <h2>Detail pesanan</h2>
            <dl className="facts">
              <dt>Layanan</dt><dd>{serviceName(b.service)}, {online ? "online" : "tatap muka"}</dd>
              <dt>Keluhan awal</dt><dd className="pre">{b.complaint}</dd>
              {!psy && <><dt>Kode Anda</dt><dd>Klien {b.client_code}. Psikolog melihat kode ini, bukan nama, email, atau nomor telepon Anda.</dd></>}
              {b.pay_status && <><dt>Pembayaran</dt><dd>{rupiah(b.price)}{b.view === "klien" && ` lewat ${b.pay_method}`} ({PAID[b.pay_status]}).{b.view === "klien" && ` Nomor ${b.pay_reference}`}</dd></>}
            </dl>
            {psy && b.status === "terkonfirmasi" && (
              <details className="danger-zone"><summary>Batalkan sesi ini</summary>
                <p>Klien melihat sesi ini dibatalkan dan pembayarannya masuk daftar pengembalian dana admin. Kabari klien lewat chat dulu.</p>
                <form action={cancelByPsychologist}><input type="hidden" name="id" value={id} /><button className="btn danger">Ya, batalkan sesi</button></form></details>
            )}
            {change && b.view === "klien" && (
              <>
                <details className="change"><summary>Ubah jadwal</summary><RescheduleForm id={id} days={await openSlots(b.psychologist_id)} /></details>
                <details className="danger-zone"><summary>Batalkan sesi ini</summary>
                  <p>Jam ini dilepas untuk orang lain. Bila sudah dibayar, dananya masuk daftar pengembalian dana admin.</p>
                  <form action={cancelByClient}><input type="hidden" name="id" value={id} /><button className="btn danger">Ya, batalkan sesi</button></form></details>
              </>
            )}
            {!psy && !change && active && <p className="muted">Jadwal bisa diubah atau dibatalkan sendiri sampai {CHANGE_HOURS} jam sebelum sesi. Setelah itu, tulis di chat supaya psikolog bisa membantu.</p>}
          </section>
        </div>
        {talk && <Chat id={id} partner={partner} code={psy ? undefined : b.client_code} />}
      </div>
    </div>
  );
}
