"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { endSession, requireRole, requireUser, safeNext, startSession } from "./auth";
import { CHANGE_HOURS, DEMO, HOLD_MINUTES, PAYMENT_METHODS, PRIVACY_VERSION, SERVICES, SHORT_BIO_MAX } from "./config";
import { canChange, getBooking, openSlots, psychologistBySlug, psychologistByUser, psychologistForAdmin } from "./data";
import { q } from "./db";
import { jam, tanggal } from "./format";
import { hashPassword, verifyPassword } from "./password";
import { readPhoto } from "./photo";

/** `field` menunjuk isian yang bermasalah, atau "slot" bila jamnya sudah tidak tersedia. */
export type FormState = { error?: string; ok?: string; field?: string };

const text = (f: FormData, k: string, max = 200) => String(f.get(k) ?? "").trim().slice(0, max);
const list = (s: string) => s.split(/[\n,]/).map((x) => x.trim()).filter(Boolean).slice(0, 12);
const isDuplicate = (e: unknown) => (e as { code?: string })?.code === "23505";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------- Akun ----------

export async function register(_: FormState, f: FormData): Promise<FormState> {
  const name = text(f, "name", 100);
  const email = text(f, "email").toLowerCase();
  const phone = text(f, "phone", 20);
  const password = String(f.get("password") ?? "");

  if (name.length < 2) return { error: "Isi nama Anda." };
  if (!EMAIL.test(email)) return { error: "Alamat email belum benar." };
  if (!/^\+?[\d\s-]{9,18}$/.test(phone)) return { error: "Nomor telepon belum benar. Contoh: 081234567890." };
  if (password.length < 8 || password.length > 200) return { error: "Kata sandi minimal 8 karakter." };
  if (f.get("consent") !== "on") return { error: "Setujui kebijakan privasi untuk membuat akun." };

  const [user] = await q<{ id: string }>(
    `insert into users (name, email, phone, password_hash, consent_version, consent_at)
     values ($1,$2,$3,$4,$5,now()) on conflict (email) do nothing returning id`,
    [name, email, phone, await hashPassword(password), PRIVACY_VERSION],
  );
  if (!user) return { error: "Email ini sudah terdaftar. Silakan masuk." };
  await startSession(user.id);
  redirect(safeNext(f.get("next")));
}

// Dipakai saat email tidak ditemukan, supaya waktu respons tidak membocorkan email terdaftar.
const DUMMY_HASH = `${"00".repeat(16)}:${"00".repeat(64)}`;

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const email = text(f, "email").toLowerCase();
  await q("delete from login_attempts where at < now() - interval '15 minutes'");
  const [{ n }] = await q<{ n: number }>("select count(*)::int as n from login_attempts where key=$1", [email]);
  if (n >= 8) return { error: "Terlalu banyak percobaan. Coba lagi dalam 15 menit." };

  const [user] = await q<{ id: string; password_hash: string }>("select id, password_hash from users where email=$1", [email]);
  const ok = await verifyPassword(String(f.get("password") ?? "").slice(0, 200), user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) {
    await q("insert into login_attempts (key) values ($1)", [email]);
    return { error: "Email atau kata sandi salah." };
  }
  await q("delete from login_attempts where key=$1", [email]);
  await startSession(user.id);
  redirect(safeNext(f.get("next")));
}

export async function logout() {
  await endSession();
  redirect("/");
}

// ---------- Klien ----------

export async function createBooking(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireUser();
  if (user.role !== "klien") return { error: "Hanya akun klien yang bisa memesan sesi." };
  const psy = await psychologistBySlug(text(f, "slug"));
  const slot = text(f, "slot", 40);
  const service = text(f, "service");
  const mode = text(f, "mode");
  const complaint = text(f, "complaint", 2000);

  if (!psy.services.includes(service)) return { error: "Pilih layanan konseling.", field: "service" };
  if (!psy.modes.includes(mode)) return { error: "Pilih konseling online atau tatap muka.", field: "mode" };
  if (complaint.length < 10) return { error: "Ceritakan keluhan awal Anda, minimal satu kalimat.", field: "complaint" };
  if (f.get("share") !== "on") return { error: "Setujui dulu bahwa keluhan awal dibagikan ke psikolog yang Anda pilih.", field: "share" };

  const TAKEN = { error: "Pesanan belum dibuat karena jam ini baru saja diambil orang lain. Pilih jam yang lain.", field: "slot" };
  const days = await openSlots(psy.id);
  if (!days.some((d) => d.slots.includes(slot))) return TAKEN;

  const [{ n }] = await q<{ n: number }>("select count(*)::int as n from bookings where client_id=$1 and status='menunggu'", [user.id]);
  if (n >= 3) return { error: "Anda punya 3 pesanan yang belum dibayar. Bayar atau batalkan dulu salah satunya." };

  const free = psy.price === 0;
  let id: string;
  try {
    [{ id }] = await q<{ id: string }>(
      `insert into bookings (client_id, psychologist_id, service, mode, starts_at, complaint, price, status, hold_until)
       values ($1,$2,$3,$4,$5,$6,$7,$8, now() + make_interval(mins => $9)) returning id`,
      [user.id, psy.id, service, mode, slot, complaint, psy.price, free ? "terkonfirmasi" : "menunggu", HOLD_MINUTES],
    );
  } catch (e) {
    if (isDuplicate(e)) return TAKEN;
    throw e;
  }
  redirect(free ? `/sesi/${id}?baru=1` : `/bayar/${id}`);
}

