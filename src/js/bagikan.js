/* Kirim kwitansi ke WhatsApp wali: gambar kwitansi dilukis di kanvas, lalu dibagikan lewat menu bagikan ponsel */
import { $, esc, rp, tgl, terbilang, normalWA, unduhBlob, toast } from "./util.js";
import { state, P, labelTrx } from "./core.js";
import { buka, ik, TITIK, notif } from "./ui.js";
import { pesanKwitansi, urlWA } from "./wa.js";

const muatGambar = src => new Promise(ok => { if (!src) return ok(null); const g = new Image(); g.onload = () => ok(g); g.onerror = () => ok(null); g.src = src; });
const kotakBulat = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };

function bungkus(c, teks, lebar) {
  const baris = []; let kini = "";
  for (const kata of String(teks).split(/\s+/)) { const coba = kini ? kini + " " + kata : kata; if (c.measureText(coba).width > lebar && kini) { baris.push(kini); kini = kata; } else kini = coba; }
  if (kini) baris.push(kini); return baris;
}

export async function gambarKwitansi(t) {
  const k = P(), W = 1080, M = 40, X = M + 48, LEBAR = W - 2 * M - 96;
  try { await Promise.all([document.fonts.load("800 44px 'Plus Jakarta Sans'"), document.fonts.load("400 28px Inter"), document.fonts.load("600 28px Inter")]); } catch { /* lanjut */ }
  const [logo, stempel, ttd] = await Promise.all([muatGambar(k.logo), muatGambar(k.stempel), muatGambar(k.ttd)]);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = 2400; const c = cv.getContext("2d");
  const F = (b, u, f = "Inter") => `${b} ${u}px ${f === "J" ? "'Plus Jakarta Sans', Inter" : "Inter"}, system-ui, sans-serif`;

  /* Kepala biru bergradasi */
  c.save(); kotakBulat(c, M, M, W - 2 * M, 2300, 36); c.clip();
  const g = c.createLinearGradient(M, M, W - M, M + 230); g.addColorStop(0, "#3B7BF5"); g.addColorStop(.45, "#2563EB"); g.addColorStop(1, "#0B1B3F");
  c.fillStyle = g; c.fillRect(M, M, W - 2 * M, 230); c.restore();
  c.fillStyle = "#fff"; kotakBulat(c, X, M + 56, 112, 112, 28); c.fill();
  if (logo) { const r = Math.min(88 / logo.width, 88 / logo.height); c.drawImage(logo, X + 56 - logo.width * r / 2, M + 112 - logo.height * r / 2, logo.width * r, logo.height * r); }
  else { c.save(); c.translate(X + 12, M + 68); c.scale(88 / 24, 88 / 24); c.beginPath(); TITIK.split(" ").forEach((p, i) => { const [a, b] = p.split(",").map(Number); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.closePath(); c.fillStyle = "#2563EB"; c.fill(); c.restore(); }
  c.fillStyle = "#fff"; c.textBaseline = "alphabetic"; c.font = F(800, 46, "J");
  const nama = bungkus(c, k.nama, LEBAR - 150); nama.slice(0, 2).forEach((s, i) => c.fillText(s, X + 140, M + 100 + i * 52));
  c.font = F(400, 24); c.fillStyle = "rgba(255,255,255,.85)"; const alamat = k.alamat || "Administrasi SPP"; c.fillText(bungkus(c, alamat, LEBAR - 150)[0], X + 140, M + 100 + Math.min(nama.length, 2) * 52 - (nama.length > 1 ? 4 : -2));

  let y = M + 230 + 70;
  c.textAlign = "center"; c.fillStyle = "#0B1B3F"; c.font = F(800, 40, "J"); c.fillText("KWITANSI PEMBAYARAN", W / 2, y); c.textAlign = "left"; y += 52;

  const sisa = t.sisaSetelah > 0, baris = [["No. kwitansi", t.id], ["Tanggal", tgl(t.tanggal)], ["Diterima dari", t.wali], ["Nama santri", `${t.nama} (${t.nis})`], ["Jenjang / kelas", t.kelas], ["Untuk", labelTrx(t)], ["Metode", t.metode], ["Status", sisa ? `Dicicil, sisa ${rp(t.sisaSetelah)}` : "LUNAS"]];
  for (const [l, v] of baris) {
    c.font = F(400, 27); c.fillStyle = "#55607A"; c.fillText(l, X, y);
    c.font = F(600, 29); c.fillStyle = l === "Status" && !sisa ? "#0F7B4B" : "#0B1220"; const bs = bungkus(c, v, LEBAR - 290);
    bs.forEach((s, i) => c.fillText(s, X + 290, y + i * 38)); y += Math.max(1, bs.length) * 38 + 14;
    c.strokeStyle = "#E6EEFF"; c.lineWidth = 2; c.beginPath(); c.moveTo(X, y - 26); c.lineTo(X + LEBAR, y - 26); c.stroke();
  }
  y += 14;
  c.fillStyle = "#E6EEFF"; kotakBulat(c, X, y, LEBAR, 120, 24); c.fill(); c.strokeStyle = "#2563EB"; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#55607A"; c.font = F(400, 24); c.fillText("Jumlah dibayar", X + 32, y + 40);
  c.fillStyle = "#1D4ED8"; c.font = F(800, 58, "J"); c.fillText(rp(t.jumlah), X + 32, y + 98);
  if (!sisa) { c.save(); c.translate(X + LEBAR - 130, y + 62); c.rotate(-.17); c.globalAlpha = .6; c.strokeStyle = c.fillStyle = "#0F7B4B"; c.lineWidth = 6; kotakBulat(c, -100, -38, 200, 76, 14); c.stroke(); c.font = F(800, 46, "J"); c.textAlign = "center"; c.fillText("LUNAS", 0, 16); c.restore(); }
  y += 120 + 44;
  c.font = `italic 400 27px Inter, system-ui, sans-serif`; c.fillStyle = "#3A455F";
  bungkus(c, `Terbilang: # ${terbilang(t.jumlah)} #`, LEBAR).forEach((s, i) => c.fillText(s, X, y + i * 38)); y += bungkus(c, `Terbilang: # ${terbilang(t.jumlah)} #`, LEBAR).length * 38 + 34;

  const atas = y;
  const kx = X + LEBAR - 300;
  c.textAlign = "center"; c.fillStyle = "#0B1220"; c.font = F(400, 25);
  c.fillText([k.kota, tgl(t.tanggal)].filter(Boolean).join(", "), kx + 150, atas + 20); c.fillText("Bendahara", kx + 150, atas + 54);
  if (stempel) c.drawImage(stempel, kx + 150 - 130, atas + 62, 130, 130);
  if (ttd) { const r = Math.min(190 / ttd.width, 110 / ttd.height); c.drawImage(ttd, kx + 150 - ttd.width * r / 2 + 30, atas + 72, ttd.width * r, ttd.height * r); }
  c.font = F(700, 26); c.fillText(k.bendahara || "(........................)", kx + 150, atas + 226); c.textAlign = "left";
  const lebarNama = c.measureText(k.bendahara || "(........................)").width; c.fillStyle = "#0B1220"; c.fillRect(kx + 150 - lebarNama / 2, atas + 232, lebarNama, 2);
  y = atas + 250 + 30;
  c.fillStyle = "#8792A8"; c.font = F(400, 20); c.textAlign = "center"; c.fillText(state.mode === "demo" ? "MODE DEMO: data contoh, bukan bukti pembayaran" : `Dibuat oleh aplikasi SPP ${k.nama}`, W / 2, y); c.textAlign = "left"; y += 36;

  /* Alas kartu dan latar, digambar di belakang isi */
  c.globalCompositeOperation = "destination-over"; c.fillStyle = "#fff"; kotakBulat(c, M, M, W - 2 * M, y - M, 36); c.fill();
  c.fillStyle = "#DCE8FF"; c.fillRect(0, 0, W, y + M); c.globalCompositeOperation = "source-over";
  const hasil = document.createElement("canvas"); hasil.width = W; hasil.height = y + M; hasil.getContext("2d").drawImage(cv, 0, 0);
  return new Promise(ok => hasil.toBlob(ok, "image/png"));
}

export async function kirimKwitansiWA(t) {
  if (!t || t.status !== "sah") return toast("Transaksi tidak dapat dikirim.");
  const s = state.santri.find(x => x.nis === t.nis), wa = s ? normalWA(s.wa) : null;
  buka("Kirim kwitansi ke WhatsApp", `<div id="kw-isi" class="text-center py-10"><span class="spin" aria-hidden="true"></span><p class="text-sm mt-3" style="color:var(--muted)">Menyiapkan gambar kwitansi…</p></div>`);
  let blob;
  try { blob = await gambarKwitansi(t); if (!blob) throw new Error(); } catch { $("#kw-isi").innerHTML = notif("bad", "Gambar kwitansi gagal dibuat", "Coba lagi, atau gunakan tombol Cetak Kwitansi."); return; }
  const berkas = new File([blob], `Kwitansi-${t.id}.png`, { type: "image/png" }), url = URL.createObjectURL(blob);
  const bisaBagi = !!(navigator.canShare && navigator.canShare({ files: [berkas] })), teks = pesanKwitansi(t);
  $("#kw-isi").className = "space-y-3"; $("#kw-isi").innerHTML = `
    <img src="${url}" alt="Pratinjau kwitansi ${esc(t.id)}" class="kw-gambar">
    ${wa ? "" : notif("warn", "Nomor WhatsApp wali tidak valid", "Perbaiki nomor di data santri, atau bagikan gambar ke kontak lain lewat tombol di bawah.")}
    <div class="grid gap-2">
      ${bisaBagi ? `<button type="button" class="btn btn-wa w-full" id="kw-bagi">${ik("chat")}Bagikan ke WhatsApp</button>` : ""}
      ${wa ? `<a class="btn ${bisaBagi ? "btn-o" : "btn-wa"} w-full" id="kw-chat" target="_blank" rel="noopener noreferrer" href="${esc(urlWA(wa, teks))}">${ik("chat")}Buka chat wali dengan pesan siap kirim</a>` : ""}
      <button type="button" class="btn btn-o w-full" id="kw-unduh">${ik("unduh")}Unduh gambar kwitansi</button>
    </div>
    <p class="text-xs" style="color:var(--muted)">${bisaBagi ? "Tombol hijau membuka menu bagikan ponsel dengan gambar terlampir. " : "Browser ini tidak bisa melampirkan gambar otomatis. "}Bila memakai tautan chat, unduh gambar lalu lampirkan sendiri di WhatsApp.</p>`;
  $("#kw-unduh").onclick = () => unduhBlob(blob, berkas.name);
  $("#kw-bagi")?.addEventListener("click", async () => { try { await navigator.share({ files: [berkas], text: teks, title: `Kwitansi ${t.id}` }); } catch (e) { if (e.name !== "AbortError") toast("Menu bagikan gagal dibuka. Gunakan tombol unduh."); } });
  $("#modal").addEventListener("close", () => URL.revokeObjectURL(url), { once: true });
}
