import "server-only";
import { notFound } from "next/navigation";
import type { User } from "./auth";
import { CHANGE_HOURS, DEMO, ROOM_AFTER_MINUTES, ROOM_BEFORE_MINUTES, SESSION_MINUTES } from "./config";
import { q } from "./db";
import { isoDate } from "./format";
import { contactMask } from "./mask";

export type Psychologist = {
  id: string; user_id: string; slug: string; name: string; license: string; education: string[];
  experience_years: number; short_bio: string; bio: string; approach: string; expertise: string[]; services: string[];
  modes: string[]; address: string; price: number; is_sample: boolean; active: boolean;
  rating: number | null; reviews: number;
  /** Alamat foto di website ini, atau null bila belum ada foto. */
  photo: string | null;
};

const PHOTO = "(select '/foto/' || p.id::text || '/' || f.version from psychologist_photos f where f.psychologist_id=p.id) as photo";

const PSY = `select p.*, u.name, ${PHOTO},
  (select avg(e.rating)::float from evaluations e join bookings b on b.id=e.booking_id where b.psychologist_id=p.id) as rating,
  (select count(*)::int from evaluations e join bookings b on b.id=e.booking_id where b.psychologist_id=p.id) as reviews
  from psychologists p join users u on u.id=p.user_id`;

export const listPsychologists = (f: { layanan?: string; mode?: string; cari?: string } = {}) =>
  q<Psychologist>(
    `${PSY} where p.active
      and ($1::text is null or $1 = any(p.services))
      and ($2::text is null or $2 = any(p.modes))
      and ($3::text is null or position(lower($3) in lower(u.name || ' ' || p.short_bio || ' ' || p.bio || ' ' || array_to_string(p.expertise,' '))) > 0)
     order by p.experience_years desc`,
    [f.layanan || null, f.mode || null, f.cari?.trim() || null],
  );

export const allPsychologists = () => q<Psychologist>(`${PSY} order by u.name`);

export async function psychologistBySlug(slug: string) {
  const [p] = await q<Psychologist>(`${PSY} where p.slug=$1 and p.active`, [slug]);
  return p ?? notFound();
}

export async function psychologistForAdmin(id: string) {
  if (!UUID.test(id)) notFound();
  const [p] = await q<Psychologist>(`${PSY} where p.id=$1`, [id]);
  return p ?? notFound();
}

export async function psychologistByUser(userId: string) {
  const [p] = await q<Psychologist>(`${PSY} where p.user_id=$1`, [userId]);
  return p ?? notFound();
}

export const availability = (id: string) =>
  q<{ weekday: number; hour: number }>("select weekday, hour from availability where psychologist_id=$1 order by weekday, hour", [id]);

export const releaseExpired = () =>
  q("update bookings set status='kedaluwarsa' where status='menunggu' and hold_until < now()");

export type Day = { date: string; slots: string[] };

/** Slot kosong selama 14 hari ke depan, dalam ISO dengan zona WIB. */
export async function openSlots(psychologistId: string): Promise<Day[]> {
  await releaseExpired();
  const [hours, taken] = await Promise.all([
    availability(psychologistId),
    q<{ starts_at: Date }>(
      "select starts_at from bookings where psychologist_id=$1 and status in ('menunggu','terkonfirmasi','selesai') and starts_at > now()",
      [psychologistId],
    ),
  ]);
  const busy = new Set(taken.map((t) => new Date(t.starts_at).getTime()));
  const earliest = Date.now() + 60 * 60 * 1000;
  const days: Day[] = [];
  for (let i = 0; i < 14; i++) {
    const date = isoDate(new Date(Date.now() + i * 86400_000));
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const slots = hours
      .filter((h) => h.weekday === weekday)
      .map((h) => `${date}T${String(h.hour).padStart(2, "0")}:00:00+07:00`)
      .filter((s) => new Date(s).getTime() > earliest && !busy.has(new Date(s).getTime()));
    if (slots.length) days.push({ date, slots });
  }
  return days;
}

/** Baris di dashboard. `partner` berisi nama psikolog untuk klien, dan kode klien untuk psikolog. */
export type BookingItem = {
  id: string; service: string; mode: "online" | "offline"; starts_at: Date; status: string; rating: number | null; hold_until: Date | null; partner: string;
  /** Foto psikolog, hanya terisi untuk klien. */
  photo: string | null;
};

type BookingBase = BookingItem & {
  client_code: string; complaint: string; price: number; psy_address: string; pay_status: string | null;
  summary: string | null; recommendation: string | null; follow_up: string | null; shared: boolean | null; comment: string | null;
};
export type ClientBooking = BookingBase & {
  view: "klien"; psychologist_id: string; psy_slug: string; pay_method: string | null; pay_reference: string | null;
};
/** Sengaja tidak punya nama, email, telepon, ID akun, atau nomor referensi pembayaran klien. */
export type PsychologistBooking = BookingBase & { view: "psikolog" };
export type Booking = ClientBooking | PsychologistBooking;

const FROM = `from bookings b join users c on c.id=b.client_id join psychologists p on p.id=b.psychologist_id
  join users pu on pu.id=p.user_id left join payments y on y.booking_id=b.id
  left join session_notes n on n.booking_id=b.id left join evaluations e on e.booking_id=b.id`;

