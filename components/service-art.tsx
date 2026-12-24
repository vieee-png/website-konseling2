import type { ReactNode } from "react";

// Ilustrasi layanan, digambar sendiri dengan gaya yang sama seperti pohon di beranda.
// Sosoknya sengaja tanpa raut wajah, supaya tidak menggambarkan klien sebagai orang yang menderita.

const SKIN = ["#e0a878", "#c98a5c", "#a86b43"];

type FigureProps = { x: number; y: number; s?: number; body: string; hair: string; skin?: number; look?: "pendek" | "panjang" | "hijab" };

/** Titik x,y adalah tengah bagian bawah badan. */
function Figure({ x, y, s = 1, body, hair, skin = 0, look = "pendek" }: FigureProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {look === "panjang" && <path d="M-17-62a17 17 0 0 1 34 0v26q-17 8-34 0z" fill={hair} />}
      <path d="M-29 0C-30-34-20-46 0-46S30-34 29 0z" fill={body} />
      {look === "hijab" ? (
        <><path d="M-18-62a18 19 0 0 1 36 0c0 12 3 20 7 27q-25 13-50 0c4-7 7-15 7-27z" fill={hair} /><ellipse cx="0" cy="-61" rx="11" ry="13" fill={SKIN[skin]} /></>
      ) : (
        <><path d="M-6-54h12v11q-6 5-12 0z" fill={SKIN[skin]} /><circle cy="-62" r="14.500" fill={SKIN[skin]} /><path d="M-16-62a16 16 0 0 1 32 0c-5-7-11-7-17-8-5 1-11 2-15 8z" fill={hair} /></>
      )}
    </g>
  );
}

const Leafy = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0-14C-16-20-20-36-16-48-4-42 2-30 0-14z" fill="#2f8a63" /><path d="M0-14C16-18 24-30 22-44 8-40 0-30 0-14z" fill="#58ad7c" /><path d="M0-14C-5-30-3-46 4-58 10-44 8-28 0-14z" fill="#1f6b4f" />
    <path d="M-13-16h26l-4 16H-9z" fill="#c8401c" />
  </g>
);

