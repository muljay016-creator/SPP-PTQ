/* Semua dialog: pembayaran, santri, biaya lain, pengeluaran, kenaikan kelas, impor, WA massal, cek kwitansi */
import { $, $$, esc, rp, tgl, hariIni, periodeKini, geser, namaPeriode, validBulan, normalWA, idUnik, toast, netoTarif } from "./util.js";
import { state, layanan, periode, boleh, ditagih, baris, bulanTunggak, rincian, tarif, barisPeriode, barisBiaya, usulanNaik } from "./core.js";
import { ik, buka, modal, jalankan, field, pilihan, notif, badge } from "./ui.js";
import { cetakKwitansi } from "./print.js";
import { kirimKwitansiWA } from "./bagikan.js";
import { bacaBerkas, olahSantri, unduhTemplate } from "./excel.js";
import { pesanWA, urlWA, tandaiTerkirim, daftarTerkirim, resetTerkirim, jenisOtomatis } from "./wa.js";

const toko = () => layanan.toko;
const METODE = ["Tunai", "Transfer BSI", "QRIS"];
const polaBulan = 'type="month" pattern="\\d{4}-(0[1-9]|1[0-2])" placeholder="YYYY-MM"';

/* ===================== Pembayaran ===================== */
function selesaiBayar(t) {
  buka("Pembayaran tersimpan", `<div class="text-center sukses-kartu"><span class="cincin-ok" aria-hidden="true"></span><svg class="sukses" viewBox="0 0 64 64" fill="none" stroke="var(--ok)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="32" cy="32" r="29"/><path d="M20 33l8 8 17-18"/></svg><p class="text-sm mt-3">No. transaksi <b class="num">${esc(t.id)}</b></p>
    <p class="num text-2xl font-extrabold my-2" style="color:var(--primary)">${rp(t.jumlah)}</p>
    <div class="flex gap-2 justify-center"><button class="btn btn-p" id="cetak-baru">${ik("cetak")}Cetak Kwitansi</button><button class="btn btn-wa" id="wa-baru">${ik("wa")}Kirim ke WA</button><button class="btn btn-o" data-tutup>Selesai</button></div></div>`);
  $("#cetak-baru").onclick = () => cetakKwitansi(t);
  $("#wa-baru").onclick = () => kirimKwitansiWA(t);
}
const dasarTrx = (s, extra) => ({ id: idUnik("TRX"), nis: s.nis, nama: s.nama, kelas: `${s.jenjang} ${s.kelas}`, wali: s.wali, petugas: state.user.nama, status: "sah", ...extra });
const blokBayar = (maks) => `
  <div><label class="lbl" for="b-jumlah">Jumlah dibayar (Rp), boleh dicicil</label><input id="b-jumlah" class="inp num" type="number" inputmode="numeric" min="1000" max="${maks}" step="1" required><p id="b-info" class="num text-xs mt-1" style="color:var(--muted)"></p></div>
  <div class="dlg-2k">${pilihan("b-metode", "Metode pembayaran", METODE, "Tunai")}
  <div><label class="lbl" for="b-tgl">Tanggal terima</label><input id="b-tgl" class="inp num" type="date" value="${hariIni()}" max="${hariIni()}" required></div></div>`;
const ringkasSantri = (s, status, sisa) => `<div class="dlg-santri"><span class="avatar" aria-hidden="true">${ik("orang")}</span>
  <div class="min-w-0"><p class="dlg-nama">${esc(s.nama)}</p><p class="num dlg-meta">${esc(s.nis)} · ${esc(s.jenjang)} ${esc(s.kelas)}</p></div>
  <span class="dlg-status" id="b-status">${status ? badge(status) : ""}</span>
  <span class="dlg-sisa-l">Sisa tagihan</span><span class="dlg-sisa num" id="b-sisa">${sisa === "" ? "" : rp(sisa)}</span></div>`;
const aksiBayar = `<div class="dlg-aksi"><button type="button" class="btn btn-o" data-tutup>Batal</button><button type="submit" class="btn btn-p">${ik("tambah")}Simpan pembayaran</button></div>`;

