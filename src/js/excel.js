/* Ekspor ke Excel (.xlsx) dan impor santri dari Excel/CSV.
   Library SheetJS dimuat dari assets/vendor hanya saat dibutuhkan. */
import { muatSkrip, unduhBlob, parseCSV, parseUang, normalWA, validBulan, hariIni, periodeKini, namaPeriode, toast } from "./util.js";
import { state, periode, barisPeriode, rincian, labelTrx, daftarBiaya, pengeluaranBulan, kasBulan, sesuaiJenjang, jenjangDari } from "./core.js";

const XLSX_SRC = "assets/vendor/xlsx.full.min.js";

function lebarKolom(baris) {
  const n = Math.max(0, ...baris.map(r => r.length));
  return Array.from({ length: n }, (_, i) => ({ wch: Math.min(40, Math.max(8, ...baris.map(r => String(r[i] ?? "").length)) + 2) }));
}

/** lembar: [{ nama, baris: [[header...], [data...]] }] */
export async function unduhTabel(namaBerkas, lembar) {
  try {
    await muatSkrip(XLSX_SRC);
    const X = window.XLSX, wb = X.utils.book_new();
    lembar.forEach(l => { const ws = X.utils.aoa_to_sheet(l.baris); ws["!cols"] = lebarKolom(l.baris); X.utils.book_append_sheet(wb, ws, l.nama.slice(0, 31)); });
    unduhBlob(new Blob([X.write(wb, { type: "array", bookType: "xlsx" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), namaBerkas + ".xlsx");
  } catch {
    /* Cadangan: CSV berpemisah titik koma (terbuka rapi di Excel versi Indonesia) */
    const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const teks = lembar.map(l => (lembar.length > 1 ? `${q(l.nama)}\r\n` : "") + l.baris.map(r => r.map(q).join(";")).join("\r\n")).join("\r\n\r\n");
    unduhBlob(new Blob(["﻿" + teks], { type: "text/csv;charset=utf-8" }), namaBerkas + ".csv");
    toast("Library Excel tidak termuat, berkas diunduh sebagai CSV.");
  }
}

const diskonTeks = e => e.jenis === "persen" ? `${e.nilai}%` : e.jenis === "nominal" ? e.nilai : "";

function lembarSantri(semua) {
  const p = periodeKini();
  return { nama: "Santri", baris: [["NIS", "Nama Santri", "Jenjang", "Kelas", "Nama Wali", "No. WhatsApp Wali", "SPP per Bulan", "Mulai Ditagih (YYYY-MM)", "Diskon (Rp atau %)", "Alasan Diskon", "SPP Ditagih", "Periode Terakhir"],
    ...state.santri.filter(s => semua || sesuaiJenjang(s)).sort((a, b) => a.nis.localeCompare(b.nis)).map(s => { const r = rincian(s, p); return [s.nis, s.nama, s.jenjang, s.kelas, s.wali, s.wa, r.bruto, s.mulai, diskonTeks(r), r.alasan, r.neto, s.keluar || ""]; })] };
}
function lembarTransaksi(daftar) {
  return { nama: "Transaksi", baris: [["No. Kwitansi", "Tanggal", "NIS", "Nama Santri", "Kelas", "Untuk", "Metode", "Jumlah", "Sisa Setelah", "Status", "Petugas", "Alasan Batal"],
    ...daftar.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.id.localeCompare(b.id)).map(t => [t.id, t.tanggal, t.nis, t.nama, t.kelas, labelTrx(t), t.metode, t.jumlah, t.sisaSetelah, t.status === "sah" ? "Sah" : "Dibatalkan", t.petugas || "", t.alasanBatal || ""])] };
}
function lembarBiaya(daftar) {
  return { nama: "Biaya Lain", baris: [["Biaya", "NIS", "Nama Santri", "Kelas", "Tagihan", "Dibayar", "Sisa", "Status"],
    ...daftar.map(r => [r.b.judul, r.b.nis, r.s.nama, `${r.s.jenjang} ${r.s.kelas}`, r.b.jumlah, r.bayar, r.sisa, r.status])] };
}
const lembarKeluar = daftar => ({ nama: "Pengeluaran", baris: [["ID", "Tanggal", "Kategori", "Uraian", "Metode", "Jumlah", "Status", "Petugas", "Alasan Batal"],
  ...daftar.sort((a, b) => a.tanggal.localeCompare(b.tanggal)).map(x => [x.id, x.tanggal, x.kategori, x.uraian, x.metode, x.jumlah, x.status === "sah" ? "Sah" : "Dibatalkan", x.petugas || "", x.alasanBatal || ""])] });

export const eksporSantri = () => unduhTabel(`Data-Santri-${hariIni()}`, [lembarSantri(false)]);
export const eksporTransaksi = () => unduhTabel(`Transaksi-${periode()}`,
  [lembarTransaksi(state.trx.filter(t => (t.tanggal.startsWith(periode()) || (t.jenis !== "lain" && t.periode === periode())) && (state.jenjang === "Semua" || jenjangDari(t.nis) === state.jenjang)))]);
export const eksporRekap = () => unduhTabel(`Rekap-SPP-${periode()}`, [{ nama: namaPeriode(periode()),
  baris: [["NIS", "Nama Santri", "Kelas", "Nama Wali", "No. WhatsApp", "Tagihan", "Dibayar", "Sisa", "Status"],
    ...barisPeriode().map(r => [r.s.nis, r.s.nama, `${r.s.jenjang} ${r.s.kelas}`, r.s.wali, r.s.wa, r.tagihan, r.bayar, r.sisa, r.status])] }]);
export const eksporBiaya = () => unduhTabel(`Biaya-Lain-${hariIni()}`, [lembarBiaya(daftarBiaya())]);
export const eksporKas = () => unduhTabel(`Kas-${periode()}`, [lembarTransaksi(kasBulan(periode(), true)), lembarKeluar(pengeluaranBulan(periode()))]);
export const eksporSemua = () => unduhTabel(`Cadangan-SPP-${hariIni()}`, [
  lembarSantri(true), lembarTransaksi([...state.trx]),
  lembarBiaya(state.biaya.map(b => ({ b, s: state.santri.find(x => x.nis === b.nis) || { nama: "(dihapus)", jenjang: "", kelas: "" }, bayar: 0, sisa: 0, status: b.status === "batal" ? "Dibatalkan" : "" }))
    .map(r => { const { dibayar } = { dibayar: state.trx.filter(t => t.status === "sah" && t.nis === r.b.nis && t.periode === r.b.id).reduce((a, t) => a + t.jumlah, 0) }; return { ...r, bayar: dibayar, sisa: Math.max(r.b.jumlah - dibayar, 0), status: r.status || (dibayar >= r.b.jumlah ? "Lunas" : dibayar > 0 ? "Cicilan" : "Belum Bayar") }; })),
  lembarKeluar([...state.pengeluaran])]);

/* ===================== Impor santri ===================== */
const KOLOM_TEMPLATE = ["NIS", "Nama Santri", "Jenjang", "Kelas", "Nama Wali", "No. WhatsApp Wali", "SPP per Bulan", "Mulai Ditagih (YYYY-MM)", "Diskon (Rp atau %)", "Alasan Diskon"];
export const unduhTemplate = () => unduhTabel("Template-Impor-Santri", [
  { nama: "Santri", baris: [KOLOM_TEMPLATE,
    ["2027001", "Contoh Santri Satu", "SMP", "VII A", "Bpk. Contoh Wali", "081234567890", 750000, periodeKini(), "", ""],
    ["2027002", "Contoh Santri Dua", "SMK", "X TKJ", "Ibu Contoh Wali", "081298765432", 900000, periodeKini(), "20%", "Yatim"]] },
  { nama: "Petunjuk", baris: [["Petunjuk pengisian"],
    ["1. Hapus dua baris contoh, lalu isi data santri mulai baris ke-2 pada lembar Santri."],
    ["2. Kolom wajib: NIS, Nama Santri, Jenjang (SMP atau SMK), Kelas, Nama Wali, No. WhatsApp Wali, SPP per Bulan."],
    ["3. Mulai Ditagih (format YYYY-MM) boleh kosong; bila kosong dipakai bulan yang dipilih saat impor."],
    ["4. Diskon boleh kosong. Isi angka rupiah (100000) atau persen (20%)."],
    ["5. NIS yang sudah terdaftar akan dilewati, bukan ditimpa."]] }]);

const ALIAS_WA = ["wa", "nowa", "nohp", "hp", "nomorhp", "telepon", "telp", "notelp", "nomorwa"];
function jenisKolom(h) {
  const n = String(h).toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!n) return null;
  if (n.includes("whatsapp") || ALIAS_WA.includes(n)) return "wa";
  if (n === "nis" || n.startsWith("nomorinduk")) return "nis";
  if (n === "nama" || n === "namasantri") return "nama";
  if (n.includes("wali") || n.includes("orangtua")) return "wali";
  if (n === "jenjang" || n === "marhalah") return "jenjang";
  if (n === "kelas") return "kelas";
  if (n.includes("alasan") || n.includes("keterangandiskon")) return "alasan";
  if (n.includes("diskon") || n.includes("potongan") || n.includes("beasiswa")) return "diskon";
  if (n.startsWith("mulai")) return "mulai";
  if (n.includes("spp") || n === "nominal") return "spp";
  return null;
}

export async function bacaBerkas(file) {
  if (file.size > 5 * 1024 * 1024) throw new Error("Berkas terlalu besar (maksimal 5 MB).");
  const nama = file.name.toLowerCase();
  if (/\.(csv|txt)$/.test(nama)) return parseCSV(await file.text());
  if (!/\.(xlsx|xls)$/.test(nama)) throw new Error("Gunakan berkas .xlsx, .xls, atau .csv.");
  await muatSkrip(XLSX_SRC);
  const wb = window.XLSX.read(await file.arrayBuffer(), { type: "array" });
  return window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "", raw: true, blankrows: false });
}

