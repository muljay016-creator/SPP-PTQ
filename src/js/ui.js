/* Komponen tampilan kecil yang dipakai di banyak tempat */
import { IKON } from "./icons.js";
import { $, $$, esc } from "./util.js";
import { state, P } from "./core.js";

Object.assign(IKON, {
  titik3: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
  bel: '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',
  beranda: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  transaksi: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  dokumen: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  mata: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
  kilat: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  lipat: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
  kanan: '<path d="m9 18 6-6-6-6"/>'
});

export const ik = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[n] || ""}</svg>`;

/* Bintang delapan (rub el hizb): lambang bawaan & penanda status santri */
export const TITIK = Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 8.42 : 11, a = i * Math.PI / 8; return `${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`; }).join(" ");
export const bintang = (ukuran = 40, warna = "#2563EB", isi = "#fff") => `<svg width="${ukuran}" height="${ukuran}" viewBox="0 0 24 24" aria-hidden="true" style="flex:none"><polygon points="${TITIK}" fill="${warna}"/><path d="M12 9.2c-1.2-.9-2.8-1-4-.5v6c1.2-.5 2.8-.4 4 .5 1.2-.9 2.8-1 4-.5v-6c-1.2-.5-2.8-.4-4 .5zm0 0v6" fill="none" stroke="${isi}" stroke-width=".9" stroke-linejoin="round"/></svg>`;

/** Logo untuk layar: persegi bulat biru primer dengan ikon lencana-bintang-centang putih. tema "gelap": ubin putih di atas latar biru. */
export const LENCANA = '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.78 4.78 4 4 0 0 1-6.74 0 4 4 0 0 1-4.78-4.78 4 4 0 0 1 0-6.74Z"/><path d="m9 12 2 2 4-4"/>';
export const logo = (ukuran = 40, tema = "terang") => {
  const g = P().logo, gelap = tema === "gelap", r = Math.max(6, Math.round(ukuran * .2));
  const alas = gelap ? "background:#fff" : "background:#2563EB";
  const ikon = `<svg width="${Math.round(ukuran * .58)}" height="${Math.round(ukuran * .58)}" viewBox="0 0 24 24" fill="none" stroke="${gelap ? "#2563EB" : "#fff"}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LENCANA}</svg>`;
  return `<span style="display:grid;place-items:center;width:${ukuran}px;height:${ukuran}px;border-radius:${r}px;${g ? "background:#fff;border:1px solid #DCE3F0;" : alas + ";"}flex:none;padding:${g ? Math.round(ukuran * .08) : 0}px">${g ? `<img src="${esc(g)}" alt="" style="width:100%;height:100%;object-fit:contain">` : ikon}</span>`;
};
/** Logo untuk kop cetak */
export const logoCetak = () => P().logo ? `<img class="kop-logo" src="${esc(P().logo)}" alt="">` : bintang(56, "#1D4ED8", "#ffffff");

export const badge = st => `<span class="badge ${st === "Lunas" ? "ok" : st === "Cicilan" ? "warn" : "bad"}">${st}</span>`;
export const kosong = t => `<div class="p-10 text-center text-sm" style="color:var(--muted)"><div class="flex justify-center mb-3 ">${bintang(44, "#C7D8FA", "#2563EB")}</div>${t}</div>`;
export const tabel = (head, body, pesan) => body.length
  ? `<div class="card overflow-hidden"><table class="rt"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${body.join("")}</tbody></table></div>`
  : `<div class="card">${kosong(pesan)}</div>`;
export const sel = (v, t) => v === t ? "selected" : "";
export const cocok = s => !state.cari || `${s.nis} ${s.nama} ${s.wali} ${s.kelas}`.toLowerCase().includes(state.cari.toLowerCase());
export const inisial = nama => esc(String(nama).split(/\s+/).slice(0, 2).map(k => k[0] || "").join("").toUpperCase());
export const ringkas = n => n >= 1e9 ? (n / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " M" : n >= 1e6 ? (n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " jt" : n ? Math.round(n / 1e3) + " rb" : "0";
/** Batasi baris yang digambar agar halaman tetap ringan bila datanya ratusan */
export const potong = (list, maks = 150) => ({ tampil: list.slice(0, maks), catatan: list.length > maks ? `<p class="text-xs" style="color:var(--muted)">Menampilkan ${maks} dari ${list.length}. Gunakan kolom pencarian untuk mempersempit.</p>` : "" });

export const modal = $("#modal");
/* Tombol Back Android menutup dialog: setiap dialog yang dibuka menambah satu entri riwayat */
export const riwayat = { dialog: false, lewati: 0 };
export function buka(judul, isi, lebar = false, sub = "") {
  modal.classList.toggle("lebar", lebar === true); modal.classList.toggle("xl", lebar === "xl");
  modal.innerHTML = `<div class="p-5"><div class="sheet-head"><span class="sheet-grip" aria-hidden="true"></span><div class="dlg-kepala"><div class="min-w-0"><h2>${judul}</h2>${sub ? `<p>${sub}</p>` : ""}</div><button type="button" class="btn-x" data-tutup aria-label="Tutup">${ik("tutup")}</button></div></div>${isi}</div>`;
  $$("[data-tutup]", modal).forEach(b => b.onclick = () => modal.close());
  if (!modal.open) { modal.showModal(); history.pushState({ ...(history.state || {}), dialog: true }, ""); riwayat.dialog = true; }
  modal.scrollTop = 0;
}
modal.addEventListener("close", () => { if (riwayat.dialog) { riwayat.dialog = false; riwayat.lewati++; history.back(); } });
modal.addEventListener("cancel", () => { modal.style.transform = ""; });
/* Geser ke bawah pada kepala dialog untuk menutup (tampilan ponsel) */
{
  let y0 = null, dy = 0;
  modal.addEventListener("touchstart", e => { if (innerWidth > 640 || !e.target.closest(".sheet-head")) return; y0 = e.touches[0].clientY; dy = 0; modal.style.transition = "none"; }, { passive: true });
  modal.addEventListener("touchmove", e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); modal.style.transform = `translateY(${dy}px)`; }, { passive: true });
  const lepas = () => { if (y0 === null) return; y0 = null; modal.style.transition = ""; const tutup = dy > 110; modal.style.transform = ""; if (tutup) modal.close(); };
  modal.addEventListener("touchend", lepas); modal.addEventListener("touchcancel", lepas);
}
export async function jalankan(form, aksi, pesanGagal) {
  const btn = $("[type=submit]", form); btn.disabled = true;
  try { await aksi(); }
  catch (e) {
    const { toast } = await import("./util.js");
    toast(e.code === "permission-denied" ? "Akses ditolak oleh aturan Firestore. Pastikan firestore.rules terbaru sudah dipasang." : e.message || pesanGagal || "Gagal menyimpan.");
    btn.disabled = false;
  }
}