const SCENES: Record<string, ReactNode> = {
  individu: (
    <>
      <rect width="320" height="176" fill="#ffdf9b" />
      <circle cx="238" cy="54" r="26" fill="#fff6dc" />
      <path d="M0 122Q80 92 170 112T320 104V176H0z" fill="#8fc09a" /><path d="M0 146Q160 126 320 146V176H0z" fill="#4e9a70" />
      <path d="M112 84q0-24 24-24h32q24 0 24 24v70h-80z" fill="#e5532d" />
      <Figure x={152} y={146} s={0.98} body="#f2f0e6" hair="#3a2418" look="panjang" />
      <path d="M98 116q0-9 10-9t10 9v14h68v-14q0-9 10-9t10 9v33q0 7-7 7h-94q-7 0-7-7z" fill="#ff7a4d" />
      <path d="M108 156l-3 9M196 156l3 9" stroke="#4a2a1c" strokeWidth="5" strokeLinecap="round" />
      <path d="M234 134h8v30h-8z" fill="#4a2a1c" /><ellipse cx="238" cy="133" rx="25" ry="5" fill="#a4673f" />
      <path d="M229 118h16v9q0 5-5 5h-6q-5 0-5-5z" fill="#fff" /><path d="M245 121q7 0 6 4t-7 4" fill="none" stroke="#fff" strokeWidth="2.500" />
      <Leafy x={62} y={164} s={1.15} />
    </>
  ),
  keluarga: (
    <>
      <rect width="320" height="176" fill="#cfe8d7" />
      <path d="M0 132Q90 108 180 126T320 120V176H0z" fill="#8fc09a" /><path d="M0 152Q160 136 320 152V176H0z" fill="#4e9a70" />
      <path d="M157 50h6v70h-6z" fill="#6b3f2a" />
      <path d="M50 76C54 34 100 12 160 12s106 22 110 64q-18-12-36 0-18-12-37 0-18-12-37 0-18-12-37 0-18-12-37 0-18-12-36 0z" fill="#14523f" />
      <path d="M160 12c-24 14-36 36-37 64q18-12 37 0 19-12 37 0c-1-28-13-50-37-64z" fill="#2f8a63" />
      <Figure x={114} y={160} s={1.02} body="#c8401c" hair="#3a2418" skin={1} />
      <Figure x={208} y={160} s={0.98} body="#f2f0e6" hair="#e6a52e" look="hijab" />
      <Figure x={161} y={162} s={0.68} body="#ffc85c" hair="#3a2418" skin={0} />
    </>
  ),
  hubungan: (
    <>
      <rect width="320" height="176" fill="#ffd3c2" />
      <path d="M0 140Q160 120 320 140V176H0z" fill="#8fc09a" /><path d="M0 154Q160 142 320 154V176H0z" fill="#4e9a70" />
      <path d="M100 18h58q13 0 13 13v14q0 13-13 13h-34l-13 12v-12h-11q-13 0-13-13V31q0-13 13-13z" fill="#fff" />
      <path d="M166 32h54q13 0 13 13v12q0 13-13 13h-6v11l-13-11h-35q-13 0-13-13V45q0-13 13-13z" fill="#ffc85c" />
      <g fill="#14523f"><circle cx="108" cy="38" r="3.500" /><circle cx="121" cy="38" r="3.500" /><circle cx="134" cy="38" r="3.500" /></g>
      <path d="M176 47h36M176 57h22" stroke="#6b3f2a" strokeWidth="4" strokeLinecap="round" />
      <path d="M66 112h188v10H66zM66 128h188v9H66z" fill="#a4673f" />
      <Figure x={114} y={152} s={0.96} body="#14523f" hair="#3a2418" skin={2} />
      <Figure x={206} y={152} s={0.96} body="#e5532d" hair="#5b3420" look="panjang" />
      <path d="M58 148h204v10H58z" fill="#6b3f2a" /><path d="M78 158v12M242 158v12" stroke="#4a2a1c" strokeWidth="7" strokeLinecap="round" />
    </>
  ),
  akademik: (
    <>
      <rect width="320" height="176" fill="#cfe1f0" />
      <rect x="34" y="20" width="76" height="70" rx="6" fill="#fff" /><path d="M40 84V58q16-12 32 0t32-4v30z" fill="#8fc09a" /><circle cx="88" cy="38" r="9" fill="#ffc85c" /><path d="M72 20v70M34 54h76" stroke="#fff" strokeWidth="5" />
      <path d="M204 60l58 0 24 78H176z" fill="#ffe9b8" opacity=".75" />
      <Figure x={156} y={140} s={1.05} body="#2f8a63" hair="#14523f" look="hijab" skin={1} />
      <path d="M250 138V60l-20-22" fill="none" stroke="#12261f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d="M210 58q2-26 26-28l10 28z" fill="#c8401c" />
      <path d="M0 136h320v40H0z" fill="#a4673f" /><path d="M0 136h320v9H0z" fill="#6b3f2a" />
      <path d="M156 130q-20-13-42-6v-22q24-6 42 6 18-12 42-6v22q-22-7-42 6z" fill="#fff" /><path d="M156 108v22" stroke="#b9c9c0" strokeWidth="2.500" />
      <path d="M126 111q11-1 20 4M126 118q11-1 20 4M186 111q-11-1-20 4M186 118q-11-1-20 4" fill="none" stroke="#b9c9c0" strokeWidth="2.500" strokeLinecap="round" />
      <rect x="26" y="122" width="66" height="14" rx="3" fill="#14523f" /><rect x="32" y="109" width="56" height="13" rx="3" fill="#ffc85c" /><rect x="28" y="97" width="52" height="12" rx="3" fill="#e5532d" />
      <rect x="232" y="131" width="36" height="6" rx="3" fill="#12261f" />
    </>
  ),
  diri: (
    <>
      <rect width="320" height="176" fill="#ffe3a3" />
      <circle cx="246" cy="66" r="42" fill="#ffc85c" /><circle cx="246" cy="66" r="28" fill="#fff6dc" />
      <path d="M0 134Q90 126 170 108T320 82V176H0z" fill="#8fc09a" /><path d="M0 154Q120 146 200 132T320 114V176H0z" fill="#4e9a70" />
      <path d="M52 151v-14" stroke="#6b3f2a" strokeWidth="4" strokeLinecap="round" /><path d="M52 139c-11 0-15-7-15-13 9 0 15 5 15 13zM52 137c0-9 6-14 15-14 0 8-6 14-15 14z" fill="#2f8a63" />
      <path d="M124 146v-34" stroke="#6b3f2a" strokeWidth="5" strokeLinecap="round" /><path d="M124 128c-15 0-21-9-21-18 13 0 21 7 21 18zM124 120c0-13 8-20 22-20 0 12-9 20-22 20zM124 112c-8-8-8-20 0-30 8 10 8 22 0 30z" fill="#1f6b4f" />
      <path d="M214 132q5-22 3-46h12q0 24 5 44z" fill="#6b3f2a" /><path d="M176 74c-10-20 6-36 20-34 6-20 40-22 48-4 20-2 30 20 20 34 4 18-18 26-30 18-12 10-28 8-34 0-14 4-26-4-24-14z" fill="#14523f" /><circle cx="236" cy="54" r="18" fill="#2f8a63" /><circle cx="206" cy="62" r="11" fill="#1f6b4f" />
    </>
  ),
  bingung: (
    <>
      <rect width="320" height="176" fill="#e4f1e8" />
      <circle cx="80" cy="50" r="22" fill="#ffc85c" />
      <path d="M0 126Q100 100 190 120T320 110V176H0z" fill="#8fc09a" /><path d="M0 148Q160 128 320 148V176H0z" fill="#4e9a70" />
      <path d="M138 176q-8-18 14-26t10-22h12q8 16-4 26t10 22z" fill="#ffe9b8" />
      <path d="M205 40h9v112h-9z" fill="#6b3f2a" />
      <path d="M176 48h70l16 13-16 13h-70z" fill="#c8401c" /><path d="M244 84h-66l-16 12 16 12h66z" fill="#14523f" />
      <Leafy x={64} y={160} s={1.1} /><Leafy x={274} y={164} s={0.9} />
    </>
  ),
};

/** Hiasan di samping judul layanan. Judulnya sudah menjelaskan isi, jadi gambar ini dilewati pembaca layar. */
export const ServiceArt = ({ id }: { id: string }) => (
  <svg className="service-art" viewBox="0 0 320 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{SCENES[id] ?? SCENES.bingung}</svg>
);