const ITEM = "b.id, b.service, b.mode, b.starts_at, b.status, b.hold_until, e.rating";
const DETAIL = `${ITEM}, c.client_code, b.complaint, b.price, p.address as psy_address, y.status as pay_status,
  n.summary, n.recommendation, n.follow_up::text as follow_up, n.shared, e.comment`;

// Psikolog punya query sendiri, jadi identitas klien tidak pernah ikut terbaca, bukan sekadar disembunyikan.
const VIEW = {
  klien: {
    partner: `pu.name as partner, ${PHOTO}`, owner: "b.client_id",
    detail: `${DETAIL}, 'klien' as view, b.psychologist_id, p.slug as psy_slug, y.method as pay_method, y.reference as pay_reference`,
  },
  psikolog: { partner: "'Klien ' || c.client_code as partner, null as photo", owner: "p.user_id", detail: `${DETAIL}, 'psikolog' as view` },
};

export async function listBookings(user: User): Promise<BookingItem[]> {
  if (user.role === "admin") return [];
  await releaseExpired();
  const v = VIEW[user.role];
  return q<BookingItem>(`select ${ITEM}, ${v.partner} ${FROM} where ${v.owner}=$1 order by b.starts_at`, [user.id]);
}

/** Kode yang dilihat psikolog, untuk ditunjukkan kepada klien pemilik akun itu sendiri. */
export async function ownClientCode(user: User) {
  const [c] = await q<{ client_code: string }>("select client_code from users where id=$1", [user.id]);
  return c.client_code;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Identitas klien hanya dibaca di dalam fungsi ini, untuk menyamarkan teks yang akan dilihat psikolog. */
async function maskFor(bookingId: string) {
  const [c] = await q<{ name: string; phone: string }>("select u.name, u.phone from bookings b join users u on u.id=b.client_id where b.id=$1", [bookingId]);
  return contactMask(c);
}

/** Mengembalikan booking hanya bila pengguna adalah klien atau psikolognya, dengan isi sesuai perannya. */
export async function findBooking(id: string, user: User): Promise<Booking | null> {
  if (!UUID.test(id) || user.role === "admin") return null;
  await releaseExpired();
  const v = VIEW[user.role];
  const [b] = await q<Booking>(`select ${v.detail}, ${v.partner} ${FROM} where b.id=$1 and ${v.owner}=$2`, [id, user.id]);
  if (!b) return null;
  if (b.view === "psikolog") {
    const mask = await maskFor(b.id);
    return { ...b, complaint: mask(b.complaint), comment: b.comment && mask(b.comment) };
  }
  // Ringkasan yang belum dibagikan tidak pernah keluar ke klien.
  return b.shared ? b : { ...b, summary: null, recommendation: null, follow_up: null };
}

export async function getBooking(id: string, user: User) {
  return (await findBooking(id, user)) ?? notFound();
}

export async function listMessages(b: Booking, user: User, after: number) {
  const rows = await q<{ id: string; mine: boolean; body: string; at: Date }>(
    "select id, sender_id=$3 as mine, body, created_at as at from messages where booking_id=$1 and id>$2 order by id limit 200",
    [b.id, after, user.id],
  );
  const mask = b.view === "psikolog" && rows.some((m) => !m.mine) ? await maskFor(b.id) : (s: string) => s;
  return rows.map((m) => ({ id: Number(m.id), mine: m.mine, body: m.mine ? m.body : mask(m.body), at: m.at }));
}

export async function privateNotes(bookingId: string) {
  const [n] = await q<{ private_notes: string }>("select private_notes from session_notes where booking_id=$1", [bookingId]);
  return n?.private_notes ?? "";
}

/** Klien bisa mengubah atau membatalkan sendiri sampai batas CHANGE_HOURS sebelum sesi. */
export const canChange = (b: Pick<Booking, "starts_at" | "status">) =>
  b.status === "terkonfirmasi" && new Date(b.starts_at).getTime() > Date.now() + CHANGE_HOURS * 3600_000;

export function roomTimes(b: Pick<Booking, "starts_at">) {
  const start = new Date(b.starts_at).getTime();
  return { opens: new Date(start - ROOM_BEFORE_MINUTES * 60_000), closes: new Date(start + (SESSION_MINUTES + ROOM_AFTER_MINUTES) * 60_000) };
}

export function roomOpen(b: Pick<Booking, "starts_at" | "status">) {
  if (b.status !== "terkonfirmasi") return false;
  if (DEMO) return true;
  const { opens, closes } = roomTimes(b);
  return Date.now() > opens.getTime() && Date.now() < closes.getTime();
}

/** Sesi terkonfirmasi yang waktunya sudah habis, tetapi belum diselesaikan psikolog. */
export const isOverdue = (b: Pick<Booking, "starts_at" | "status">) => b.status === "terkonfirmasi" && roomTimes(b).closes.getTime() < Date.now();

export const msUntil = (d: Date | string) => Math.max(0, new Date(d).getTime() - Date.now());

export const refundsDue = () =>
  q<{ booking_id: string; amount: number; method: string; reference: string; name: string; email: string }>(
    `select y.booking_id, y.amount, y.method, y.reference, u.name, u.email from payments y
     join bookings b on b.id=y.booking_id join users u on u.id=b.client_id where y.status='perlu_refund' order by y.paid_at`,
  );