export function formBayar(nis) {
  if (!boleh()) return;
  const s = state.santri.find(x => x.nis === nis), opsi = [];
  for (let p = s.mulai, batas = geser(periodeKini(), 6); p <= batas && ditagih(s, p); p = geser(p, 1)) if (baris(s, p).sisa) opsi.push(p);
  if (!opsi.length) return toast("Semua tagihan SPP santri ini sudah lunas sampai 6 bulan ke depan.");
  const awal = opsi.includes(periode()) ? periode() : opsi[0], nunggak = bulanTunggak(s, periodeKini());
  buka("Bayar SPP", `
    ${ringkasSantri(s, "", "")}
    ${nunggak.length ? `<div class="mb-4">${notif("warn", "Masih ada tunggakan", nunggak.map(x => namaPeriode(x.p)).join(", "), { kecil: true })}</div>` : ""}
    <form id="fb" class="space-y-4">
      ${pilihan("b-periode", "Untuk bulan", opsi.map(p => [p, namaPeriode(p)]), awal)}
      ${blokBayar("")}
      ${aksiBayar}
    </form>`, false, "Catat pembayaran SPP santri.");
  const isiSisa = () => {
    const b = baris(s, $("#b-periode").value), r = rincian(s, $("#b-periode").value);
    $("#b-jumlah").value = b.sisa; $("#b-jumlah").max = b.sisa;
    $("#b-status").innerHTML = badge(b.status); $("#b-sisa").textContent = rp(b.sisa);
    $("#b-info").textContent = `Tagihan ${rp(b.tagihan)}${r.potongan ? ` (SPP ${rp(r.bruto)} dikurangi ${rp(r.potongan)}${r.alasan ? ", " + r.alasan : ""})` : ""}, sudah dibayar ${rp(b.bayar)}, sisa ${rp(b.sisa)}`;
  };
  $("#b-periode").onchange = isiSisa; isiSisa();
  $("#fb").onsubmit = e => {
    e.preventDefault();
    const p = $("#b-periode").value, jumlah = Number($("#b-jumlah").value), b = baris(s, p);
    if (!Number.isInteger(jumlah) || jumlah <= 0 || jumlah > b.sisa) return toast("Jumlah harus bilangan bulat dan tidak melebihi sisa.");
    jalankan(e.target, async () => selesaiBayar(await toko().bayar(dasarTrx(s, { jenis: "spp", label: "", periode: p, jumlah, metode: $("#b-metode").value, tanggal: $("#b-tgl").value }), b.tagihan)));
  };
}

export function formBayarBiaya(id) {
  if (!boleh()) return;
  const b = state.biaya.find(x => x.id === id), s = state.santri.find(x => x.nis === b.nis), r = barisBiaya(b);
  if (!r.sisa) return toast("Biaya ini sudah lunas.");
  buka("Bayar " + esc(b.judul), `
    ${ringkasSantri(s, r.status, r.sisa)}
    <form id="fb" class="space-y-4">${blokBayar(r.sisa)}${aksiBayar}</form>`, false, "Catat pembayaran biaya lain.");
  $("#b-jumlah").value = r.sisa;
  $("#b-info").textContent = `Tagihan ${rp(b.jumlah)}, sudah dibayar ${rp(r.bayar)}, sisa ${rp(r.sisa)}`;
  $("#fb").onsubmit = e => {
    e.preventDefault();
    const jumlah = Number($("#b-jumlah").value);
    if (!Number.isInteger(jumlah) || jumlah <= 0 || jumlah > r.sisa) return toast("Jumlah harus bilangan bulat dan tidak melebihi sisa.");
    jalankan(e.target, async () => selesaiBayar(await toko().bayar(dasarTrx(s, { jenis: "lain", label: b.judul, biayaId: b.id, periode: b.id, jumlah, metode: $("#b-metode").value, tanggal: $("#b-tgl").value }), b.jumlah)));
  };
}

const dialogAlasan = (judul, uraian, tombol, aksi) => {
  buka(judul, `<p class="text-sm mb-3">${uraian}</p><form id="fx" class="space-y-3"><div><label class="lbl" for="alasan">Alasan pembatalan</label><input id="alasan" class="inp" required maxlength="120"></div>
    <button type="submit" class="btn btn-d w-full">${tombol}</button></form>`);
  $("#fx").onsubmit = e => { e.preventDefault(); jalankan(e.target, async () => { await aksi($("#alasan").value.trim()); modal.close(); toast("Dibatalkan."); }); };
};
export const formBatal = id => dialogAlasan("Batalkan transaksi", `Transaksi <b class="num">${esc(id)}</b> tetap tersimpan sebagai jejak audit, tetapi tidak dihitung.`, "Batalkan Transaksi", a => toko().batal(id, a));
export const formBatalBiaya = id => dialogAlasan("Batalkan tagihan", "Tagihan tetap tersimpan sebagai jejak audit, tetapi tidak dihitung lagi.", "Batalkan Tagihan", a => toko().batalBiaya(id, a));
export const formBatalKeluar = id => dialogAlasan("Batalkan pengeluaran", "Pengeluaran tetap tersimpan sebagai jejak audit, tetapi tidak dihitung lagi.", "Batalkan Pengeluaran", a => toko().batalPengeluaran(id, a));

