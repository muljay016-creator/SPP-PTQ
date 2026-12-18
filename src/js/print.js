/* Cetak langsung di jendela aplikasi memakai @media print (tanpa window.open) */
import { $, esc, rp, tgl, hariIni, namaPeriode, terbilang, toast } from "./util.js";
import { state, P, labelTrx, rincian, jumlahkan } from "./core.js";
import { modal, logoCetak } from "./ui.js";

const METODE = ["Tunai", "Transfer BSI", "QRIS"];

export const kop = () => {
  const p = P();
  return `<div class="kop">${logoCetak()}<div><h1>${esc(p.nama)}</h1>${p.alamat ? `<p>${esc(p.alamat)}</p>` : ""}${p.kontak ? `<p>${esc(p.kontak)}</p>` : ""}</div></div>
  ${state.mode === "demo" ? `<p style="text-align:right;font-size:8pt;color:#B42318">MODE DEMO: data contoh, bukan bukti pembayaran</p>` : ""}`;
};
export const ttd = (kiri, namaKiri, namaKanan, jabatanKanan = "Bendahara") => {
  const p = P();
  const barisKiri = kiri.includes("<br>") ? kiri : "&nbsp;<br>" + kiri;
  return `<div class="ttd"><div><p>${barisKiri}</p><div class="cap"></div><p><b>${esc(namaKiri || "(........................)")}</b></p></div>
  <div><p>${esc([p.kota, tgl(hariIni())].filter(Boolean).join(", "))}</p><p>${jabatanKanan}</p>
    <div class="cap">${jabatanKanan === "Bendahara" && p.stempel ? `<img class="stempel" src="${esc(p.stempel)}" alt="">` : ""}${jabatanKanan === "Bendahara" && p.ttd ? `<img class="tt" src="${esc(p.ttd)}" alt="">` : ""}</div>
    <p><b><u>${esc(namaKanan || "(........................)")}</u></b></p></div></div>`;
};

export async function cetak(html, judul, orientasi = "portrait") {
  $("#print-area").innerHTML = html;
  let gaya = document.getElementById("gaya-halaman"); if (!gaya) { gaya = document.createElement("style"); gaya.id = "gaya-halaman"; document.head.append(gaya); }
  gaya.textContent = `@page { size: A4 ${orientasi}; margin: 12mm; }`;
  document.body.classList.add("has-print");
  if (modal.open) modal.close();
  const lama = document.title; document.title = judul;
  addEventListener("afterprint", () => { document.title = lama; }, { once: true });
  try { await document.fonts.ready; } catch { /* lanjut */ }
  window.print();
}

/** Alamat yang dikodekan di QR: halaman aplikasi + ?cek=ID. Hanya berguna untuk staf yang sudah login. */
export const tautanCek = id => {
  const dasar = P().urlAplikasi || (location.protocol.startsWith("http") ? location.origin + location.pathname : "");
  return dasar ? `${dasar.replace(/\/?$/, "/").replace(/index\.html\/$/, "")}?cek=${encodeURIComponent(id)}` : id;
};
async function qrSvg(teks) {
  try {
    await muatSkrip("assets/vendor/qrcode.js");
    const q = window.qrcode(0, "M"); q.addData(teks); q.make();
    return q.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
  } catch { return ""; }
}

export async function cetakKwitansi(t) {
  if (!t || t.status !== "sah") return toast("Transaksi tidak dapat dicetak.");
  const kv = (k, v) => `<tr><td>${k}</td><td>: ${v}</td></tr>`;
  const s = state.santri.find(x => x.nis === t.nis);
  let tagihan = "";
  if (t.jenis !== "lain" && s) { const r = rincian(s, t.periode); if (r.potongan > 0) tagihan = `${rp(r.bruto)} dikurangi potongan ${rp(r.potongan)}${r.alasan ? ` (${esc(r.alasan)})` : ""} = ${rp(r.neto)}`; }
  const pp = P(), lunas = t.sisaSetelah <= 0, bar = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  cetak(`<div class="kwx">
    <div class="kwx-kepala"><span class="kwx-logo">${logoCetak()}</span><div><h1>${esc(pp.nama)}</h1>${pp.alamat ? `<p>${esc(pp.alamat)}</p>` : ""}${pp.kontak ? `<p>${esc(pp.kontak)}</p>` : ""}</div></div>
    <div class="kwx-badan">
      <p class="kwx-judul">KWITANSI PEMBAYARAN</p>
      <table class="kwx-tabel num">
        ${bar("No. kwitansi", esc(t.id))}${bar("Tanggal", tgl(t.tanggal))}${bar("Diterima dari", esc(t.wali))}${bar("Nama santri", `${esc(t.nama)} (${esc(t.nis)})`)}${bar("Jenjang / kelas", esc(t.kelas))}
        ${bar("Untuk", esc(labelTrx(t)))}${tagihan ? bar("Rincian tagihan", tagihan) : ""}${bar("Metode", esc(t.metode))}${bar("Status", lunas ? `<span class="kwx-ok">LUNAS</span>` : `Dicicil, sisa ${rp(t.sisaSetelah)}`)}
      </table>
      <div class="kwx-jumlah"><div><span>Jumlah dibayar</span><b class="num">${rp(t.jumlah)}</b></div>${lunas ? `<i class="kwx-cap">LUNAS</i>` : ""}</div>
      <p class="kwx-terbilang">Terbilang: # ${terbilang(t.jumlah)} #</p>
      <div class="kwx-ttd"><div><p>${esc([pp.kota, tgl(t.tanggal)].filter(Boolean).join(", "))}</p><p>Bendahara</p>
        <div class="kwx-cap">${pp.stempel ? `<img class="stempel" src="${esc(pp.stempel)}" alt="">` : ""}${pp.ttd ? `<img class="tt" src="${esc(pp.ttd)}" alt="">` : ""}</div>
        <p><b><u>${esc(pp.bendahara || "(........................)")}</u></b></p></div></div>
      <p class="kwx-kaki">${state.mode === "demo" ? "MODE DEMO: data contoh, bukan bukti pembayaran" : `Dibuat oleh aplikasi SPP ${esc(pp.nama)}`}</p>
    </div></div>`, `Kwitansi ${t.id}`);
}

export const barisMetode = kas => METODE.map(m => `${m}: <b>${rp(jumlahkan(kas.filter(t => t.metode === m)))}</b>`).join(" · ");

/* Klik berikutnya mengembalikan Ctrl+P ke halaman biasa */
document.addEventListener("click", () => document.body.classList.remove("has-print"), true);
