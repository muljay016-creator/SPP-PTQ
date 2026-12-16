/* State aplikasi dan semua perhitungan (tanpa DOM) */
import { storage, pad, geser, namaPeriode, netoTarif, hariIni } from "./util.js";

const CFG = window.SPP_CONFIG || {};
export const firebaseConfig = CFG.firebaseConfig || { apiKey: "ISI_API_KEY" };
export const FIREBASE_VERSION = CFG.firebaseVersion || "10.14.1";
export const VERSI_APP = "3.4.0";
const AWAL = { nama: "PTQ Imam Ath Thobari", alamat: "", kontak: "", kota: "", bendahara: "", pimpinan: "", rekeningBSI: "", jatuhTempo: 10, hariPengingat: 3, targetLancar: 90, tplTunggak: "", tplSebelum: "", tplBiaya: "", tplKwitansi: "", urlAplikasi: "", logo: "", stempel: "", ttd: "", ...(CFG.pengaturanAwal || {}) };

export const configTerisi = !String(firebaseConfig.apiKey).startsWith("ISI_");
export const state = {
  anim: true, mode: configTerisi ? (storage.get("spp_mode") || "firebase") : "demo",
  user: null, tab: "dashboard", santri: [], trx: [], biaya: [], pengeluaran: [], pengaturan: null,
  cari: "", statusBiaya: "belum", jenisPesan: "auto", pesan: "", cek: null,
  bulan: new Date().getMonth() + 1, tahun: new Date().getFullYear(), jenjang: "Semua", kelas: ""
};
const kunciCache = () => `spp_pengaturan_${state.mode}`;
try { state.pengaturan = JSON.parse(storage.get(kunciCache()) || "null"); } catch { state.pengaturan = null; }
export const P = () => ({ ...AWAL, ...(state.pengaturan || {}) });
export const simpanCachePengaturan = () => storage.set(kunciCache(), JSON.stringify(state.pengaturan || {}));

export const periode = () => `${state.tahun}-${pad(state.bulan)}`;
export const boleh = () => state.user?.role === "bendahara";
export const sah = () => state.trx.filter(t => t.status === "sah");
export const jenjangDari = nis => state.santri.find(s => s.nis === nis)?.jenjang;
export const sesuaiJenjang = s => (state.jenjang === "Semua" || s.jenjang === state.jenjang) && (!state.kelas || `${s.jenjang} ${s.kelas}` === state.kelas);

/* ---------- SPP ---------- */
export const ditagih = (s, p) => p >= s.mulai && (!s.keluar || p <= s.keluar);
const entriTarif = (s, p) => { const r = [...s.tarif].sort((a, b) => a.mulai.localeCompare(b.mulai)); return r.filter(x => x.mulai <= p).pop() || r[0]; };
export const rincian = (s, p) => netoTarif(entriTarif(s, p));
export const tarif = (s, p) => rincian(s, p).neto;
export const dibayar = (nis, kunci) => sah().filter(t => t.nis === nis && t.periode === kunci).reduce((a, t) => a + t.jumlah, 0);
export function baris(s, p) {
  const tagihan = tarif(s, p), bayar = dibayar(s.nis, p), sisa = Math.max(tagihan - bayar, 0);
  return { s, tagihan, bayar, sisa, status: sisa === 0 ? "Lunas" : bayar > 0 ? "Cicilan" : "Belum Bayar" };
}
export const barisPeriode = (p = periode()) => state.santri.filter(s => sesuaiJenjang(s) && ditagih(s, p))
  .map(s => baris(s, p)).sort((a, b) => a.s.kelas.localeCompare(b.s.kelas) || a.s.nama.localeCompare(b.s.nama));
export function bulanTunggak(s, sampai = periode()) {
  const out = [];
  for (let p = s.mulai; p <= sampai && ditagih(s, p); p = geser(p, 1)) { const b = baris(s, p); if (b.sisa) out.push({ p, sisa: b.sisa }); }
  return out;
}

/* ---------- Transaksi, biaya lain, kas ---------- */
export const labelTrx = t => t.jenis === "lain" ? (t.label || "Biaya lain") : `SPP ${namaPeriode(t.periode)}`;
export const kasBulan = (p, semua = false) => sah().filter(t => t.tanggal.startsWith(p) && (semua || ((state.jenjang === "Semua" || jenjangDari(t.nis) === state.jenjang) && (!state.kelas || state.santri.some(x => x.nis === t.nis && `${x.jenjang} ${x.kelas}` === state.kelas)))));
export const pengeluaranBulan = p => state.pengeluaran.filter(x => x.status !== "batal" && x.tanggal.startsWith(p));
export const jumlahkan = a => a.reduce((x, t) => x + t.jumlah, 0);