/* ===================== Santri (dengan diskon) ===================== */
export function formSantri(nis) {
  if (!boleh()) return;
  const s = state.santri.find(x => x.nis === nis), r = s ? rincian(s, periodeKini()) : { bruto: "", jenis: "", nilai: "", alasan: "" };
  buka(s ? "Ubah data santri" : "Tambah santri", `
    <form id="fs" class="space-y-3">
      ${field("s-nis", "NIS", s?.nis || "", `required pattern="[0-9]{4,20}" inputmode="numeric" ${s ? "readonly" : ""}`)}
      ${field("s-nama", "Nama santri", s?.nama || "", "required maxlength=80")}
      <div class="grid grid-cols-2 gap-2">${pilihan("s-jenjang", "Jenjang", ["SMP", "SMK"], s?.jenjang || "SMP")}${field("s-kelas", "Kelas", s?.kelas || "", "required maxlength=20")}</div>
      ${field("s-wali", "Nama wali", s?.wali || "", "required maxlength=80")}
      ${field("s-wa", "No. WhatsApp wali", s?.wa || "", 'required type="tel" placeholder="08xxxxxxxxxx"')}
      ${field("s-spp", "Nominal SPP per bulan (Rp)", r.bruto, 'required type="number" min="1000" step="1"')}
      <div class="ringkas-kotak space-y-3"><p class="text-sm font-semibold">Diskon atau beasiswa (opsional)</p>
        <div class="grid grid-cols-2 gap-2">${pilihan("s-dj", "Jenis", [["", "Tanpa diskon"], ["persen", "Persen (%)"], ["nominal", "Rupiah (Rp)"]], r.jenis)}${field("s-dn", "Nilai", r.nilai, 'type="number" min="0" step="any"')}</div>
        <div><label class="lbl" for="s-da">Alasan</label><input id="s-da" class="inp" list="alasan-diskon" value="${esc(r.alasan)}" maxlength="60">
          <datalist id="alasan-diskon"><option>Yatim</option><option>Yatim piatu</option><option>Dhuafa</option><option>Hafizh berprestasi</option><option>Saudara kandung</option><option>Anak guru atau pengurus</option></datalist></div>
        <p id="s-prev" class="num text-sm font-semibold" style="color:var(--emerald)"></p></div>
      ${s ? field("s-berlaku", "Jika nominal atau diskon diubah, berlaku mulai", periodeKini(), polaBulan) : field("s-mulai", "Mulai ditagih", periodeKini(), "required " + polaBulan)}
      ${s ? field("s-keluar", "Periode terakhir ditagih (isi jika lulus atau keluar)", s.keluar, polaBulan) : ""}
      <div class="flex gap-2"><button type="submit" class="btn btn-p flex-1">Simpan</button>
        ${s && !state.trx.some(t => t.nis === s.nis) ? `<button type="button" class="btn btn-d" id="hapus">Hapus</button>` : ""}</div>
    </form>`);
  const entri = () => {
    const nominal = Number($("#s-spp").value), jenis = $("#s-dj").value, nilai = Number($("#s-dn").value) || 0;
    return { nominal, ...(jenis && nilai > 0 ? { diskonJenis: jenis, diskonNilai: nilai, diskonAlasan: $("#s-da").value.trim() } : {}) };
  };
  const prev = () => {
    const n = netoTarif(entri());
    $("#s-prev").textContent = n.bruto ? `SPP yang ditagih: ${rp(n.neto)}${n.potongan ? ` (potongan ${rp(n.potongan)})` : ""}` : "";
  };
  ["s-spp", "s-dj", "s-dn"].forEach(i => $("#" + i).addEventListener("input", prev)); prev();
  const del = $("#hapus");
  if (del) del.onclick = async () => {
    if (del.dataset.yakin !== "1") { del.dataset.yakin = "1"; del.textContent = "Klik lagi untuk hapus"; return; }
    try { await toko().hapusSantri(s.nis); modal.close(); toast("Santri dihapus."); } catch (e) { toast(e.message); }
  };
  $("#fs").onsubmit = e => {
    e.preventDefault();
    const v = id => ($("#" + id)?.value || "").trim(), wa = normalWA(v("s-wa")), en = entri();
    const mulai = s ? s.mulai : v("s-mulai");
    if (!wa) return toast("Nomor WhatsApp tidak valid. Contoh: 081234567890");
    if (!Number.isInteger(en.nominal) || en.nominal <= 0) return toast("Nominal SPP harus bilangan bulat.");
    if (en.diskonJenis === "persen" && en.diskonNilai > 100) return toast("Diskon persen maksimal 100.");
    if (en.diskonJenis === "nominal" && (!Number.isInteger(en.diskonNilai) || en.diskonNilai > en.nominal)) return toast("Diskon rupiah harus bilangan bulat dan tidak melebihi SPP.");
    if (!validBulan(mulai) || (v("s-keluar") && !validBulan(v("s-keluar")))) return toast("Format periode harus YYYY-MM.");
    let daftarTarif = s ? [...s.tarif] : [{ mulai, ...en }];
    if (s) {
      const beda = en.nominal !== r.bruto || (en.diskonJenis || "") !== r.jenis || (en.diskonNilai || 0) !== (Number(r.nilai) || 0);
      if (beda) {
        const berlaku = v("s-berlaku");
        if (!validBulan(berlaku)) return toast("Isi periode berlaku (YYYY-MM).");
        if (state.trx.some(t => t.status === "sah" && t.jenis !== "lain" && t.nis === s.nis && t.periode >= berlaku))
          return toast("Sudah ada pembayaran pada periode itu atau sesudahnya. Pilih periode berlaku yang lebih baru.");
        daftarTarif = daftarTarif.filter(x => x.mulai < berlaku).concat({ mulai: berlaku, ...en });
      } else if ((en.diskonAlasan || "") !== r.alasan) {
        const urut = [...daftarTarif].sort((a, b) => a.mulai.localeCompare(b.mulai)), akhir = urut.filter(x => x.mulai <= periodeKini()).pop() || urut[0];
        daftarTarif = daftarTarif.map(x => x === akhir ? { ...x, diskonAlasan: en.diskonAlasan || "" } : x);
      }
    }
    jalankan(e.target, async () => {
      await toko().simpanSantri({ nis: v("s-nis"), nama: v("s-nama"), jenjang: v("s-jenjang"), kelas: v("s-kelas"), wali: v("s-wali"), wa, mulai, keluar: v("s-keluar"), tarif: daftarTarif,
        ...(s ? { punyaTransaksi: !!s.punyaTransaksi, ...(s.riwayatKelas ? { riwayatKelas: s.riwayatKelas } : {}) } : {}) }, !s);
      modal.close(); toast("Data santri tersimpan.");
    });
  };
}

