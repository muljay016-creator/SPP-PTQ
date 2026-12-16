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
  if (t.jenis !== "lain" && s) { const r = rincian(s, t.periode); if (r.potongan > 0) tagihan = kv("Rincian tagihan", `${rp(r.bruto)} dikurangi potongan ${rp(r.potongan)}${r.alasan ? ` (${esc(r.alasan)})` : ""} = ${rp(r.neto)}`); }
  cetak(`<div class="kw">${kop()}
    <p class="judul">KWITANSI PEMBAYARAN</p>
    ${t.sisaSetelah <= 0 ? `<div class="kw-lunas">LUNAS</div>` : ""}
    <table class="kv num">
      ${kv("No. Kwitansi", `<b>${esc(t.id)}</b>`)}${kv("Tanggal Pembayaran", tgl(t.tanggal))}
      ${kv("Telah terima dari", esc(t.wali))}${kv("Nama Santri / NIS", `${esc(t.nama)} / ${esc(t.nis)}`)}${kv("Jenjang / Kelas", esc(t.kelas))}
      ${kv("Untuk pembayaran", esc(labelTrx(t)))}${tagihan}${kv("Metode", esc(t.metode))}
      ${kv("Status setelah transaksi", t.sisaSetelah > 0 ? `Dicicil, sisa ${rp(t.sisaSetelah)}` : "LUNAS")}
    </table>
    <p class="nominal num">${rp(t.jumlah)}</p>
    <p class="terbilang">Terbilang: # ${terbilang(t.jumlah)} #</p>
    ${ttd("Penyetor", t.wali, P().bendahara)}</div>`, `Kwitansi ${t.id}`);
}

export const barisMetode = kas => METODE.map(m => `${m}: <b>${rp(jumlahkan(kas.filter(t => t.metode === m)))}</b>`).join(" · ");

/* Klik berikutnya mengembalikan Ctrl+P ke halaman biasa */
document.addEventListener("click", () => document.body.classList.remove("has-print"), true);