/** Memeriksa semua baris. Tidak menulis apa pun. */
export function olahSantri(tabel, mulaiDefault) {
  const hasil = { valid: [], galat: [], lewati: [], fatal: "" };
  if (!tabel.length) { hasil.fatal = "Berkas kosong."; return hasil; }
  const peta = {}; tabel[0].forEach((h, i) => { const j = jenisKolom(h); if (j && !(j in peta)) peta[j] = i; });
  const hilang = ["nis", "nama", "jenjang", "kelas", "wali", "wa", "spp"].filter(k => !(k in peta));
  if (hilang.length) { hasil.fatal = `Kolom tidak ditemukan: ${hilang.join(", ")}. Gunakan template dari tombol "Unduh template".`; return hasil; }
  const ambil = (r, k) => k in peta ? String(r[peta[k]] ?? "").trim() : "";
  const nisAda = new Set(state.santri.map(s => s.nis)), nisFile = new Set();
  tabel.slice(1).forEach((r, i) => {
    const no = i + 2, salah = [];
    const nis = ambil(r, "nis").replace(/\.0+$/, ""), nama = ambil(r, "nama"), kelas = ambil(r, "kelas"), wali = ambil(r, "wali");
    const jenjang = ambil(r, "jenjang").toUpperCase(), wa = normalWA(ambil(r, "wa")), nominal = parseUang(r[peta.spp]);
    const mulai = ambil(r, "mulai") || mulaiDefault;
    if (!/^\d{4,20}$/.test(nis)) salah.push("NIS harus 4 sampai 20 angka");
    if (!nama) salah.push("nama kosong");
    if (!["SMP", "SMK"].includes(jenjang)) salah.push("jenjang harus SMP atau SMK");
    if (!kelas) salah.push("kelas kosong");
    if (!wali) salah.push("nama wali kosong");
    if (!wa) salah.push("nomor WhatsApp tidak valid");
    if (!Number.isInteger(nominal) || nominal < 1000) salah.push("SPP harus angka rupiah");
    if (!validBulan(mulai)) salah.push("Mulai Ditagih harus YYYY-MM");
    const e = { mulai, nominal };
    const dk = ambil(r, "diskon");
    if (dk) {
      if (dk.endsWith("%")) { const v = parseFloat(dk.replace(",", ".")); if (!(v > 0 && v <= 100)) salah.push("diskon persen harus 1 sampai 100"); else Object.assign(e, { diskonJenis: "persen", diskonNilai: v }); }
      else { const v = parseUang(dk); if (!(v > 0 && v <= nominal)) salah.push("diskon rupiah tidak boleh melebihi SPP"); else Object.assign(e, { diskonJenis: "nominal", diskonNilai: v }); }
      if (e.diskonJenis) e.diskonAlasan = ambil(r, "alasan");
    }
    if (salah.length) return hasil.galat.push({ no, nama: nama || "(tanpa nama)", pesan: salah.join("; ") });
    if (nisAda.has(nis)) return hasil.lewati.push({ no, nama, pesan: "NIS sudah terdaftar" });
    if (nisFile.has(nis)) return hasil.galat.push({ no, nama, pesan: "NIS ganda di dalam berkas" });
    nisFile.add(nis);
    hasil.valid.push({ nis, nama, jenjang, kelas, wali, wa, mulai, keluar: "", tarif: [e] });
  });
  return hasil;
}
