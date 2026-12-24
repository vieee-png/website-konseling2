"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const MAX_TIMER = 2_000_000_000;

function sisa(ms: number) {
  const s = Math.ceil(ms / 1000);
  const [d, h, m] = [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60)];
  if (d) return `${d} hari ${h} jam`;
  if (h) return `${h} jam ${m} menit`;
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Hitung mundur dari sisa waktu yang dihitung server, jadi jam HP yang salah tidak berpengaruh.
 * Saat habis, halaman mengambil status terbaru dari server.
 */
export function Countdown({ ms }: { ms: number }) {
  const router = useRouter();
  const [left, setLeft] = useState(ms);

  useEffect(() => {
    const end = Date.now() + ms;
    const tick = setInterval(() => setLeft(Math.max(0, end - Date.now())), 1000);
    const done = ms < MAX_TIMER ? setTimeout(() => router.refresh(), ms + 1500) : undefined;
    return () => { clearInterval(tick); clearTimeout(done); };
  }, [ms, router]);

  return <strong className="countdown" role="timer">{sisa(left)}</strong>;
}
