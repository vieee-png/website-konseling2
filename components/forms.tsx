"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { createContext, startTransition, useActionState, useContext, useState, type ReactNode } from "react";
import type { FormState } from "@/lib/actions";
import * as actions from "@/lib/actions";
import { HOLD_MINUTES, PAYMENT_METHODS, SERVICES, serviceName, SESSION_MINUTES, SHORT_BIO_MAX } from "@/lib/config";
import type { Day, Psychologist } from "@/lib/data";
import { WEEKDAYS, jam, rupiah, tanggal } from "@/lib/format";
import { Icon } from "./icons";
import { PhotoField } from "./photo-field";
import { SlotFields } from "./slot-picker";

type Errors = Record<string, string>;
type Action = (state: FormState, f: FormData) => Promise<FormState>;

const Pending = createContext(false);
const FieldErrors = createContext<Errors>({});

const OFFLINE = "Server tidak bisa dihubungi, jadi data belum tentu tersimpan. Periksa koneksi, lalu coba lagi.";

/** Koneksi yang putus menjadi pesan di formulir, bukan halaman kesalahan yang menghapus isian. */
function useForm(action: Action, offline = OFFLINE) {
  return useActionState(async (state: FormState, f: FormData): Promise<FormState> => {
    try {
      return await action(state, f);
    } catch (e) {
      unstable_rethrow(e); // Perpindahan halaman setelah berhasil juga lewat sini.
      return { error: offline };
    }
  }, {});
}

type FormProps = { use: [FormState, (f: FormData) => void, boolean]; children: ReactNode; className?: string; check?: (f: FormData) => Errors; quiet?: boolean };

/** Formulir yang tidak mengosongkan isian saat server mengembalikan pesan kesalahan. */
function Form({ use, children, className = "stack", check, quiet }: FormProps) {
  const [state, action, pending] = use;
  const [errors, setErrors] = useState<Errors>({});
  return (
    <form className={className} noValidate={!!check} onChange={(e) => {
      // Pesan hilang begitu isiannya diperbaiki.
      if (check && Object.keys(errors).length) setErrors(check(new FormData(e.currentTarget)));
    }} onSubmit={(e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const data = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
      const found = check?.(data) ?? {};
      setErrors(found);
      const first = Object.keys(found)[0];
      if (first) return void form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      startTransition(() => action(data));
    }}>
      <Pending value={pending}><FieldErrors value={errors}>{children}</FieldErrors></Pending>
      {!check && !quiet && <Notice state={state} />}
    </form>
  );
}

function FieldError({ name }: { name: string }) {
  const message = useContext(FieldErrors)[name];
  return message ? <p className="field-error" id={`${name}-error`}>{message}</p> : null;
}

function Submit({ children, className = "btn", ...rest }: { children: ReactNode; className?: string; name?: string; value?: string }) {
  const pending = useContext(Pending);
  return <button className={className} disabled={pending} aria-busy={pending} {...rest}>{pending ? "Sebentar…" : children}</button>;
}

function Notice({ state }: { state: FormState }) {
  if (state.error) return <p className="notice bad" role="alert">{state.error}</p>;
  if (state.ok) return <p className="notice good" role="status">{state.ok}</p>;
  return null;
}

type FieldProps = { label: string; name: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>;
function Field({ label, hint, ...p }: FieldProps) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...p} aria-describedby={hint ? `${p.name}-hint` : undefined} />
      {hint && <small id={`${p.name}-hint`}>{hint}</small>}
    </label>
  );
}