export function barisBiaya(b) {
  const bayar = dibayar(b.nis, b.id), sisa = Math.max(b.jumlah - bayar, 0);
  return { b, s: state.santri.find(x => x.nis === b.nis), bayar, sisa, status: sisa === 0 ? "Lunas" : bayar > 0 ? "Cicilan" : "Belum Bayar" };
}
export const daftarBiaya = () => state.biaya.filter(b => b.status !== "batal").map(barisBiaya)
  .filter(r => r.s && sesuaiJenjang(r.s)).sort((a, b) => a.b.judul.localeCompare(b.b.judul) || a.s.nama.localeCompare(b.s.nama));

export function ringkasan(p = periode(), penuh = true) {
  const rows = barisPeriode(p), kas = kasBulan(p), lunas = rows.filter(r => r.status === "Lunas").length, bi = daftarBiaya();
  return {
    rows, kas, aktif: rows.length, lunas,
    masuk: jumlahkan(kas), masukSpp: jumlahkan(kas.filter(t => t.jenis !== "lain")), masukLain: jumlahkan(kas.filter(t => t.jenis === "lain")),
    tagihan: rows.reduce((a, r) => a + r.tagihan, 0), terbayar: rows.reduce((a, r) => a + Math.min(r.bayar, r.tagihan), 0),
    sisa: rows.reduce((a, r) => a + r.sisa, 0),
    akumulasi: penuh ? state.santri.filter(sesuaiJenjang).reduce((a, s) => a + bulanTunggak(s, p).reduce((x, y) => x + y.sisa, 0), 0) : 0,
    persen: rows.length ? Math.round(lunas / rows.length * 100) : 0,
    biayaSisa: bi.reduce((a, r) => a + r.sisa, 0), biayaBelum: bi.filter(r => r.sisa).length,
    keluar: jumlahkan(pengeluaranBulan(p)), masukSemua: jumlahkan(kasBulan(p, true))
  };
}

/** Enam bulan terakhir (termasuk p) untuk sparkline dan perbandingan dengan bulan lalu */
export function deretKpi(p = periode()) {
  const bulan = [-5, -4, -3, -2, -1, 0].map(n => geser(p, n));
  const d = bulan.map(q => { const r = ringkasan(q, false); return { q, aktif: r.aktif, masuk: r.masuk, sisa: r.sisa, persen: r.persen, saldo: r.masukSemua - r.keluar }; });
  return { bulan, d };
}

/** Umur tunggakan SPP: berapa bulan tiap santri menunggak sampai periode terpilih */
export function umurTunggakan(p = periode()) {
  const g = { b1: { n: 0, rp: 0 }, b3: { n: 0, rp: 0 }, b4: { n: 0, rp: 0 } }, top = [];
  state.santri.filter(s => sesuaiJenjang(s) && ditagih(s, p)).forEach(s => {
    const t = bulanTunggak(s, p); if (!t.length) return;
    const total = t.reduce((a, x) => a + x.sisa, 0), k = t.length === 1 ? "b1" : t.length <= 3 ? "b3" : "b4";
    g[k].n++; g[k].rp += total; top.push({ s, bulan: t.length, total });
  });
  return { ...g, jumlah: top.length, total: g.b1.rp + g.b3.rp + g.b4.rp, top: top.sort((a, b) => b.total - a.total).slice(0, 5) };
}

/** Status jatuh tempo periode p: hari tersisa (negatif bila lewat) terhadap hari ini */
export function selisihTempo(p = periode()) {
  const [y, m] = p.split("-").map(Number), t = new Date(y, m - 1, P().jatuhTempo), n = new Date(hariIni() + "T00:00:00");
  return Math.round((t - n) / 86400000);
}

/* ---------- Kenaikan kelas ---------- */
const NAIK = { VII: "VIII", VIII: "IX", IX: null, X: "XI", XI: "XII", XII: null };
export function usulanNaik(s) {
  const m = String(s.kelas).trim().match(/^(VIII|VII|IX|XII|XI|X)(?=\s|$)(.*)$/i);
  if (!m) return { aksi: "tetap", info: "Kelas tidak dikenali, pilih manual" };
  const baru = NAIK[m[1].toUpperCase()], sisa = m[2].trim();
  return baru ? { aksi: "naik", jenjang: s.jenjang, kelas: baru + (sisa ? " " + sisa : "") } : { aksi: "lulus" };
}

/** Penyimpanan aktif (demo/Firebase), diisi saat aplikasi dimulai */
export const layanan = { toko: null };

/** Peristiwa pemasangan PWA (diisi oleh main.js) */
export const pwa = { event: null };
