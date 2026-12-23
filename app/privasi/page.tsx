import type { Metadata } from "next";
import { PRIVACY_VERSION, SITE } from "@/lib/config";
import { tanggal } from "@/lib/format";

export const metadata: Metadata = { title: "Kebijakan privasi" };

export default function Page() {
  return (
    <article className="page narrow prose">
      <h1>Kebijakan privasi</h1>
      <p className="notice">Naskah awal, berlaku mulai {tanggal(PRIVACY_VERSION)}. Pengelola perlu meninjaunya bersama ahli hukum sebelum layanan dibuka.</p>
      <h2>Data yang kami simpan</h2>
      <p>Nama, email, nomor telepon, jadwal, dan catatan pembayaran. Untuk konseling, kami juga menyimpan keluhan awal, isi chat, catatan psikolog, ringkasan sesi, dan penilaian Anda. Data tentang kesehatan termasuk data pribadi yang bersifat spesifik menurut Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.</p>
      <h2>Untuk apa data dipakai</h2>
      <p>Menjalankan sesi konseling, mengatur jadwal, memproses pembayaran, dan memenuhi kewajiban hukum. Kami tidak menjual data Anda.</p>
      <h2>Identitas Anda disamarkan dari psikolog</h2>
      <p>Psikolog mengenali Anda lewat kode acak, misalnya Klien 7F3A92B1. Nama, email, nomor telepon, dan nomor referensi pembayaran Anda tidak ditampilkan atau dikirim ke psikolog. Kode yang sama dipakai di semua sesi Anda supaya psikolog bisa mengikuti perkembangan Anda.</p>
      <p>Ini bukan anonimitas penuh. Kami tetap menyimpan data akun dan kontak untuk login, pemesanan, dan pengembalian dana, sehingga pengelola dapat mengaitkan kode dengan akun Anda. Penyedia pembayaran juga dapat mengenali Anda dari transaksi.</p>
      <p>Nama lengkap akun, alamat email, dan nomor HP yang Anda tulis di keluhan, chat, atau komentar disamarkan otomatis sebelum dilihat psikolog. Penyamaran ini tidak menangkap semua hal, misalnya nama panggilan, akun media sosial, atau nama tempat kerja. Wajah dan suara Anda juga bisa dikenali saat video call atau tatap muka.</p>
      <h2>Siapa yang bisa melihat</h2>
      <p>Keluhan, chat, dan ringkasan ditampilkan kepada Anda dan psikolog Anda. Catatan asesmen hanya ditampilkan kepada psikolog. Admin melihat nama, email, dan data pembayaran Anda hanya saat ada dana yang perlu dikembalikan, dan halaman admin tidak menampilkan isi konseling. Pengelola teknis database bisa memiliki akses ke data tersimpan dan wajib menjaga kerahasiaannya.</p>
      <h2>Video call</h2>
      <p>Gambar dan suara dikirim terenkripsi antara browser Anda dan psikolog. Website tidak merekam sesi. {process.env.TURN_URL ? "Sambungan Anda lewat server perantara, sehingga alamat IP Anda tidak dikirim ke psikolog." : "Sambungan ini dapat memperlihatkan alamat IP satu sama lain secara teknis."} Anda bisa masuk dengan kamera mati.</p>
      <h2>Batas kerahasiaan</h2>
      <p>Psikolog dapat membuka informasi seperlunya bila ada risiko serius terhadap keselamatan Anda atau orang lain, atau bila diwajibkan hukum. Karena psikolog tidak memegang kontak Anda, dalam keadaan itu psikolog dapat meminta pengelola mencocokkan kode dengan akun Anda.</p>
      <h2>Hak Anda</h2>
      <p>Anda dapat meminta salinan, perbaikan, atau penghapusan data, dan menarik persetujuan. Hubungi <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
    </article>
  );
}
