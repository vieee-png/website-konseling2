import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Countdown } from "@/components/countdown";
import { PayForm } from "@/components/forms";
import { Icon } from "@/components/icons";
import { Avatar, Status, Steps } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { cancelUnpaid } from "@/lib/actions";
import { DEMO, serviceName, SESSION_MINUTES } from "@/lib/config";
import { getBooking, msUntil } from "@/lib/data";
import { jam, rupiah, tanggal } from "@/lib/format";

export const metadata: Metadata = { title: "Pembayaran" };

export default async function Page({ params }: PageProps<"/bayar/[id]">) {
  const { id } = await params;
  const user = await requireUser(`/bayar/${id}`);
  const b = await getBooking(id, user);
  if (b.view !== "klien") notFound();
  if (b.status !== "menunggu") redirect(`/sesi/${id}`);
  const online = b.mode === "online";
  return (
    <div className="page">
      <Steps now={2} />
      <div className="split"><h1>Selesaikan pembayaran</h1><Status s={b.status} /></div>
      <div className="deadline">
        <Icon name="clock" />
        <p><strong>Sesi Anda belum terkonfirmasi.</strong> Bayar sebelum pukul {jam(b.hold_until!)}. Setelah itu jam ini dilepas untuk orang lain.</p>
        <p className="left"><span>Sisa waktu</span><Countdown ms={msUntil(b.hold_until!)} /></p>
      </div>
      <div className="booking-form">
        <div className="card stack">
          <PayForm id={id} price={b.price} demo={DEMO} />
          <form action={cancelUnpaid}><input type="hidden" name="id" value={id} /><button className="link">Batalkan pesanan</button></form>
        </div>
        <section className="card order" aria-labelledby="ringkasan">
          <h2 id="ringkasan">Ringkasan pesanan</h2>
          <div className="mini"><Avatar name={b.partner} photo={b.photo} /><strong>{b.partner}</strong></div>
          <ul className="meta">
            <li><Icon name="calendar" /><span><strong>{tanggal(b.starts_at)}</strong><br />{jam(b.starts_at)}, {SESSION_MINUTES} menit</span></li>
            <li><Icon name="note" />{serviceName(b.service)}</li>
            <li><Icon name={online ? "video" : "pin"} /><span>{online ? "Online lewat video call" : <>Tatap muka<br />{b.psy_address}</>}</span></li>
          </ul>
          <p className="split total-row"><span>Total</span><strong className="total">{rupiah(b.price)}</strong></p>
        </section>
      </div>
    </div>
  );
}