function Area({ label, hint, ...p }: { label: string; name: string; hint?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const error = useContext(FieldErrors)[p.name];
  return (
    <div>
      <label className="field">
        <span>{label}</span>
        <textarea rows={4} {...p} aria-invalid={!!error} aria-describedby={`${error ? `${p.name}-error ` : ""}${hint ? `${p.name}-hint` : ""}` || undefined} />
        {hint && <small id={`${p.name}-hint`}>{hint}</small>}
      </label>
      <FieldError name={p.name} />
    </div>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const form = useForm(actions.register);
  return (
    <Form use={form}>
      <input type="hidden" name="next" value={next} />
      <Field label="Nama" name="name" autoComplete="name" required hint="Nama, email, dan nomor telepon tidak ditampilkan ke psikolog. Psikolog hanya melihat kode klien." />
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field label="Nomor telepon" name="phone" type="tel" autoComplete="tel" required placeholder="081234567890" />
      <Field label="Kata sandi" name="password" type="password" autoComplete="new-password" required minLength={8} hint="Minimal 8 karakter." />
      <label className="check">
        <input type="checkbox" name="consent" required />
        <span>Saya menyetujui <Link href="/privasi" target="_blank">kebijakan privasi</Link>, termasuk pemrosesan keluhan dan catatan konseling saya untuk keperluan layanan.</span>
      </label>
      <Submit className="btn wide">Buat akun</Submit>
      <p className="muted">Sudah punya akun? <Link href={`/masuk?next=${encodeURIComponent(next)}`}>Masuk</Link></p>
    </Form>
  );
}

export function LoginForm({ next, demo }: { next: string; demo: boolean }) {
  const form = useForm(actions.login);
  return (
    <>
      <Form use={form}>
        <input type="hidden" name="next" value={next} />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Kata sandi" name="password" type="password" autoComplete="current-password" required />
        <Submit className="btn wide">Masuk</Submit>
        <p className="muted">Belum punya akun? <Link href={`/daftar?next=${encodeURIComponent(next)}`}>Daftar</Link></p>
      </Form>
      {demo && (
        <div className="demo-box">
          <strong>Akun demo</strong>
          <p>klien@demo.test, ratna@demo.test (psikolog), admin@demo.test. {process.env.NODE_ENV === "development" ? "Kata sandinya tampil di terminal saat Anda menjalankan npm run dev." : "Minta kata sandinya kepada pengelola website."}</p>
        </div>
      )}
    </>
  );
}

type BookingProps = {
  slug: string; slot: string; services: string[]; modes: string[]; service: string; mode: string; address: string; price: number;
  back: string; who: ReactNode;
};

function checkBooking(f: FormData): Errors {
  const e: Errors = {};
  if (!f.get("service")) e.service = "Pilih layanan konseling.";
  if (!f.get("mode")) e.mode = "Pilih online atau tatap muka.";
  const n = String(f.get("complaint") ?? "").trim().length;
  if (n < 10) e.complaint = n ? "Tambahkan sedikit lagi, minimal 10 karakter." : "Tuliskan keluhan awal Anda, minimal satu kalimat.";
  if (!f.get("share")) e.share = "Centang persetujuan ini supaya psikolog bisa membaca keluhan awal Anda.";
  return e;
}

export function BookingForm(p: BookingProps) {
  const form = useForm(actions.createBooking, "Koneksi terputus, jadi kami belum bisa memastikan pesanan Anda. Buka Dashboard dulu untuk memeriksanya sebelum memesan lagi.");
  const [state] = form;
  const [service, setService] = useState(p.service);
  const [mode, setMode] = useState(p.mode);
  const [length, setLength] = useState(0);
  return (
    <Form use={form} className="booking-form" check={checkBooking}>
      <input type="hidden" name="slug" value={p.slug} />
      <input type="hidden" name="slot" value={p.slot} />
      <div className="card stack">
        <fieldset className="choices" aria-describedby="service-error">
          <legend>1. Layanan yang Anda butuhkan</legend>
          {p.services.map((s) => (
            <label key={s} className="choice"><input type="radio" name="service" value={s} checked={service === s} onChange={() => setService(s)} />
              <span>{serviceName(s)}<small>{SERVICES.find((x) => x.id === s)?.desc}</small></span></label>
          ))}
          <FieldError name="service" />
        </fieldset>
        <fieldset className="choices" aria-describedby="mode-error">
          <legend>2. Cara bertemu</legend>
          {p.modes.map((m) => (
            <label key={m} className="choice"><input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} />
              <Icon name={m === "online" ? "video" : "pin"} />
              <span>{m === "online" ? "Online" : "Tatap muka"}<small>{m === "online" ? "Video call di website ini, tanpa aplikasi tambahan." : p.address || "Alamat praktik ditanyakan lewat chat."}</small></span></label>
          ))}
          <FieldError name="mode" />
        </fieldset>
        <div>
          <Area label="3. Keluhan awal" name="complaint" maxLength={2000} rows={6} onChange={(e) => setLength(e.target.value.length)}
            hint="Apa yang sedang Anda rasakan, dan sejak kapan? Jangan tulis nama atau kontak Anda di sini." />
          <p className="count" aria-hidden="true">{length} dari 2000 karakter</p>
        </div>
        <div>
          <label className="check">
            <input type="checkbox" name="share" aria-describedby="share-error" />
            <span>Saya setuju keluhan awal ini dibagikan ke psikolog yang saya pilih. Psikolog melihat kode klien, bukan nama, email, atau nomor telepon saya.</span>
          </label>
          <FieldError name="share" />
        </div>
      </div>
      <section className="card order" aria-labelledby="ringkasan">
        <h2 id="ringkasan">Ringkasan pesanan</h2>
        {p.who}
        <ul className="meta">
          <li><Icon name="calendar" /><span><strong>{tanggal(p.slot)}</strong><br />{jam(p.slot)}, {SESSION_MINUTES} menit. <Link href={p.back}>Ganti jam</Link></span></li>
          <li><Icon name="note" />{service ? serviceName(service) : <span className="muted">Layanan belum dipilih</span>}</li>
          <li><Icon name={mode === "offline" ? "pin" : "video"} /><span>{mode === "online" ? "Online lewat video call" : mode === "offline" ? <>Tatap muka<br />{p.address}</> : <span className="muted">Cara bertemu belum dipilih</span>}</span></li>
        </ul>
        <p className="split total-row"><span>Total</span><strong className="total">{rupiah(p.price)}</strong></p>
        {state.error && (
          <div className="notice bad" role="alert"><p>{state.error}</p>{state.field === "slot" && <p><Link href={p.back}>Pilih jam lain</Link></p>}</div>
        )}
        <Submit className="btn accent wide">{p.price ? "Lanjut ke pembayaran" : "Pesan sesi"}</Submit>
        <p className="muted small-text">{p.price ? `Pesanan baru terkonfirmasi setelah pembayaran berhasil. Jam ini ditahan ${HOLD_MINUTES} menit untuk Anda.` : "Sesi ini gratis dan langsung terkonfirmasi setelah dipesan."}</p>
      </section>
    </Form>
  );
}

export function PayForm({ id, price, demo }: { id: string; price: number; demo: boolean }) {
  const form = useForm(actions.pay, "Koneksi terputus, jadi kami belum bisa memastikan pembayaran Anda. Muat ulang halaman ini untuk melihat status terbaru sebelum mencoba lagi.");
  return (
    <Form use={form}>
      <input type="hidden" name="id" value={id} />
      <fieldset className="choices">
        <legend>Metode pembayaran</legend>
        {PAYMENT_METHODS.map((m, i) => (
          <label key={m} className="choice"><input type="radio" name="method" value={m} defaultChecked={i === 0} /><span>{m}</span></label>
        ))}
      </fieldset>
      {demo
        ? <p className="notice">Ini simulasi. Tidak ada uang yang ditagih.</p>
        : <p className="notice bad">Pembayaran online belum diaktifkan. Hubungkan payment gateway terlebih dahulu.</p>}
      {demo && <Submit className="btn wide">Bayar {rupiah(price)} (simulasi)</Submit>}
    </Form>
  );
}

export function RescheduleForm({ id, days }: { id: string; days: Day[] }) {
  const form = useForm(actions.reschedule);
  const [slot, setSlot] = useState("");
  if (!days.length) return <p className="notice">Belum ada jam kosong lain dalam 14 hari ke depan.</p>;
  return (
    <Form use={form} className="stack picker">
      <input type="hidden" name="id" value={id} />
      <SlotFields days={days} value={slot} onPick={setSlot} />
      <p role="status">{slot ? <>Jadwal baru: <strong>{tanggal(slot)}, {jam(slot)}</strong></> : "Pilih jam baru. Jadwal lama tetap berlaku sampai Anda menyimpan."}</p>
      {slot && <div><Submit>Simpan jadwal baru</Submit></div>}
    </Form>
  );
}

export function EvaluationForm({ id }: { id: string }) {
  const form = useForm(actions.evaluate);
  return (
    <Form use={form}>
      <input type="hidden" name="id" value={id} />
      <fieldset className="choices rating">
        <legend>Seberapa puas Anda dengan sesi ini?</legend>
        {["Tidak puas", "Kurang puas", "Cukup", "Puas", "Sangat puas"].map((t, i) => (
          <label key={t} className="choice"><input type="radio" name="rating" value={i + 1} required /><span><span className="pick-stars" aria-hidden="true">{"★".repeat(i + 1)}</span>{t}<small>{i + 1} dari 5</small></span></label>
        ))}
      </fieldset>
      <Area label="Komentar (opsional)" name="comment" maxLength={1000} rows={3} hint="Komentar hanya dibaca psikolog Anda, dengan kode klien. Nilai masuk ke rata-rata di profil." />
      <Submit>Kirim penilaian</Submit>
    </Form>
  );
}

export function NotesForm(p: { id: string; done: boolean; privateNotes: string; summary: string; recommendation: string; followUp: string }) {
  const form = useForm(actions.saveNotes);
  return (
    <Form use={form}>
      <input type="hidden" name="id" value={p.id} />
      <Area label="Catatan asesmen (hanya untuk Anda)" name="private_notes" defaultValue={p.privateNotes} rows={5} hint="Klien tidak pernah melihat bagian ini." />
      <Area label="Ringkasan untuk klien" name="summary" defaultValue={p.summary} rows={4} />
      <Area label="Rekomendasi tindak lanjut" name="recommendation" defaultValue={p.recommendation} rows={3} />
      <Field label="Saran tanggal sesi berikutnya (opsional)" name="follow_up" type="date" defaultValue={p.followUp} />
      <div className="row">
        {!p.done && <Submit name="intent" value="selesai">Selesaikan dan bagikan ke klien</Submit>}
        <Submit name="intent" value="simpan" className={p.done ? "btn" : "btn ghost"}>{p.done ? "Simpan perubahan" : "Simpan draf"}</Submit>
      </div>
    </Form>
  );
}

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const HOURS = Array.from({ length: 14 }, (_, i) => i + 8);

export function ScheduleForm({ slots }: { slots: string[] }) {
  const form = useForm(actions.saveSchedule);
  const [on, setOn] = useState(() => new Set(slots));
  const count = (d: number) => HOURS.filter((h) => on.has(`${d}-${h}`)).length;
  const change = (keys: string[], add: boolean) => setOn((old) => {
    const next = new Set(old);
    for (const k of keys) if (add) next.add(k); else next.delete(k);
    return next;
  });
  return (
    <Form use={form} quiet>
      <div className="week">
        {ORDER.map((d) => (
          <fieldset key={d} className="card">
            <legend>{WEEKDAYS[d]}</legend>
            <p className="split"><span className="muted">{count(d) ? `${count(d)} jam dibuka` : "Libur"}</span>
              {count(d) > 0 && <button type="button" className="link" onClick={() => change(HOURS.map((h) => `${d}-${h}`), false)} aria-label={`Kosongkan hari ${WEEKDAYS[d]}`}>Kosongkan</button>}</p>
            <div className="hours">
              {HOURS.map((h) => {
                const key = `${d}-${h}`;
                return <label key={h} className="hour"><input type="checkbox" name="slot" value={key} checked={on.has(key)} onChange={(e) => change([key], e.target.checked)} aria-label={`${WEEKDAYS[d]} pukul ${h}.00`} /><span>{String(h).padStart(2, "0")}.00</span></label>;
              })}
            </div>
          </fieldset>
        ))}
      </div>
      {/* Jam di luar pukul 8 sampai 21 tidak punya tombol, jadi dikirim lagi apa adanya. */}
      {slots.filter((s) => !HOURS.includes(Number(s.split("-")[1]))).map((s) => <input key={s} type="hidden" name="slot" value={s} />)}
      <div className="save-bar"><p><strong>{on.size} jam</strong> praktik per minggu</p><Notice state={form[0]} /><Submit>Simpan jadwal</Submit></div>
    </Form>
  );
}

type ProfileValues = Pick<Psychologist, "id" | "name" | "license" | "education" | "experience_years" | "short_bio" | "bio" | "approach" | "expertise" | "services" | "modes" | "address" | "price" | "photo" | "is_sample">;

/** Tanpa `p` untuk menambah psikolog, dengan `p` untuk mengubah profil yang sudah ada. */
export function PsychologistForm({ p }: { p?: ProfileValues }) {
  const form = useForm(p ? actions.updatePsychologist : actions.addPsychologist);
  const [short, setShort] = useState(p?.short_bio.length ?? 0);
  const [offline, setOffline] = useState(p?.modes.includes("offline") ?? false);
  return (
    <Form use={form}>
      {p && <input type="hidden" name="id" value={p.id} />}
      <fieldset className="card stack"><legend>Foto dan perkenalan</legend>
        <PhotoField key={p?.photo ?? "kosong"} name={p?.name ?? ""} current={p?.photo} />
        <Field label="Nama" name="name" defaultValue={p?.name} required minLength={2} maxLength={100} />
        <div>
          <Field label="Deskripsi singkat" name="short_bio" defaultValue={p?.short_bio} maxLength={SHORT_BIO_MAX} onChange={(e) => setShort(e.target.value.length)}
            hint="Satu kalimat untuk kartu di daftar psikolog. Bila kosong, kartu memakai awal dari teks Tentang psikolog." />
          <p className="count" aria-hidden="true">{short} dari {SHORT_BIO_MAX} karakter</p>
        </div>
        <Area label="Tentang psikolog" name="bio" rows={5} defaultValue={p?.bio} maxLength={2000} hint="Tampil di halaman profil." />
      </fieldset>
      <fieldset className="card stack"><legend>Latar belakang</legend>
        <div className="two">
          <Field label="Nomor izin praktik" name="license" defaultValue={p?.license} required={!p?.is_sample} maxLength={100} hint={p?.is_sample ? "Boleh kosong karena ini profil contoh." : "Periksa keasliannya sebelum menyimpan."} />
          <Field label="Pengalaman (tahun)" name="years" type="number" min={0} max={70} defaultValue={p?.experience_years} required />
        </div>
        <Area label="Pendidikan" name="education" rows={2} defaultValue={p?.education.join("\n")} hint="Satu gelar per baris." />
        <Field label="Bidang keahlian" name="expertise" defaultValue={p?.expertise.join(", ")} hint="Pisahkan dengan koma. Contoh: Kecemasan, Duka." />
        <Field label="Pendekatan" name="approach" defaultValue={p?.approach} maxLength={500} />
      </fieldset>
      <fieldset className="card stack"><legend>Layanan dan tarif</legend>
        <fieldset className="choices">
          <legend>Layanan</legend>
          {SERVICES.map((s) => <label key={s.id} className="choice"><input type="checkbox" name="services" value={s.id} defaultChecked={p?.services.includes(s.id)} /><span>{s.name}</span></label>)}
        </fieldset>
        <fieldset className="choices">
          <legend>Cara konseling</legend>
          <label className="choice"><input type="checkbox" name="modes" value="online" defaultChecked={p ? p.modes.includes("online") : true} /><span>Online</span></label>
          <label className="choice"><input type="checkbox" name="modes" value="offline" checked={offline} onChange={(e) => setOffline(e.target.checked)} /><span>Tatap muka</span></label>
        </fieldset>
        <div className="two">
          <Field label="Alamat praktik" name="address" defaultValue={p?.address} required={offline} maxLength={300} hint={offline ? "Wajib diisi untuk sesi tatap muka." : "Hanya perlu untuk sesi tatap muka."} />
          <Field label="Tarif per sesi (Rp)" name="price" type="number" min={0} defaultValue={p?.price} required hint="Isi 0 untuk sesi gratis. Pesanan yang sudah ada tidak berubah." />
        </div>
      </fieldset>
      {!p && (
        <fieldset className="card stack"><legend>Akun untuk masuk</legend>
          <div className="two">
            <Field label="Email untuk masuk" name="email" type="email" autoComplete="off" required />
            <Field label="Kata sandi awal" name="password" type="password" autoComplete="new-password" required minLength={8} hint="Minimal 8 karakter." />
          </div>
        </fieldset>
      )}
      <div><Submit>{p ? "Simpan profil" : "Tambah psikolog"}</Submit></div>
    </Form>
  );
}