/* ===================== Biaya lain ===================== */
export function formBiaya() {
  if (!boleh()) return;
  const aktif = state.santri.filter(s => ditagih(s, periodeKini()) && (!s.keluar || s.keluar >= periodeKini()));
  const kelasList = [...new Set(aktif.map(s => `${s.jenjang} ${s.kelas}`))].sort();
  const target = [["semua", `Semua santri aktif (${aktif.length})`], ["SMP", `Jenjang SMP (${aktif.filter(s => s.jenjang === "SMP").length})`], ["SMK", `Jenjang SMK (${aktif.filter(s => s.jenjang === "SMK").length})`],
    ...kelasList.map(k => [`kelas:${k}`, `Kelas ${k} (${aktif.filter(s => `${s.jenjang} ${s.kelas}` === k).length})`]), ["satu", "Satu santri saja"]];
  buka("Tagih biaya lain", `
    <form id="fl" class="space-y-3">
      <div><label class="lbl" for="l-judul">Nama biaya</label><input id="l-judul" class="inp" list="nama-biaya" required maxlength="60" placeholder="Contoh: Seragam">
        <datalist id="nama-biaya"><option>Uang Pangkal</option><option>Seragam</option><option>Uang Kegiatan</option><option>Buku dan Kitab</option><option>Uang Ujian</option><option>Infaq Pembangunan</option></datalist></div>
      ${field("l-jumlah", "Nominal per santri (Rp)", "", 'required type="number" inputmode="numeric" min="1000" step="1"')}
      ${pilihan("l-target", "Ditagihkan kepada", target, "semua")}
      <div id="l-satu" class="hidden">${pilihan("l-nis", "Pilih santri", aktif.sort((a, b) => a.nama.localeCompare(b.nama)).map(s => [s.nis, `${s.nama} (${s.jenjang} ${s.kelas})`]), aktif[0]?.nis)}</div>
      ${field("l-tempo", "Jatuh tempo (opsional)", "", 'type="date"')}
      <p id="l-info" class="text-sm ringkas-kotak num"></p>
      <button type="submit" class="btn btn-p w-full">Buat Tagihan</button>
    </form>`);
  const pilih = () => {
    const t = $("#l-target").value, judul = $("#l-judul").value.trim().toLowerCase();
    let hasil = t === "semua" ? aktif : t === "satu" ? aktif.filter(s => s.nis === $("#l-nis").value) : t.startsWith("kelas:") ? aktif.filter(s => `${s.jenjang} ${s.kelas}` === t.slice(6)) : aktif.filter(s => s.jenjang === t);
    const dobel = judul ? hasil.filter(s => state.biaya.some(b => b.status === "aktif" && b.nis === s.nis && b.judul.toLowerCase() === judul)) : [];
    return { baru: hasil.filter(s => !dobel.includes(s)), dobel };
  };
  const info = () => {
    $("#l-satu").classList.toggle("hidden", $("#l-target").value !== "satu");
    const { baru, dobel } = pilih(), n = Number($("#l-jumlah").value) || 0;
    $("#l-info").innerHTML = `${baru.length} tagihan akan dibuat${n ? `, total <b>${rp(baru.length * n)}</b>` : ""}.${dobel.length ? `<br><span style="color:var(--warn)">${dobel.length} santri dilewati karena sudah punya tagihan "${esc($("#l-judul").value.trim())}".</span>` : ""}`;
  };
  ["l-judul", "l-jumlah", "l-target", "l-nis"].forEach(i => $("#" + i).addEventListener("input", info)); info();
  $("#fl").onsubmit = e => {
    e.preventDefault();
    const jumlah = Number($("#l-jumlah").value), judul = $("#l-judul").value.trim(), { baru } = pilih();
    if (!Number.isInteger(jumlah) || jumlah < 1000) return toast("Nominal harus bilangan bulat, minimal 1.000.");
    if (!baru.length) return toast("Tidak ada santri yang perlu ditagih.");
    jalankan(e.target, async () => {
      await toko().tambahBiaya(baru.map(s => ({ id: idUnik("BYA"), nis: s.nis, judul, jumlah, tanggal: hariIni(), jatuhTempo: $("#l-tempo").value, status: "aktif", petugas: state.user.nama })));
      modal.close(); toast(`${baru.length} tagihan "${judul}" dibuat.`);
    });
  };
}

