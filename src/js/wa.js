/* Pengingat WhatsApp (tautan wa.me) dan catatan siapa yang sudah dikirimi */
import { rp, esc, normalWA, namaPeriode, geser, storage, tgl, hariIni } from "./util.js";
import { P, state, periode, bulanTunggak, selisihTempo } from "./core.js";
import { ik } from "./ui.js";

const kunci = p => `spp_wa_${p}`;
export const daftarTerkirim = (p = periode()) => { try { return JSON.parse(storage.get(kunci(p)) || "[]"); } catch { return []; } };
export const sudahTerkirim = (nis, p = periode()) => daftarTerkirim(p).includes(nis);
export const tandaiTerkirim = (nis, p = periode()) => { const d = daftarTerkirim(p); if (!d.includes(nis)) storage.set(kunci(p), JSON.stringify([...d, nis])); };
export const resetTerkirim = (p = periode()) => storage.del(kunci(p));

/* ---------- Template pesan (bisa diubah di Pengaturan) ---------- */
export const PENANDA = [
  ["{wali}", "Nama wali"], ["{nama}", "Nama santri"], ["{nis}", "NIS"], ["{kelas}", "Jenjang dan kelas"], ["{bulan}", "Bulan tagihan"], ["{jumlah}", "Sisa tagihan"],
  ["{status}", "Sisa atau penuh"], ["{tempo}", "Tanggal jatuh tempo"], ["{hari}", "Hari menuju jatuh tempo"], ["{tunggakan_lain}", "Kalimat tunggakan bulan lalu"],
  ["{rekening}", "Kalimat nomor rekening"], ["{pondok}", "Nama pondok"], ["{bendahara}", "Nama bendahara"]
];
export const PENANDA_BIAYA = [["{biaya}", "Nama biaya"]];
export const PENANDA_KWITANSI = [["{untuk}", "Pembayaran untuk"], ["{tanggal}", "Tanggal bayar"], ["{metode}", "Metode"], ["{id}", "No. kwitansi"], ["{sisa}", "Keterangan sisa tagihan"]];
const SALAM = "Assalamu'alaikum warahmatullahi wabarakatuh.";
const PENUTUP = "Apabila sudah membayar, mohon abaikan pesan ini atau kirimkan bukti pembayarannya. Jazakumullahu khairan.\n\nWassalamu'alaikum warahmatullahi wabarakatuh.\nBendahara {pondok}";
export const TPL_BAWAAN = {
  tunggak: `${SALAM}\n\nYth. {wali},\nSemoga Bapak/Ibu sekeluarga selalu dalam lindungan Allah SWT.\n\nKami informasikan bahwa SPP ananda *{nama}* (NIS {nis}, {kelas}) untuk bulan *{bulan}* sebesar *{jumlah}*{status} belum kami terima. Jatuh tempo: {tempo}.{tunggakan_lain}{rekening}\n\n${PENUTUP}`,
  sebelum: `${SALAM}\n\nYth. {wali},\nSemoga Bapak/Ibu sekeluarga dalam keadaan sehat dan dimudahkan rezekinya.\n\nKami mengingatkan dengan hormat bahwa SPP ananda *{nama}* (NIS {nis}, {kelas}) untuk bulan *{bulan}* sebesar *{jumlah}*{status} akan jatuh tempo pada {tempo} ({hari}).{tunggakan_lain}{rekening}\n\n${PENUTUP}`,
  biaya: `${SALAM}\n\nYth. {wali},\nKami informasikan bahwa biaya *{biaya}* ananda *{nama}* (NIS {nis}, {kelas}) sebesar *{jumlah}*{status} belum kami terima.{rekening}\n\n${PENUTUP}`,
  kwitansi: `${SALAM}\n\nYth. {wali},\nTerima kasih. Pembayaran {untuk} ananda *{nama}* ({kelas}) sebesar *{jumlah}* telah kami terima pada {tanggal} melalui {metode}. {sisa}\n\nNo. kwitansi: {id}\nKwitansi terlampir pada pesan ini.\n\nJazakumullahu khairan.\nBendahara {pondok}`
};
const KUNCI_TPL = { tunggak: "tplTunggak", sebelum: "tplSebelum", biaya: "tplBiaya", kwitansi: "tplKwitansi" };
export const templat = jenis => (P()[KUNCI_TPL[jenis]] || "").trim() || TPL_BAWAAN[jenis];
export const isiTemplat = (tpl, v) => tpl.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m);
const kalimatHari = n => n > 1 ? `${n} hari lagi` : n === 1 ? "besok" : n === 0 ? "hari ini" : `terlambat ${-n} hari`;

/** "sebelum" bila belum lewat jatuh tempo periode itu, selain itu "tunggak" */
export const jenisOtomatis = p => selisihTempo(p) >= 0 ? "sebelum" : "tunggak";