export async function pay(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireUser();
  const id = text(f, "id");
  const method = text(f, "method");
  if (!DEMO) return { error: "Pembayaran online belum diaktifkan." };
  if (!(PAYMENT_METHODS as readonly string[]).includes(method)) return { error: "Pilih metode pembayaran." };
  await getBooking(id, user);

  // Satu pernyataan supaya status booking dan catatan pembayaran selalu sejalan.
  const done = await q(
    `with b as (update bookings set status='terkonfirmasi', hold_until=null
       where id=$1 and client_id=$2 and status='menunggu' and hold_until > now() returning id, price)
     insert into payments (booking_id, amount, method, status, reference, simulated)
     select id, price, $3, 'lunas', $4, true from b returning booking_id`,
    [id, user.id, method, "DEMO-" + randomBytes(4).toString("hex").toUpperCase()],
  );
  if (!done.length) return { error: "Batas waktu pembayaran sudah lewat. Pesan ulang jadwal Anda." };
  redirect(`/sesi/${id}?baru=1`);
}

export async function cancelUnpaid(f: FormData) {
  const user = await requireUser();
  const b = await getBooking(text(f, "id"), user);
  await q("update bookings set status='dibatalkan' where id=$1 and client_id=$2 and status='menunggu'", [b.id, user.id]);
  // Halaman sesi membaca status dari database, jadi pesannya sesuai hasil yang sebenarnya.
  redirect(`/sesi/${b.id}?batal=1`);
}

export async function reschedule(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireRole("klien");
  const b = await getBooking(text(f, "id"), user);
  const slot = text(f, "slot", 40);
  const LATE = `Jadwal hanya bisa diubah sampai ${CHANGE_HOURS} jam sebelum sesi. Tulis di chat supaya psikolog bisa membantu.`;
  const TAKEN = "Jam ini sudah tidak tersedia. Pilih jam yang lain.";
  if (b.view !== "klien" || !canChange(b)) return { error: LATE };
  if (!(await openSlots(b.psychologist_id)).some((d) => d.slots.includes(slot))) return { error: TAKEN };

  // Belum ada notifikasi, jadi perubahan dicatat di chat supaya psikolog mengetahuinya.
  const note = `[Pesan otomatis] Jadwal sesi diubah oleh klien menjadi ${tanggal(slot)}, ${jam(slot)}.`;
  try {
    const done = await q(
      `with b as (update bookings set starts_at=$3 where id=$1 and client_id=$2 and status='terkonfirmasi'
         and starts_at > now() + make_interval(hours => $4) returning id, client_id)
       insert into messages (booking_id, sender_id, body) select id, client_id, $5 from b returning booking_id`,
      [b.id, user.id, slot, CHANGE_HOURS, note],
    );
    if (!done.length) return { error: LATE };
  } catch (e) {
    if (isDuplicate(e)) return { error: TAKEN };
    throw e;
  }
  revalidatePath(`/sesi/${b.id}`);
  return { ok: "Jadwal sudah diubah." };
}

export async function cancelByClient(f: FormData) {
  const user = await requireRole("klien");
  const b = await getBooking(text(f, "id"), user);
  await q(
    `with b as (update bookings set status='dibatalkan' where id=$1 and client_id=$2 and status='terkonfirmasi'
       and starts_at > now() + make_interval(hours => $3) returning id)
     update payments set status='perlu_refund' where booking_id in (select id from b)`,
    [b.id, user.id, CHANGE_HOURS],
  );
  redirect(`/sesi/${b.id}?batal=1`);
}

