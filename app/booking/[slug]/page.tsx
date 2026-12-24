import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookingForm } from "@/components/forms";
import { SlotPicker } from "@/components/slot-picker";
import { Avatar, Empty, Rating, Steps } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { openSlots, psychologistBySlug } from "@/lib/data";

export const metadata: Metadata = { title: "Pesan sesi" };

export default async function Page({ params, searchParams }: PageProps<"/booking/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === "string" ? sp[k] : "");
  const slot = pick("slot");
  const choice = { layanan: pick("layanan"), mode: pick("mode") };
  const here = `/booking/${slug}?${new URLSearchParams({ slot, ...choice })}`;

  const user = await currentUser();
  // Pilihan jam ikut terbawa melewati pendaftaran.
  if (!user) redirect(`/daftar?next=${encodeURIComponent(here)}`);

  const p = await psychologistBySlug(slug);
  if (user.role !== "klien") return <div className="page narrow"><h1>Pesan sesi</h1><Empty icon="person" title="Hanya akun klien yang bisa memesan sesi."><p>Keluar dari akun ini, lalu masuk atau daftar sebagai klien.</p></Empty></div>;

  const days = await openSlots(p.id);
  const who = <div className="mini"><Avatar name={p.name} photo={p.photo} /><div><strong>{p.name}</strong><Rating p={p} /></div></div>;
  const back = `/psikolog/${slug}?${new URLSearchParams(Object.entries(choice).filter(([, v]) => v))}#jadwal`;

  if (!days.some((d) => d.slots.includes(slot)))
    return (
      <div className="page narrow">
        <Steps now={0} />
        <h1>{slot ? "Jam ini sudah tidak tersedia" : "Pilih jam sesi"}</h1>
        {slot && <p className="notice">Belum ada pesanan yang dibuat. Pilih jam lain di bawah ini.</p>}
        <section className="card slots" aria-label="Jadwal kosong">
          {who}
          {days.length ? <SlotPicker slug={slug} days={days} price={p.price} layanan={choice.layanan} mode={choice.mode} />
            : <p>Belum ada jam kosong untuk 14 hari ke depan. <Link href="/psikolog">Lihat psikolog lain</Link></p>}
        </section>
      </div>
    );

  return (
    <div className="page">
      <Steps now={1} />
      <h1>Pesan sesi</h1>
      <BookingForm slug={slug} slot={slot} services={p.services} modes={p.modes} address={p.address} price={p.price} back={back} who={who}
        service={p.services.includes(choice.layanan) ? choice.layanan : p.services.length === 1 ? p.services[0] : ""}
        mode={p.modes.includes(choice.mode) ? choice.mode : p.modes.length === 1 ? p.modes[0] : ""} />
    </div>
  );
}