function varWA(r, p) {
  const k = P(), lain = bulanTunggak(r.s, geser(p, -1)), n = selisihTempo(p);
  return {
    wali: r.s.wali, nama: r.s.nama, nis: r.s.nis, kelas: `${r.s.jenjang} ${r.s.kelas}`, bulan: namaPeriode(p), jumlah: rp(r.sisa), status: r.bayar ? " (sisa pembayaran)" : "",
    tempo: `tanggal ${k.jatuhTempo} ${namaPeriode(p)}`, hari: kalimatHari(n), pondok: k.nama, bendahara: k.bendahara || k.nama,
    tunggakan_lain: lain.length ? `\n\nTercatat juga tunggakan bulan sebelumnya (${lain.map(x => namaPeriode(x.p)).join(", ")}) sebesar ${rp(lain.reduce((a, x) => a + x.sisa, 0))}.` : "",
    rekening: k.rekeningBSI ? `\n\nPembayaran dapat ditransfer ke: ${k.rekeningBSI}` : ""
  };
}
const varBiaya = r => { const k = P(); return { wali: r.s.wali, nama: r.s.nama, nis: r.s.nis, kelas: `${r.s.jenjang} ${r.s.kelas}`, biaya: r.b.judul, jumlah: rp(r.sisa), status: r.bayar ? " (sisa pembayaran)" : "", pondok: k.nama, bendahara: k.bendahara || k.nama, rekening: k.rekeningBSI ? `\n\nPembayaran dapat ditransfer ke: ${k.rekeningBSI}` : "" }; };
const varKwitansi = t => { const k = P(); return { wali: t.wali, nama: t.nama, nis: t.nis, kelas: t.kelas, untuk: t.jenis === "lain" ? (t.label || "biaya lain") : `SPP ${namaPeriode(t.periode)}`, jumlah: rp(t.jumlah), tanggal: tgl(t.tanggal), metode: t.metode, id: t.id, sisa: t.sisaSetelah > 0 ? `Sisa tagihan: ${rp(t.sisaSetelah)}.` : "Status: LUNAS.", pondok: k.nama, bendahara: k.bendahara || k.nama }; };
export const pesanWA = (r, p, jenis = jenisOtomatis(p)) => isiTemplat(templat(jenis), varWA(r, p));
export const pesanWABiaya = r => isiTemplat(templat("biaya"), varBiaya(r));
export const pesanKwitansi = t => isiTemplat(templat("kwitansi"), varKwitansi(t));
/** Contoh pesan untuk pratinjau template di Pengaturan (tpl = isi template yang sedang diedit) */
export function contohWA(jenis, tpl = templat(jenis)) {
  const s = state.santri[0] || { nama: "Ahmad Fauzan", nis: "2026001", jenjang: "SMP", kelas: "VII A", wali: "Bapak Abdullah", wa: "6281234567890", mulai: periode() };
  const r = { s, sisa: 750000, bayar: 0, b: { judul: "Seragam" } }, p = periode();
  if (jenis === "biaya") return isiTemplat(tpl, varBiaya(r));
  if (jenis === "kwitansi") return isiTemplat(tpl, varKwitansi({ wali: s.wali, nama: s.nama, nis: s.nis, kelas: `${s.jenjang} ${s.kelas}`, jenis: "spp", periode: p, jumlah: 750000, tanggal: hariIni(), metode: "Tunai", id: "TRX-CONTOH", sisaSetelah: 0 }));
  return isiTemplat(tpl, varWA(r, p));
}
export const urlWA = (wa, pesan) => `https://wa.me/${wa}?text=${encodeURIComponent(pesan)}`;

/** Tombol "Kirim Pengingat WA" untuk SPP (nis dipakai untuk menandai sudah dikirim) */
export function tautanWA(r, p, jenis, terkirim = false) {
  const wa = normalWA(r.s.wa);
  return wa ? `<a class="btn btn-wa ${terkirim ? "terkirim" : ""}" data-wa="${esc(r.s.nis)}" href="${esc(urlWA(wa, pesanWA(r, p, jenis)))}" target="_blank" rel="noopener noreferrer" aria-label="Kirim pesan WhatsApp ke ${esc(r.s.wali)}">${terkirim ? ik("check") + "Terkirim" : ik("wa") + "WhatsApp"}</a>`
    : `<span class="badge off">Nomor WA tidak valid</span>`;
}
export function tautanWABiaya(r) {
  const wa = normalWA(r.s.wa);
  return wa ? `<a class="btn btn-wa" href="${esc(urlWA(wa, pesanWABiaya(r)))}" target="_blank" rel="noopener noreferrer" title="Kirim pengingat WhatsApp" aria-label="Kirim pengingat WA ke ${esc(r.s.wali)}">${ik("wa")}</a>` : "";
}