/* ===================== Pengeluaran ===================== */
export function formPengeluaran() {
  if (!boleh()) return;
  buka("Catat pengeluaran", `
    <form id="fk" class="space-y-3">
      <div><label class="lbl" for="k-tgl">Tanggal</label><input id="k-tgl" class="inp num" type="date" value="${hariIni()}" max="${hariIni()}" required></div>
      ${pilihan("k-kat", "Kategori", ["Honor ustadz", "Konsumsi", "Listrik dan air", "Pemeliharaan", "Peralatan dan ATK", "Kegiatan", "Lainnya"], "Konsumsi")}
      ${field("k-uraian", "Uraian", "", 'required maxlength="120" placeholder="Contoh: Belanja dapur minggu ke-2"')}
      ${field("k-jumlah", "Jumlah (Rp)", "", 'required type="number" inputmode="numeric" min="1" step="1"')}
      ${pilihan("k-metode", "Dibayar dengan", ["Tunai", "Transfer BSI"], "Tunai")}
      <button type="submit" class="btn btn-p w-full">Simpan Pengeluaran</button>
    </form>`);
  $("#fk").onsubmit = e => {
    e.preventDefault();
    const jumlah = Number($("#k-jumlah").value);
    if (!Number.isInteger(jumlah) || jumlah <= 0) return toast("Jumlah harus bilangan bulat.");
    jalankan(e.target, async () => {
      await toko().simpanPengeluaran({ id: idUnik("KLR"), tanggal: $("#k-tgl").value, kategori: $("#k-kat").value, uraian: $("#k-uraian").value.trim(), jumlah, metode: $("#k-metode").value, petugas: state.user.nama, status: "sah" });
      modal.close(); toast("Pengeluaran tersimpan.");
    });
  };
}

