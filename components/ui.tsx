import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Psychologist } from "@/lib/data";
import { serviceName, SESSION_MINUTES, STATUS } from "@/lib/config";
import { initials, rupiah } from "@/lib/format";
import { Icon, type IconName } from "./icons";

const STATUS_ICON: Record<string, IconName> = { menunggu: "wallet", terkonfirmasi: "check", selesai: "note", dibatalkan: "cross", kedaluwarsa: "clock" };

export const Status = ({ s }: { s: string }) => <span className={`status ${s}`}><Icon name={STATUS_ICON[s] ?? "note"} />{STATUS[s] ?? s}</span>;

/** Foto profil, atau inisial bila belum ada foto. Klien di sisi psikolog memakai ikon, karena yang tampil hanya kode. */
export function Avatar({ name, photo, size = "", anonymous }: { name: string; photo?: string | null; size?: "" | "mid" | "big"; anonymous?: boolean }) {
  if (photo) return <Image className={`avatar ${size}`} src={photo} alt={`Foto ${name}`} width={240} height={240} unoptimized />;
  if (anonymous) return <span className={`avatar anon ${size}`} aria-hidden="true"><Icon name="person" /></span>;
  const tone = [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 4;
  return <span className={`avatar t${tone} ${size}`} aria-hidden="true">{initials(name)}</span>;
}

export const License = ({ p }: { p: Psychologist }) =>
  p.is_sample ? <span className="tag sample">Profil contoh</span>
    : p.license ? <span className="tag ok"><Icon name="shield" />Izin praktik {p.license}</span> : null;

const STAR = "M12 2.600l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.200 1.200-6.500L2.500 9.500l6.600-.900z";
const Five = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 120 24" aria-hidden="true">{[0, 24, 48, 72, 96].map((x) => <path key={x} d={STAR} transform={`translate(${x})`} fill="currentColor" />)}</svg>
);

/** Bintang terisi sesuai nilai, termasuk nilai pecahan seperti 4,3. */
export const Stars = ({ value }: { value: number }) => (
  <span className="stars" role="img" aria-label={`${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })} dari 5 bintang`}>
    <Five className="empty-stars" /><span style={{ width: `${(value / 5) * 100}%` }}><Five className="full-stars" /></span>
  </span>
);

/** Rata-rata dari penilaian klien yang tersimpan di database. */
export const Rating = ({ p }: { p: Pick<Psychologist, "rating" | "reviews"> }) =>
  p.reviews && p.rating !== null
    ? <span className="rate"><Stars value={p.rating} /><strong aria-hidden="true">{p.rating.toLocaleString("id-ID", { maximumFractionDigits: 1 })}</strong><span>({p.reviews} ulasan)</span></span>
    : <span className="rate none">Belum ada penilaian</span>;

export const modeList = (modes: string[]) => (modes.length > 1 ? "Online dan tatap muka" : modes[0] === "online" ? "Online" : "Tatap muka");

export const Mode = ({ mode }: { mode: string }) => <span className="mode"><Icon name={mode === "online" ? "video" : "pin"} />{mode === "online" ? "Online" : "Tatap muka"}</span>;

export const Chips = ({ items }: { items: string[] }) => <ul className="chips">{items.map((x) => <li key={x}>{x}</li>)}</ul>;

/** Langkah pemesanan. `now` dihitung dari 0, dan `now` = 4 berarti semuanya sudah lewat. */
export function Steps({ now }: { now: number }) {
  return (
    <ol className="flow" aria-label="Langkah pemesanan">
      {["Pilih jam", "Isi data", "Bayar", "Terkonfirmasi"].map((t, i) => (
        <li key={t} className={i < now ? "done" : undefined} aria-current={i === now ? "step" : undefined}><span>{i < now ? <Icon name="check" /> : i + 1}</span>{t}</li>
      ))}
    </ol>
  );
}

export const Empty = ({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) => (
  <div className="empty"><span className="badge"><Icon name={icon} /></span><p><strong>{title}</strong></p>{children}</div>
);

export function PsychologistCard({ p, query = "" }: { p: Psychologist; query?: string }) {
  const href = `/psikolog/${p.slug}${query}`;
  const about = p.short_bio || p.bio;
  return (
    <li className="psy">
      <div className="psy-head">
        <Avatar name={p.name} photo={p.photo} size="mid" />
        <div><h3><Link href={href}>{p.name}</Link></h3><Rating p={p} /><License p={p} /></div>
      </div>
      {about && <p className="clamp">{about}</p>}
      <Chips items={p.expertise.slice(0, 4)} />
      <ul className="meta">
        <li><Icon name="work" />{p.experience_years} tahun pengalaman</li>
        <li><Icon name={p.modes.includes("online") ? "video" : "pin"} />{modeList(p.modes)}</li>
        <li><Icon name="note" />{p.services.map((s) => serviceName(s).replace("Konseling ", "")).join(", ").replace(/^./, (c) => c.toUpperCase())}</li>
      </ul>
      <div className="psy-foot">
        <p><strong>{rupiah(p.price)}</strong><span className="muted"> per sesi {SESSION_MINUTES} menit</span></p>
        <Link className="btn ghost small" href={href} aria-label={`Lihat profil ${p.name}`}>Lihat profil</Link>
        <Link className="btn small" href={`${href}#jadwal`} aria-label={`Pilih jadwal ${p.name}`}>Pilih jadwal</Link>
      </div>
    </li>
  );
}