export async function evaluate(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireUser();
  const b = await getBooking(text(f, "id"), user);
  const rating = Number(f.get("rating"));
  if (b.view !== "klien" || b.status !== "selesai") return { error: "Sesi ini belum bisa dinilai." };
  if (![1, 2, 3, 4, 5].includes(rating)) return { error: "Pilih nilai 1 sampai 5." };
  await q("insert into evaluations (booking_id, rating, comment) values ($1,$2,$3) on conflict do nothing", [b.id, rating, text(f, "comment", 1000)]);
  revalidatePath(`/sesi/${b.id}`);
  return { ok: "Terima kasih, penilaian Anda tersimpan." };
}

// ---------- Psikolog ----------

export async function saveNotes(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireRole("psikolog");
  const b = await getBooking(text(f, "id"), user);
  if (b.view !== "psikolog" || !["terkonfirmasi", "selesai"].includes(b.status)) return { error: "Sesi ini tidak bisa dicatat." };
  const finish = f.get("intent") === "selesai";
  const summary = text(f, "summary", 5000);
  const followUp = text(f, "follow_up", 10);
  if (followUp && !/^\d{4}-\d{2}-\d{2}$/.test(followUp)) return { error: "Tanggal lanjutan belum benar." };
  if (finish && !summary) return { error: "Isi ringkasan untuk klien sebelum menyelesaikan sesi." };
  if (finish && !DEMO && new Date(b.starts_at).getTime() > Date.now()) return { error: "Sesi belum dimulai, jadi belum bisa diselesaikan." };

  await q(
    `insert into session_notes (booking_id, private_notes, summary, recommendation, follow_up, shared)
     values ($1,$2,$3,$4,$5,$6)
     on conflict (booking_id) do update set private_notes=excluded.private_notes, summary=excluded.summary,
       recommendation=excluded.recommendation, follow_up=excluded.follow_up,
       shared=session_notes.shared or excluded.shared, updated_at=now()`,
    [b.id, text(f, "private_notes", 10000), summary, text(f, "recommendation", 5000), followUp || null, finish],
  );
  if (finish) await q("update bookings set status='selesai' where id=$1", [b.id]);
  revalidatePath(`/sesi/${b.id}`);
  return { ok: finish ? "Sesi selesai. Ringkasan sudah bisa dilihat klien." : b.shared ? "Perubahan tersimpan dan terlihat klien." : "Draf tersimpan. Klien belum bisa melihatnya." };
}

export async function cancelByPsychologist(f: FormData) {
  const user = await requireRole("psikolog");
  const b = await getBooking(text(f, "id"), user);
  await q(
    `with b as (update bookings set status='dibatalkan' where id=$1 and status='terkonfirmasi'
       and psychologist_id in (select id from psychologists where user_id=$2) returning id)
     update payments set status='perlu_refund' where booking_id in (select id from b)`,
    [b.id, user.id],
  );
  redirect(`/sesi/${b.id}?batal=1`);
}

export async function saveSchedule(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireRole("psikolog");
  const psy = await psychologistByUser(user.id);
  const slots = f.getAll("slot").map(String).filter((s) => /^[0-6]-([01]?\d|2[0-3])$/.test(s)).map((s) => s.split("-").map(Number));
  await q(
    `with gone as (delete from availability where psychologist_id=$1
       and (weekday, hour) not in (select * from unnest($2::int[], $3::int[])))
     insert into availability select $1, d, h from unnest($2::int[], $3::int[]) as t(d,h) on conflict do nothing`,
    [psy.id, slots.map((s) => s[0]), slots.map((s) => s[1])],
  );
  revalidatePath("/jadwal");
  return { ok: "Jadwal praktik tersimpan. Sesi yang sudah dipesan tidak berubah." };
}

// ---------- Admin ----------

/** Isian profil yang sama untuk menambah dan mengubah psikolog. */
function readProfile(f: FormData) {
  const p = {
    name: text(f, "name", 100),
    license: text(f, "license", 100),
    education: list(text(f, "education", 1000)),
    years: Number(f.get("years")),
    shortBio: text(f, "short_bio", 1000).replace(/\s+/g, " "),
    bio: text(f, "bio", 2000),
    approach: text(f, "approach", 500),
    expertise: list(text(f, "expertise", 500)),
    services: f.getAll("services").map(String).filter((s) => SERVICES.some((x) => x.id === s)),
    modes: f.getAll("modes").map(String).filter((m) => ["online", "offline"].includes(m)),
    address: text(f, "address", 300),
    price: Number(f.get("price")),
  };
  const error = p.name.length < 2 ? "Isi nama psikolog."
    : p.shortBio.length > SHORT_BIO_MAX ? `Deskripsi singkat maksimal ${SHORT_BIO_MAX} karakter.`
    : !Number.isInteger(p.price) || p.price < 0 || p.price > 100_000_000 ? "Tarif harus angka 0 atau lebih."
    : !Number.isInteger(p.years) || p.years < 0 || p.years > 70 ? "Lama pengalaman belum benar."
    : !p.services.length || !p.modes.length ? "Pilih minimal satu layanan dan satu cara konseling."
    : p.modes.includes("offline") && !p.address ? "Isi alamat praktik, karena psikolog ini menerima sesi tatap muka."
    : undefined;
  return { p, error };
}

