import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { SlotPicker } from "@/components/slot-picker";
import { Avatar, Chips, License, modeList, Rating } from "@/components/ui";
import { SERVICES, SESSION_MINUTES } from "@/lib/config";
import { openSlots, psychologistBySlug } from "@/lib/data";
import { rupiah } from "@/lib/format";

export async function generateMetadata({ params }: PageProps<"/psikolog/[slug]">): Promise<Metadata> {
  return { title: (await psychologistBySlug((await params).slug)).name };
}

export default async function Page({ params, searchParams }: PageProps<"/psikolog/[slug]">) {
  const p = await psychologistBySlug((await params).slug);
  const sp = await searchParams;
  const pick = (k: string) => (typeof sp[k] === "string" ? sp[k] : undefined);
  const days = await openSlots(p.id);
  return (
    <div className="page">
      <p><Link href="/psikolog">Semua psikolog</Link></p>
      <header className="card who">
        <Avatar name={p.name} photo={p.photo} size="big" />
        <div className="who-main">
          <h1>{p.name}</h1>
          <div className="row tight"><Rating p={p} /><License p={p} /></div>
          {p.short_bio && <p className="lead">{p.short_bio}</p>}
        </div>
        <dl className="quick">
          <div><dt><Icon name="work" />Pengalaman</dt><dd>{p.experience_years} tahun</dd></div>
          <div><dt><Icon name={p.modes.includes("online") ? "video" : "pin"} />Cara bertemu</dt><dd>{modeList(p.modes)}</dd></div>
          <div><dt><Icon name="wallet" />Tarif</dt><dd>{rupiah(p.price)} <small>per sesi {SESSION_MINUTES} menit</small></dd></div>
        </dl>
      </header>

      <div className="profile">
        <section className="card slots" aria-labelledby="jadwal">
          <h2 id="jadwal">Pilih jadwal</h2>
          <p className="muted">Jam kosong 14 hari ke depan. Satu sesi {SESSION_MINUTES} menit.</p>
          {days.length ? <SlotPicker slug={p.slug} days={days} price={p.price} layanan={pick("layanan")} mode={pick("mode")} />
            : <p className="notice">Belum ada jam kosong untuk 14 hari ke depan. <Link href="/psikolog">Lihat psikolog lain</Link></p>}
        </section>
        <div className="about">
          {p.bio && <section><h2>Tentang {p.name}</h2><p className="pre">{p.bio}</p></section>}
          {p.expertise.length > 0 && <section><h2>Keahlian</h2><Chips items={p.expertise} /></section>}
          <section><h2>Layanan</h2>
            <ul className="plain">{SERVICES.filter((s) => p.services.includes(s.id)).map((s) => <li key={s.id}><strong>{s.name}</strong><p className="muted">{s.desc}</p></li>)}</ul></section>
          {p.approach && <section><h2>Pendekatan</h2><p>{p.approach}</p></section>}
          {p.education.length > 0 && <section><h2>Pendidikan</h2><ul className="plain">{p.education.map((e) => <li key={e}>{e}</li>)}</ul></section>}
          {p.modes.includes("offline") && p.address && <section><h2>Lokasi tatap muka</h2><p className="with-icon"><Icon name="pin" />{p.address}</p></section>}
        </div>
      </div>
    </div>
  );
}