/* ===================== Kenaikan kelas ===================== */
export function formNaikKelas() {
  if (!boleh()) return;
  const aktif = state.santri.filter(s => !s.keluar || s.keluar >= periodeKini()).sort((a, b) => a.jenjang.localeCompare(b.jenjang) || a.kelas.localeCompare(b.kelas) || a.nama.localeCompare(b.nama));
  if (!aktif.length) return toast("Belum ada santri aktif.");
  const jendela = new Date().getFullYear();
  const barisForm = aktif.map(s => {
    const u = usulanNaik(s), lanjut = s.jenjang === "SMP" && u.aksi === "lulus";
    const opsi = [["naik", u.aksi === "naik" ? `Naik ke ${u.kelas}` : "Naik"], ...(lanjut ? [["lanjut", "Lanjut ke SMK kelas X"]] : []), ["lulus", "Lulus atau keluar"], ["tetap", "Tetap"]].filter(o => o[0] !== "naik" || u.aksi === "naik");
    return `<tr><td class="num">${esc(s.nis)}</td><td>${esc(s.nama)}</td><td>${esc(s.jenjang)} ${esc(s.kelas)}</td><td><select class="inp" data-nis="${esc(s.nis)}" style="min-height:36px;font-size:14px" aria-label="Tindakan untuk ${esc(s.nama)}">${opsi.map(([v, t]) => `<option value="${v}" ${u.aksi === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></td></tr>`;
  }).join("");
  buka("Kenaikan kelas", `
    <form id="fn" class="space-y-3">
      <p class="text-sm">Pilih tindakan tiap santri. Usulan diisi otomatis dari nama kelas. Nominal SPP tidak berubah; ubah per santri bila tarif jenjang baru berbeda.</p>
      ${field("n-mulai", "Tahun ajaran baru mulai bulan", `${jendela}-07`, "required " + polaBulan)}
      <div class="gulir"><table class="tabel-mini"><thead><tr><th>NIS</th><th>Nama</th><th>Kelas</th><th>Tindakan</th></tr></thead><tbody>${barisForm}</tbody></table></div>
      <p id="n-info" class="text-sm ringkas-kotak num"></p>
      <button type="submit" class="btn btn-p w-full">Terapkan</button>
    </form>`, true);
  const ambil = () => $$("select[data-nis]", modal).map(x => ({ nis: x.dataset.nis, aksi: x.value }));
  const info = () => { const a = ambil(), n = k => a.filter(x => x.aksi === k).length; $("#n-info").textContent = `${n("naik") + n("lanjut")} naik, ${n("lulus")} lulus atau keluar, ${n("tetap")} tetap.`; };
  $$("select[data-nis]", modal).forEach(x => x.onchange = info); info();
  $("#fn").onsubmit = e => {
    e.preventDefault();
    const mulaiBaru = $("#n-mulai").value;
    if (!validBulan(mulaiBaru)) return toast("Format bulan harus YYYY-MM.");
    const sampai = geser(mulaiBaru, -1), ubah = [];
    ambil().forEach(({ nis, aksi }) => {
      const s = state.santri.find(x => x.nis === nis), u = usulanNaik(s);
      if (aksi === "tetap") return;
      const riwayat = [...(s.riwayatKelas || []), { kelas: `${s.jenjang} ${s.kelas}`, sampai }];
      if (aksi === "naik") ubah.push({ nis, jenjang: u.jenjang, kelas: u.kelas, riwayatKelas: riwayat });
      else if (aksi === "lanjut") ubah.push({ nis, jenjang: "SMK", kelas: "X", riwayatKelas: riwayat });
      else ubah.push({ nis, keluar: sampai < s.mulai ? s.mulai : sampai, riwayatKelas: riwayat });
    });
    if (!ubah.length) return toast("Tidak ada perubahan yang dipilih.");
    jalankan(e.target, async () => { await toko().simpanBanyakSantri(ubah, false); modal.close(); toast(`${ubah.length} santri diperbarui.`); });
  };
}

/* ===================== Impor santri ===================== */
export function formImpor() {
  if (!boleh()) return;
  buka("Impor santri dari Excel atau CSV", `
    <div class="space-y-3">
      <p class="text-sm">Unduh template, isi data santri, lalu unggah. Sebelum disimpan, semua baris diperiksa dan Anda bisa meninjau hasilnya.</p>
      <button class="btn btn-o" id="im-templ" type="button">${ik("unduh")}Unduh template</button>
      ${field("im-mulai", "Mulai ditagih (untuk baris yang kolom Mulai-nya kosong)", periodeKini(), polaBulan)}
      <label class="drop block cursor-pointer" id="im-drop">${ik("unggah")} <b>Pilih berkas</b> atau seret ke sini<br><span class="text-xs" style="color:var(--muted)">.xlsx, .xls, atau .csv, maksimal 5 MB</span><input id="im-file" type="file" accept=".xlsx,.xls,.csv,.txt" class="sr-only"></label>
      <div id="im-hasil" aria-live="polite"></div>
    </div>`, true);
  $("#im-templ").onclick = unduhTemplate;
  let tabel = null;
  const proses = () => {
    if (!tabel) return;
    const h = olahSantri(tabel, $("#im-mulai").value || periodeKini()), tampil = $("#im-hasil");
    if (h.fatal) { tampil.innerHTML = notif("bad", "Berkas tidak bisa diimpor", esc(h.fatal)); return; }
    tampil.innerHTML = `
      <div class="flex flex-wrap gap-2 mb-3"><span class="badge ok">${h.valid.length} siap diimpor</span><span class="badge off">${h.lewati.length} dilewati (NIS sudah ada)</span><span class="badge ${h.galat.length ? "bad" : "off"}">${h.galat.length} bermasalah</span></div>
      ${h.galat.length ? `<p class="text-sm font-semibold mb-1">Baris bermasalah (tidak ikut diimpor)</p><div class="gulir mb-3"><table class="tabel-mini"><tbody>${h.galat.slice(0, 60).map(g => `<tr><td class="num">Baris ${g.no}</td><td>${esc(g.nama)}</td><td>${esc(g.pesan)}</td></tr>`).join("")}</tbody></table></div>${h.galat.length > 60 ? `<p class="text-xs mb-3">Dan ${h.galat.length - 60} baris lain.</p>` : ""}` : ""}
      ${h.valid.length ? `<p class="text-sm font-semibold mb-1">Contoh data yang akan masuk</p><div class="gulir mb-3" style="max-height:190px"><table class="tabel-mini"><thead><tr><th>NIS</th><th>Nama</th><th>Kelas</th><th>SPP</th></tr></thead><tbody>${h.valid.slice(0, 6).map(s => `<tr><td class="num">${esc(s.nis)}</td><td>${esc(s.nama)}</td><td>${esc(s.jenjang)} ${esc(s.kelas)}</td><td class="num">${rp(tarif(s, s.mulai))}</td></tr>`).join("")}</tbody></table></div>
      <button class="btn btn-p w-full" id="im-simpan">${ik("check")}Impor ${h.valid.length} santri</button>` : `<p class="text-sm">Tidak ada baris baru yang bisa diimpor.</p>`}`;
    $("#im-simpan")?.addEventListener("click", async e => {
      e.target.disabled = true;
      try { await toko().simpanBanyakSantri(h.valid, true); modal.close(); toast(`${h.valid.length} santri berhasil diimpor.`); }
      catch (er) { toast(er.code === "permission-denied" ? "Akses ditolak oleh aturan Firestore." : er.message || "Impor gagal."); e.target.disabled = false; }
    });
  };
  const baca = async file => {
    if (!file) return;
    $("#im-hasil").innerHTML = `<p class="text-sm">Membaca ${esc(file.name)}…</p>`;
    try { tabel = await bacaBerkas(file); proses(); } catch (er) { tabel = null; $("#im-hasil").innerHTML = notif("bad", "Berkas tidak bisa dibaca", esc(er.message)); }
  };
  $("#im-file").onchange = e => baca(e.target.files[0]);
  $("#im-mulai").onchange = proses;
  const z = $("#im-drop");
  ["dragenter", "dragover"].forEach(n => z.addEventListener(n, e => { e.preventDefault(); z.classList.add("over"); }));
  ["dragleave", "drop"].forEach(n => z.addEventListener(n, e => { e.preventDefault(); z.classList.remove("over"); }));
  z.addEventListener("drop", e => baca(e.dataTransfer.files[0]));
}

/* ===================== Pengingat WhatsApp massal ===================== */
export function formWAMassal(p = periode(), jenisAwal = "auto", awalDipilih = []) {
  let jenis = jenisAwal;
  const rows = barisPeriode(p).filter(r => r.sisa > 0);
  if (!rows.length) return toast("Tidak ada santri yang belum lunas.");
  const wa = r => normalWA(r.s.wa);
  const dipilih = new Set(awalDipilih.length ? rows.filter(r => wa(r) && awalDipilih.includes(r.s.nis)).map(r => r.s.nis) : rows.filter(r => wa(r) && !daftarTerkirim(p).includes(r.s.nis)).map(r => r.s.nis));
  buka("Pengingat WhatsApp massal", `
    <div class="mb-3"><p class="lbl">Isi pesan, bulan ${namaPeriode(p)}</p><div class="seg" role="group" aria-label="Jenis pesan">${[["auto", `Otomatis (${jenisOtomatis(p) === "sebelum" ? "sebelum jatuh tempo" : "menunggak"})`], ["sebelum", "Pengingat jatuh tempo"], ["tunggak", "Tagihan menunggak"]].map(([k, t]) => `<button type="button" data-jm="${k}" aria-pressed="${k === jenis}">${t}</button>`).join("")}</div></div>
    <p class="text-sm mb-3">WhatsApp tidak mengizinkan pengiriman otomatis. Tekan tombol hijau di bawah: WhatsApp terbuka dengan pesan siap kirim, lalu kembali ke sini dan tekan lagi untuk wali berikutnya.</p>
    <div class="flex flex-wrap justify-between items-center gap-2 mb-2"><label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" class="chk" id="wm-semua">Pilih semua yang belum dikirimi</label><span class="num text-sm" id="wm-progres"></span></div>
    <div class="gulir"><table class="tabel-mini"><tbody id="wm-isi"></tbody></table></div>
    <a id="wm-next" class="btn btn-wa w-full mt-3" target="_blank" rel="noopener noreferrer"></a>
    <button type="button" class="btn btn-o w-full mt-2" id="wm-reset">Hapus tanda terkirim bulan ini</button>`, true);
  const gambar = () => {
    const kirim = new Set(daftarTerkirim(p));
    $("#wm-isi").innerHTML = rows.map(r => `<tr><td style="width:2rem"><input type="checkbox" class="chk" data-nis="${esc(r.s.nis)}" ${dipilih.has(r.s.nis) ? "checked" : ""} ${wa(r) ? "" : "disabled"} aria-label="Pilih ${esc(r.s.nama)}"></td>
      <td><b>${esc(r.s.nama)}</b><br><span style="color:var(--muted)">${esc(r.s.wali)}${wa(r) ? "" : ", nomor WA tidak valid"}</span></td><td class="num" style="text-align:right">${rp(r.sisa)}</td>
      <td style="text-align:right">${kirim.has(r.s.nis) ? '<span class="badge ok">Terkirim</span>' : ""}</td></tr>`).join("");
    $$("#wm-isi input", modal).forEach(c => c.onchange = () => { c.checked ? dipilih.add(c.dataset.nis) : dipilih.delete(c.dataset.nis); gambar(); });
    const antre = rows.filter(r => dipilih.has(r.s.nis) && !kirim.has(r.s.nis)), terpilih = rows.filter(r => dipilih.has(r.s.nis)).length, sudah = rows.filter(r => dipilih.has(r.s.nis) && kirim.has(r.s.nis)).length;
    $("#wm-progres").textContent = `${sudah} dari ${terpilih} terkirim`;
    const a = $("#wm-next"), n = antre[0];
    if (n) { a.removeAttribute("aria-disabled"); a.href = urlWA(wa(n), pesanWA(n, p, jenis === "auto" ? undefined : jenis)); a.dataset.nis = n.s.nis; a.innerHTML = `${ik("wa")}Kirim ke ${esc(n.s.wali)} (${esc(n.s.nama)})`; }
    else { a.removeAttribute("href"); a.setAttribute("aria-disabled", "true"); delete a.dataset.nis; a.textContent = terpilih ? "Semua pesan terpilih sudah dikirim" : "Pilih minimal satu wali"; }
    $("#wm-semua").checked = rows.filter(r => wa(r) && !kirim.has(r.s.nis)).every(r => dipilih.has(r.s.nis));
  };
  $("#wm-next").addEventListener("click", e => { const nis = e.currentTarget.dataset.nis; if (!nis) return e.preventDefault(); tandaiTerkirim(nis, p); setTimeout(gambar, 0); });
  $("#wm-semua").onchange = e => { const k = new Set(daftarTerkirim(p)); rows.forEach(r => { if (wa(r) && !k.has(r.s.nis)) e.target.checked ? dipilih.add(r.s.nis) : dipilih.delete(r.s.nis); }); gambar(); };
  $$("[data-jm]").forEach(b => b.onclick = () => { jenis = b.dataset.jm; $$("[data-jm]").forEach(q => q.setAttribute("aria-pressed", q === b)); gambar(); });
  $("#wm-reset").onclick = () => { resetTerkirim(p); rows.forEach(r => wa(r) && dipilih.add(r.s.nis)); gambar(); };
  gambar();
}

/* ===================== Cek kwitansi (dari QR) ===================== */
export function formCek(id) {
  const t = state.trx.find(x => x.id === id);
  buka("Pemeriksaan kwitansi", !t
    ? notif("bad", "Kwitansi tidak ditemukan", `Nomor <b class="num">${esc(id)}</b> tidak ada di data pondok. Jangan diterima sebagai bukti pembayaran sebelum dipastikan.`, { kecil: false })
    : `${t.status === "sah" ? notif("ok", "Kwitansi sah", "Tercatat di data pondok.", { kecil: false }) : notif("bad", "Kwitansi dibatalkan", esc(t.alasanBatal || ""), { kecil: false })}
      <table class="tabel-mini mt-3"><tbody><tr><td>No.</td><td class="num">${esc(t.id)}</td></tr><tr><td>Santri</td><td>${esc(t.nama)} (${esc(t.kelas)})</td></tr><tr><td>Untuk</td><td>${esc(t.jenis === "lain" ? t.label : "SPP " + namaPeriode(t.periode))}</td></tr>
      <tr><td>Jumlah</td><td class="num"><b>${rp(t.jumlah)}</b></td></tr><tr><td>Tanggal</td><td class="num">${tgl(t.tanggal)}</td></tr><tr><td>Petugas</td><td>${esc(t.petugas || "-")}</td></tr></tbody></table>`);
}