export function cincin(persen, ukuran = 46, warna = "#2563EB") {
  const keliling = 2 * Math.PI * 26;
  return `<svg width="${ukuran}" height="${ukuran}" viewBox="0 0 64 64" aria-hidden="true" style="flex:none"><circle cx="32" cy="32" r="26" fill="none" stroke="var(--soft-3)" stroke-width="8"/>
    ${persen ? `<circle class="cincin" cx="32" cy="32" r="26" fill="none" stroke="${warna}" stroke-width="8" stroke-linecap="round" transform="rotate(-90 32 32)" stroke-dasharray="${keliling}" stroke-dashoffset="${keliling * (1 - persen / 100)}" style="--keliling:${keliling}"/>` : ""}</svg>`;
}

export const field = (id, label, val = "", attr = "") => `<div><label class="lbl" for="${id}">${label}</label><input id="${id}" class="inp" value="${esc(val)}" ${attr}></div>`;
export const pilihan = (id, label, opsi, nilai) => `<div><label class="lbl" for="${id}">${label}</label><select id="${id}" class="inp">${opsi.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${sel(String(v), String(nilai))}>${esc(t)}</option>`; }).join("")}</select></div>`;

const GLIF = {
  ok: '<circle cx="16" cy="16" r="14" fill="#3FBF86"/><path d="m10 16.4 4.2 4.1L22 12.4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  bad: '<path d="M14.1 4.6a2.2 2.2 0 0 1 3.8 0l10.3 18a2.2 2.2 0 0 1-1.9 3.3H5.7a2.2 2.2 0 0 1-1.9-3.3z" fill="#EF4444"/><path d="M16 11.5v6" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="21.6" r="1.7" fill="#fff"/>',
  warn: '<circle cx="16" cy="16" r="14" fill="#F5A524"/><path d="M16 9.5v8" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="22.2" r="1.8" fill="#fff"/>',
  info: '<circle cx="16" cy="16" r="14" fill="#1DA1F2"/><path d="M16 14.5v8" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="9.9" r="1.8" fill="#fff"/>'
};
/** Alert gaya gambar 2. tipe: ok | bad | warn | info. aksi = HTML tombol (opsional). */
export const notif = (tipe, judul, isi = "", { aksi = "", tutup = false, kecil = true } = {}) =>
  `<div class="alert a-${tipe} ${kecil ? "kecil" : ""}" role="${tipe === "bad" ? "alert" : "status"}"><span class="a-ic"><svg viewBox="0 0 32 32" aria-hidden="true">${GLIF[tipe]}</svg></span>
  <div class="a-tx"><p class="a-jd">${judul}</p>${isi ? `<p class="a-is">${isi}</p>` : ""}${aksi ? `<div class="a-aksi">${aksi}</div>` : ""}</div>
  ${tutup ? `<button type="button" class="a-x" data-x aria-label="Tutup pesan">${ik("tutup")}</button>` : ""}</div>`;

/** Kerangka abu-abu saat data dimuat */
export const kerangka = () => `<div class="shell" style="padding-left:0"><main class="p-4 lg:p-8 space-y-5 max-w-7xl mx-auto" aria-busy="true" aria-label="Memuat data">
  <div class="skel" style="height:34px;width:min(320px,70%)"></div>
  <div class="skel" style="height:210px;border-radius:24px"></div>
  <div class="grid grid-cols-2 lg:grid-cols-6 2xl:grid-cols-5 gap-3 sm:gap-4">${Array.from({ length: 5 }, (_, i) => `<div class="card p-4 space-y-3 ${i < 3 ? "lg:col-span-2 2xl:col-span-1" : i === 3 ? "lg:col-span-3 2xl:col-span-1" : "col-span-2 lg:col-span-3 2xl:col-span-1"}"><div class="skel" style="height:12px;width:60%"></div><div class="skel" style="height:26px;width:80%"></div><div class="skel" style="height:10px;width:45%"></div></div>`).join("")}</div>
  <div class="grid lg:grid-cols-3 gap-4"><div class="card p-5 lg:col-span-2 space-y-4"><div class="skel" style="height:14px;width:40%"></div><div class="skel" style="height:150px"></div></div><div class="card p-5 space-y-4"><div class="skel" style="height:14px;width:50%"></div><div class="skel" style="height:10px"></div><div class="skel" style="height:10px"></div><div class="skel" style="height:10px"></div></div></div>
</main></div>`;