export async function addPsychologist(_: FormState, f: FormData): Promise<FormState> {
  await requireRole("admin");
  const { p, error } = readProfile(f);
  const email = text(f, "email").toLowerCase();
  const password = String(f.get("password") ?? "");
  if (error) return { error };
  if (!EMAIL.test(email)) return { error: "Alamat email belum benar." };
  if (password.length < 8 || password.length > 200) return { error: "Kata sandi awal minimal 8 karakter." };
  if (!p.license) return { error: "Isi nomor izin praktik yang sudah Anda periksa." };
  const { photo, error: photoError } = await readPhoto(f.get("photo"));
  if (photoError) return { error: photoError };

  const base = p.name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "psikolog";
  const slug = `${base}-${randomBytes(2).toString("hex")}`;
  // Satu pernyataan, jadi akun, profil, dan foto tersimpan semua atau tidak sama sekali.
  const [added] = await q<{ id: string }>(
    `with u as (insert into users (name, email, phone, role, password_hash) values ($1,$2,'','psikolog',$3)
       on conflict (email) do nothing returning id),
     p as (insert into psychologists (user_id, slug, license, education, experience_years, short_bio, bio, approach, expertise, services, modes, address, price)
       select id,$4,$5,$6::text[],$7::int,$8,$9,$10,$11::text[],$12::text[],$13::text[],$14,$15::int from u returning id),
     f as (insert into psychologist_photos (psychologist_id, mime, data) select id, $16::text, $17::bytea from p where $16::text is not null)
     select id from p`,
    [p.name, email, await hashPassword(password), slug, p.license, p.education, p.years, p.shortBio, p.bio, p.approach,
      p.expertise, p.services, p.modes, p.address, p.price, photo?.mime ?? null, photo?.data ?? null],
  );
  if (!added) return { error: "Email ini sudah dipakai akun lain." };
  revalidatePath("/admin");
  redirect(`/admin/psikolog/${added.id}?baru=1`);
}

export async function updatePsychologist(_: FormState, f: FormData): Promise<FormState> {
  await requireRole("admin");
  const old = await psychologistForAdmin(text(f, "id"));
  const { p, error } = readProfile(f);
  if (error) return { error };
  if (!p.license && !old.is_sample) return { error: "Isi nomor izin praktik yang sudah Anda periksa." };
  const { photo, error: photoError } = await readPhoto(f.get("photo"));
  if (photoError) return { error: photoError };
  const removePhoto = !photo && f.get("remove_photo") === "on";

  await q(
    `with u as (update users set name=$2 where id=$3),
     f as (insert into psychologist_photos (psychologist_id, mime, data) select $1::uuid, $14::text, $15::bytea where $14::text is not null
       on conflict (psychologist_id) do update set mime=excluded.mime, data=excluded.data, version=excluded.version, updated_at=now()),
     d as (delete from psychologist_photos where psychologist_id=$1::uuid and $16::boolean)
     update psychologists set license=$4, education=$5::text[], experience_years=$6::int, short_bio=$7, bio=$8, approach=$9,
       expertise=$10::text[], services=$11::text[], modes=$12::text[], address=$13, price=$17::int where id=$1::uuid`,
    [old.id, p.name, old.user_id, p.license, p.education, p.years, p.shortBio, p.bio, p.approach, p.expertise, p.services,
      p.modes, p.address, photo?.mime ?? null, photo?.data ?? null, removePhoto, p.price],
  );
  revalidatePath("/admin", "layout");
  return { ok: photo ? "Profil dan foto baru tersimpan." : removePhoto ? "Profil tersimpan dan foto dihapus." : "Profil tersimpan." };
}
export async function toggleActive(f: FormData) {
  await requireRole("admin");
  await q("update psychologists set active = not active where id=$1", [text(f, "id")]);
  revalidatePath("/admin");
}

export async function markRefunded(f: FormData) {
  await requireRole("admin");
  await q("update payments set status='refund' where booking_id=$1 and status='perlu_refund'", [text(f, "id")]);
  revalidatePath("/admin");
}
