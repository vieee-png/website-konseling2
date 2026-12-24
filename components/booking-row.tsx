import Link from "next/link";
import type { ReactNode } from "react";
import { serviceName } from "@/lib/config";
import type { BookingItem } from "@/lib/data";
import { hitungHari, jam, tanggal, tanggalPendek } from "@/lib/format";
import { Icon } from "./icons";
import { Avatar, Mode, Status } from "./ui";

/** Tanggal besar di sisi kiri kartu, supaya jadwal bisa dipindai tanpa membaca kalimat. */
export function DateBlock({ at }: { at: Date }) {
  const [weekday, date] = tanggalPendek(at).split(", ");
  const [day, month] = date.split(" ");
  return <span className="date-block" aria-hidden="true"><small>{weekday}</small><strong>{day}</strong><small>{month}</small></span>;
}

type Props = { b: BookingItem; href: string; label: string; anonymous?: boolean; main?: boolean; note?: string };

export function BookingRow({ b, href, label, anonymous, main, note }: Props) {
  return (
    <li className="booking">
      <DateBlock at={b.starts_at} />
      <div>
        <strong>{b.partner}</strong>
        <p>{tanggal(b.starts_at)}, {jam(b.starts_at)}</p>
        <p className="muted row tight"><span>{serviceName(b.service)}</span><Mode mode={b.mode} /></p>
        {note && <p className="small-text">{note}</p>}
      </div>
      <div className="booking-side"><Status s={b.status} /><Link className={main ? "btn small" : "btn ghost small"} href={href} aria-label={`${label}, ${anonymous ? "" : "sesi dengan "}${b.partner}, ${tanggal(b.starts_at)}`}>{label}</Link></div>
    </li>
  );
}

/** Kartu besar untuk sesi terdekat. */
export function NextSession({ b, anonymous, children }: { b: BookingItem; anonymous?: boolean; children: ReactNode }) {
  return (
    <article className="next">
      <div className="split"><p className="when">{hitungHari(b.starts_at) || "Sedang berlangsung"}</p><Status s={b.status} /></div>
      <div className="mini"><Avatar name={b.partner} photo={b.photo} size="mid" anonymous={anonymous} /><div><h3>{b.partner}</h3><p>{serviceName(b.service)}</p></div></div>
      <ul className="meta">
        <li><Icon name="calendar" />{tanggal(b.starts_at)}</li>
        <li><Icon name="clock" />{jam(b.starts_at)}</li>
        <li><Icon name={b.mode === "online" ? "video" : "pin"} />{b.mode === "online" ? "Online lewat video call" : "Tatap muka"}</li>
      </ul>
      {children}
    </article>
  );
}
