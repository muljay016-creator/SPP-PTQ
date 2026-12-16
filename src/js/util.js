/* Utilitas umum: format, tanggal, terbilang, CSV, gambar, unduhan */
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const rp = n => "Rp " + Math.round(n || 0).toLocaleString("id-ID");
export const pad = n => String(n).padStart(2, "0");
export const hariIni = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const periodeKini = () => hariIni().slice(0, 7);
export const geser = (p, n) => { const [y, m] = p.split("-").map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
export const namaPeriode = p => `${BULAN[+p.slice(5) - 1]} ${p.slice(0, 4)}`;
export const tgl = s => s ? `${+s.slice(8, 10)} ${BULAN[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}` : "-";
export const validBulan = x => /^\d{4}-(0[1-9]|1[0-2])$/.test(x);
export const kelompokkan = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

/** ID unik, mis. TRX-20261212-9F3A01BC (acak kriptografis, bukan urutan) */
export const idUnik = awalan => {
  const a = crypto.getRandomValues(new Uint8Array(4));
  return `${awalan}-${hariIni().replaceAll("-", "")}-${[...a].map(x => x.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
};

export function terbilang(n) {
  const s = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
  const f = x => {
    if (x < 12) return s[x];
    if (x < 20) return f(x - 10) + " belas";
    if (x < 100) return f(Math.floor(x / 10)) + " puluh " + f(x % 10);
    if (x < 200) return "seratus " + f(x - 100);
    if (x < 1000) return f(Math.floor(x / 100)) + " ratus " + f(x % 100);
    if (x < 2000) return "seribu " + f(x - 1000);
    if (x < 1e6) return f(Math.floor(x / 1e3)) + " ribu " + f(x % 1e3);
    if (x < 1e9) return f(Math.floor(x / 1e6)) + " juta " + f(x % 1e6);
    if (x < 1e12) return f(Math.floor(x / 1e9)) + " miliar " + f(x % 1e9);
    return f(Math.floor(x / 1e12)) + " triliun " + f(x % 1e12);
  };
  const t = (n === 0 ? "nol" : f(Math.round(n))).replace(/\s+/g, " ").trim() + " rupiah";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function normalWA(v) {
  let d = String(v || "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return /^628\d{7,12}$/.test(d) ? d : null;
}

const GLIFA = {
  ok: '<circle cx="16" cy="16" r="14" fill="#3FBF86"/><path d="m10 16.4 4.2 4.1L22 12.4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  bad: '<path d="M14.1 4.6a2.2 2.2 0 0 1 3.8 0l10.3 18a2.2 2.2 0 0 1-1.9 3.3H5.7a2.2 2.2 0 0 1-1.9-3.3z" fill="#EF4444"/><path d="M16 11.5v6" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="21.6" r="1.7" fill="#fff"/>',
  warn: '<circle cx="16" cy="16" r="14" fill="#F5A524"/><path d="M16 9.5v8" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="22.2" r="1.8" fill="#fff"/>'
};
const JUDUL_TOAST = { ok: "Berhasil", bad: "Gagal", warn: "Periksa kembali" };
/** Pesan singkat bergaya alert. Jenis ditebak dari kalimatnya bila tidak diberikan. */
export function toast(msg, jenis, judul) {
  const t = jenis || (/tersimpan|berhasil|dibuat|diperbarui|dihapus|dibatalkan\.|disetel ulang|dikirim/i.test(msg) ? "ok" : /gagal|ditolak|peringatan|tidak termuat|tidak valid/i.test(msg) ? "bad" : "warn");
  const host = $("#toast"); if (!host) return;
  try { if (host.showPopover && !host.matches(":popover-open")) host.showPopover(); } catch { /* tanpa popover */ }
  const el = document.createElement("div");
  el.className = `alert a-${t}`; el.setAttribute("role", t === "bad" ? "alert" : "status");
  el.innerHTML = `<span class="a-ic"><svg viewBox="0 0 32 32" aria-hidden="true">${GLIFA[t]}</svg></span><div class="a-tx"><p class="a-jd"></p><p class="a-is"></p></div><button type="button" class="a-x" aria-label="Tutup pesan"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>`;
  el.querySelector(".a-jd").textContent = judul || JUDUL_TOAST[t]; el.querySelector(".a-is").textContent = msg;
  const tutup = () => { el.classList.add("pergi"); setTimeout(() => { el.remove(); if (!host.children.length) try { host.hidePopover?.(); } catch { /* abaikan */ } }, 220); };
  el.querySelector(".a-x").onclick = tutup;
  while (host.children.length >= 3) host.firstChild.remove();
  host.append(el); setTimeout(tutup, t === "bad" ? 7000 : 4500);
}
export const storage = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* abaikan */ } }
};

/** Tarif satu periode: nominal, diskon (persen/nominal) -> potongan & neto */
export function netoTarif(e) {
  const bruto = e.nominal || 0;
  let potongan = 0;
  if (e.diskonJenis === "persen") potongan = Math.round(bruto * (e.diskonNilai || 0) / 100);
  else if (e.diskonJenis === "nominal") potongan = e.diskonNilai || 0;
  potongan = Math.max(0, Math.min(bruto, potongan));
  return { bruto, potongan, neto: bruto - potongan, alasan: e.diskonAlasan || "", jenis: e.diskonJenis || "", nilai: e.diskonNilai || 0 };
}

/** "Rp 750.000" / "750,000" / 750000 -> 750000 ; selain itu NaN */
export function parseUang(v) {
  if (typeof v === "number") return Number.isFinite(v) ? Math.round(v) : NaN;
  const d = String(v ?? "").replace(/[^\d]/g, "");
  return d ? parseInt(d, 10) : NaN;
}

/** CSV -> array of array. Pemisah (, ; tab) dideteksi otomatis dari baris pertama. */
export function parseCSV(teks) {
  teks = String(teks).replace(/^﻿/, "");
  const baris1 = teks.split(/\r?\n/, 1)[0] || "";
  const sep = [";", "\t", ","].map(c => [c, baris1.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const out = []; let row = [], cell = "", q = false;
  for (let i = 0; i < teks.length; i++) {
    const c = teks[i];
    if (q) { if (c === '"') { if (teks[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && teks[i + 1] === "\n") i++; row.push(cell); cell = ""; out.push(row); row = []; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); out.push(row); }
  return out.filter(r => r.some(x => String(x).trim() !== ""));
}

const skrip = {};
/** Memuat skrip lokal sekali saja (xlsx, qrcode) */
export const muatSkrip = src => skrip[src] ??= new Promise((ok, gagal) => {
  const s = document.createElement("script"); s.src = src;
  s.onload = ok; s.onerror = () => { delete skrip[src]; gagal(new Error("Gagal memuat " + src)); };
  document.head.append(s);
});

export function unduhBlob(blob, nama) {
  const a = document.createElement("a"), url = URL.createObjectURL(blob);
  a.href = url; a.download = nama; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Perkecil gambar (logo/stempel) agar muat di dokumen Firestore (batas 1 MB) */
export function perkecilGambar(file, maks = 320) {
  return new Promise((ok, gagal) => {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) return gagal(new Error("Gunakan gambar PNG, JPG, atau WebP."));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const k = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const hasil = c.toDataURL("image/png");
      hasil.length > 400000 ? gagal(new Error("Gambar terlalu rumit. Gunakan gambar yang lebih sederhana.")) : ok(hasil);
    };
    img.onerror = () => { URL.revokeObjectURL(url); gagal(new Error("Gambar tidak dapat dibaca.")); };
    img.src = url;
  });
}

/* ---------- Splash dan tema ---------- */
export function tutupSplash() {
  const s = document.getElementById("splash"); if (!s) return;
  s.classList.add("selesai"); setTimeout(() => s.remove(), 450);
}
/** pilihan: "auto" | "terang" | "gelap" (disimpan per perangkat) */
export const pilihanTema = () => storage.get("spp_tema") || "auto";
export function terapkanTema(pil = pilihanTema()) {
  const gelap = pil === "gelap" || (pil === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.tema = gelap ? "gelap" : "terang";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", gelap ? "#0C0820" : "#5E00F8");
}
