/* Halaman: login, kerangka aplikasi, dan semua tab */
import { $, $$, esc, rp, tgl, hariIni, geser, namaPeriode, BULAN, storage, toast, perkecilGambar, periodeKini, tutupSplash, terapkanTema, pilihanTema } from "./util.js";
import { state, P, layanan, pwa, configTerisi, periode, boleh, ringkasan, barisPeriode, kasBulan, pengeluaranBulan, jumlahkan, labelTrx, rincian, bulanTunggak, daftarBiaya, sesuaiJenjang, jenjangDari, simpanCachePengaturan, VERSI_APP, ditagih, baris, deretKpi, umurTunggakan, selisihTempo } from "./core.js";
import { ik, logo, bintang, TITIK, badge, kosong, tabel, sel, cocok, inisial, ringkas, potong, cincin, modal, notif, kerangka, riwayat } from "./ui.js";
import { formBayar, formBayarBiaya, formSantri, formBatal, formBatalBiaya, formBatalKeluar, formBiaya, formPengeluaran, formNaikKelas, formImpor, formWAMassal, formCek } from "./forms.js";
import { cetakKwitansi } from "./print.js";
import { bukaLaporan } from "./laporan.js";
import { kirimKwitansiWA } from "./bagikan.js";
import { eksporSantri, eksporTransaksi, eksporRekap, eksporBiaya, eksporKas, eksporSemua } from "./excel.js";
import { tautanWA, tautanWABiaya, sudahTerkirim, tandaiTerkirim, PENANDA, PENANDA_BIAYA, PENANDA_KWITANSI, TPL_BAWAAN, templat, contohWA, jenisOtomatis } from "./wa.js";

const NAV_GRUP = [["Utama", [["dashboard", "Beranda", "beranda"], ["santri", "Santri", "santri"], ["tunggakan", "Tagihan SPP", "jam"]]], ["Keuangan", [["transaksi", "Transaksi", "transaksi"], ["biaya", "Biaya Lain", "dokumen"], ["kas", "Kas Pondok", "dompetkas"]]], ["Sistem", [["pengaturan", "Pengaturan", "setelan"]]]];
const NAV_MOB = [["dashboard", "Beranda", "beranda"], ["santri", "Santri", "santri"], ["tunggakan", "Tagihan", "jam"], ["transaksi", "Transaksi", "transaksi"], ["lainnya", "Lainnya", "menu"]];
const DI_LAINNYA = ["biaya", "kas", "pengaturan", "lainnya"];
const JUDUL = { dashboard: "Ringkasan Keuangan", santri: "Data Santri", tunggakan: "Tagihan SPP", biaya: "Biaya Lain", transaksi: "Riwayat Transaksi", kas: "Kas Pondok", pengaturan: "Pengaturan", lainnya: "Menu Lainnya" };
const SUB = { dashboard: "Pantau pembayaran SPP dan tindak lanjut tagihan santri.", santri: "Kelola data santri dan lihat status SPP bulan ini.", tunggakan: "Pantau sisa tagihan dan ingatkan wali santri.", biaya: "Tagihan seragam, kegiatan, dan biaya di luar SPP.", transaksi: "Semua pembayaran yang sudah dicatat.", kas: "Pemasukan, pengeluaran, dan saldo kas pondok.", pengaturan: "Identitas pondok, template pesan, dan tampilan.", lainnya: "Fitur lain yang tidak muncul di bilah bawah." };
const TANPA_FILTER = ["pengaturan", "lainnya"];

/* ===================== Login ===================== */
export function layarLogin(err = "") {
  tutupSplash();
  const demo = state.mode === "demo", nama = P().nama;
  $("#app").innerHTML = `
  <main class="masuk">
    <div class="masuk-merek anim">${logo(44)}<div><b>${esc(nama)}</b><span>Pencatatan SPP santri</span></div></div>
    <section class="masuk-kartu anim" aria-labelledby="jdl-masuk">
      <header><h1 id="jdl-masuk">Ahlan Wa Sahlan</h1><p>${demo ? "Masuk untuk mencoba aplikasi." : "Masuk dengan akun pondok Anda."}</p></header>
      ${err ? notif("bad", "Tidak bisa masuk", esc(err)) : ""}
      <form id="login" class="space-y-4" novalidate>
        <div><label class="lbl" for="email">Email</label><input class="inp" id="email" type="email" autocomplete="username" placeholder="Email Anda" ${demo ? "" : "required"}></div>
        <div><label class="lbl" for="pass">Password</label>
          <div class="ada-ikon kanan"><input class="inp" id="pass" type="password" autocomplete="current-password" placeholder="Password Anda" ${demo ? "" : "required"}><button type="button" id="lihat-pass" class="ikon-akhir" aria-label="Tampilkan password" aria-pressed="false">${ik("mata")}</button></div></div>
        <div class="masuk-baris"><label class="masuk-ingat"><input type="checkbox" class="chk" id="ingat" checked>Ingat saya</label><button type="button" class="btn-link" id="lupa">Lupa password?</button></div>
        <button class="btn btn-p w-full" type="submit">Masuk</button>
        ${demo ? `<p class="masuk-catatan">Mode Demo: kolom boleh dikosongkan. Tulis <b>admin</b> di email untuk masuk sebagai Pimpinan (hanya lihat).</p>` : ""}
      </form>
      <label class="masuk-demo"><span>Mode Demo (data di browser ini)</span><input id="mode" type="checkbox" class="chk" ${demo ? "checked" : ""} ${configTerisi ? "" : "disabled"}></label>
      ${configTerisi ? "" : `<p class="masuk-catatan">Isi <code>firebaseConfig</code> di berkas <code>config.js</code> untuk mengaktifkan mode Firebase.</p>`}
      <p class="masuk-catatan">Butuh bantuan? Hubungi pengurus PTQ.</p>
    </section>
  </main>`;
  $("#lihat-pass")?.addEventListener("click", e => { const i = $("#pass"), t = i.type === "password"; i.type = t ? "text" : "password"; e.currentTarget.setAttribute("aria-pressed", t); e.currentTarget.setAttribute("aria-label", t ? "Sembunyikan password" : "Tampilkan password"); });
  $("#mode").onchange = e => { storage.set("spp_mode", e.target.checked ? "demo" : "firebase"); location.reload(); };
  $("#login").addEventListener("submit", async e => {
    e.preventDefault(); const btn = $("[type=submit]", e.target), email = $("#email").value.trim();
    if (demo) {
      const admin = /admin|pimpinan/i.test(email);
      state.user = { role: admin ? "admin" : "bendahara", nama: admin ? "Pimpinan Demo" : "Bendahara Demo" };
      state.tab = "dashboard"; return muatData();
    }
    if (!email || !$("#pass").value) return toast("Isi email dan password terlebih dahulu.");
    btn.disabled = true;
    try { await layanan.toko.auth.masuk(email, $("#pass").value, $("#ingat").checked); }
    catch { btn.disabled = false; toast("Gagal masuk. Periksa email, password, dan koneksi."); }
  });
  $("#lupa").onclick = async () => {
    if (demo) return toast("Mode Demo tidak memakai akun sungguhan.");
    const email = $("#email").value.trim();
    if (!email) { $("#email").focus(); return toast("Tulis email Anda dulu, lalu tekan Lupa password."); }
    try { await layanan.toko.auth.lupa(email); toast(`Tautan pengaturan ulang password dikirim ke ${email}. Periksa kotak masuk dan folder spam.`, "ok"); }
    catch { toast("Tautan tidak bisa dikirim. Periksa alamat email dan koneksi."); }
  };
}

/* ===================== Kerangka ===================== */
export function pindah(tab, dariRiwayat = false) {
  const beda = tab !== state.tab; const urut = ["dashboard", "santri", "tunggakan", "transaksi", "biaya", "kas", "pengaturan", "lainnya"]; document.body.dataset.arah = urut.indexOf(tab) >= urut.indexOf(state.tab) ? "1" : "-1"; state.tab = tab; state.cari = ""; state.anim = true; document.body.classList.remove("has-print");
  if (beda && !dariRiwayat) history.pushState({ tab }, "");
  render(); scrollTo(0, 0);
}
/* Tombol Back Android: tutup dialog dulu, lalu kembali ke tab sebelumnya */
addEventListener("popstate", e => {
  if (riwayat.lewati > 0) { riwayat.lewati--; return; }
  if (riwayat.dialog) { riwayat.dialog = false; modal.close(); return; }
  if (popBuka) tutupProfil();
  const tab = e.state?.tab;
  if (state.user && tab && tab !== state.tab) pindah(tab, true);
});

export function render() {
  if (!state.user) return;
  tutupSplash(); tutupProfil(); tutupNotif();
  const belum = barisPeriode().filter(r => r.sisa).length, p = P(), namaPendek = (p.nama || "").replace(/^PTQ\s+/i, "");
  const notif_ = daftarNotif(), belumBaca = notif_.filter(n => !sudahDibaca(n.id)).length;
  const aktif = (id, mob) => mob && id === "lainnya" ? DI_LAINNYA.includes(state.tab) : state.tab === id;
  const nav = (daftar, mob) => daftar.map(([id, nama, ikon]) =>
    `<button class="nav-btn ${mob ? "relative rounded-xl font-semibold flex-1 flex flex-col items-center gap-1 py-2 text-[11px]" : ""}" data-tab="${id}" ${aktif(id, mob) ? 'aria-current="page"' : ""} ${mob ? "" : `title="${nama}"`}><span class="text-lg flex">${ik(ikon)}</span>${mob ? nama : `<span class="sb-teks">${nama}</span>`}${id === "tunggakan" && belum ? `<span class="num ${mob ? "badge bad absolute top-1 right-3" : "sb-hitung"}">${belum}</span>` : ""}</button>`).join("");
  const tahunKini = new Date().getFullYear(), tahunList = [...new Set([tahunKini - 2, tahunKini - 1, tahunKini, tahunKini + 1, state.tahun])].sort();
  const filter = !TANPA_FILTER.includes(state.tab), pakaiJenjang = !["kas"].includes(state.tab);
  const rail = document.body.classList.contains("rail");
  const grup = NAV_GRUP.map(([nm, ds], i) => `<p class="sb-grup ${i ? "" : "pertama"}"><span>${nm}</span></p>${nav(ds, false)}`).join("");
  $("#app").innerHTML = `
  <aside class="sb" aria-label="Navigasi samping">
    <div class="sb-atas">${logo(40)}<div class="sb-nama"><p class="text-[15px]">SPP PTQ</p><p class="text-xs" style="color:var(--muted)">${esc(namaPendek)}</p></div><button class="sb-lipat" data-lipat aria-label="${rail ? "Lebarkan" : "Ciutkan"} menu samping" title="${rail ? "Lebarkan" : "Ciutkan"} menu">${ik("kiri")}</button></div>
    <div class="sb-gulir"><nav aria-label="Menu utama">${grup}</nav></div>
    <div class="sb-kartu">
      <div class="flex items-center gap-3"><span class="lingkar">${ik("kilat")}</span><div class="min-w-0"><p class="text-xs" style="color:var(--muted)">Periode ini</p><p class="font-bold text-sm display">${namaPeriode(periode())}</p></div></div>
      <p class="text-sm mt-3" style="color:var(--nav-ink)">${belum ? `<b class="num">${belum}</b> santri belum lunas SPP.` : "Semua santri sudah lunas. Alhamdulillah."}</p>
      ${belum ? `<button class="btn btn-p w-full mt-3" data-tab="tunggakan">${ik("jam")}Lihat tagihan</button>` : ""}
    </div>
    ${belum ? `<button class="sb-bolt" data-tab="tunggakan" aria-label="${belum} santri belum lunas, buka tagihan" title="${belum} santri belum lunas">${ik("kilat")}<i></i></button>` : ""}
    <button class="sb-profil" data-profil aria-haspopup="menu" aria-expanded="false"><span class="ava-ikon" aria-hidden="true">${ik("orang")}</span>
      <span class="sb-teks min-w-0 flex-1"><span class="block text-sm font-semibold truncate" style="color:var(--head)">${esc(state.user.nama)}</span><span class="block text-xs" style="color:var(--muted)">${boleh() ? "Bendahara" : "Hanya lihat"}${state.mode === "demo" ? " (Demo)" : ""}</span></span>
      <span class="sb-teks" style="color:var(--muted)">${ik("titik3")}</span></button>
  </aside>
  <div class="shell pb-28 lg:pb-10">
    <header class="kisi lg:hidden px-4 py-3.5 flex items-center gap-3">
      ${logo(40, "gelap")}<div class="min-w-0 flex-1"><p class="display font-bold truncate leading-tight">SPP PTQ</p><p class="text-xs opacity-80 truncate">${esc(namaPendek)}</p></div>
      ${tombolBel(belumBaca)}
    </header>
    <main class="p-4 lg:p-8 space-y-5 max-w-7xl mx-auto">
      <div class="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div><h1 class="judul-halaman">${state.tab === "dashboard" ? 'Ringkasan<span class="hidden lg:inline"> Keuangan</span>' : JUDUL[state.tab]}</h1><p class="sub-halaman">${SUB[state.tab] || ""}</p></div>
        <div class="flex flex-wrap gap-2 items-center xl:justify-end hdr-aksi">
          ${filter ? `${pakaiJenjang ? `<select id="f-kelas" class="inp pil-kelas" aria-label="Pilih kelas">${opsiKelas()}</select>` : ""}
          <div class="pil-periode">${ik("kalender")}<select id="f-bulan" aria-label="Bulan">${BULAN.map((b, i) => `<option value="${i + 1}" ${sel(i + 1, state.bulan)}>${b}</option>`).join("")}</select><select id="f-tahun" class="num" aria-label="Tahun">${tahunList.map(y => `<option ${sel(y, state.tahun)}>${y}</option>`).join("")}</select></div>` : ""}
          ${state.tab === "kas" ? `<button class="btn btn-o btn-hp-ikon" id="ekspor" aria-label="Ekspor" title="Ekspor">${ik("unduh")}<span class="teks-btn">Ekspor</span></button><button class="btn btn-o btn-hp-ikon" id="lap-kas" aria-label="Cetak laporan kas" title="Cetak laporan kas">${ik("cetak")}<span class="teks-btn">Cetak</span></button>${boleh() ? `<button class="btn btn-p btn-catat" id="keluar-baru">${ik("tambah")}<span>Catatan Pengeluaran</span></button>` : ""}` : ""}
          ${state.tab === "tunggakan" ? `<button class="btn btn-p btn-cetak" id="rekap" aria-label="Cetak laporan" title="Cetak laporan">${ik("cetak")}<span class="teks-cetak">Cetak Laporan</span></button>` : ""}
          <span class="hidden lg:contents">${tombolBel(belumBaca)}</span>
        </div>
      </div>
      <div id="isi" class="space-y-5 ${state.anim ? "anim" : ""}"></div>
    </main>
  </div>
  <nav class="tabbar lg:hidden fixed bottom-0 inset-x-0 flex gap-1 px-2 pt-1.5 pb-[max(.4rem,env(safe-area-inset-bottom))] z-40" aria-label="Menu utama">${nav(NAV_MOB, true)}</nav>`;

  $("[data-lipat]").onclick = () => { document.body.classList.toggle("rail"); storage.set("spp_rail", document.body.classList.contains("rail") ? "1" : "0"); render(); };
  $("[data-profil]").onclick = e => { e.stopPropagation(); bukaProfil(e.currentTarget); };

  const animasi = state.anim; state.anim = false;
  if (animasi) { setTimeout(() => $("#isi")?.classList.remove("anim"), 1400); }
  $$("[data-tab]").forEach(b => b.onclick = () => pindah(b.dataset.tab));
  $("#f-bulan") && ($("#f-bulan").onchange = e => { state.bulan = +e.target.value; state.anim = true; render(); });
  $("#f-tahun") && ($("#f-tahun").onchange = e => { state.tahun = +e.target.value; state.anim = true; render(); });
  $("#f-kelas") && ($("#f-kelas").onchange = e => { const v = e.target.value; if (v.startsWith("K:")) { state.kelas = v.slice(2); state.jenjang = state.kelas.split(" ")[0]; } else { state.kelas = ""; state.jenjang = v.slice(2); } state.anim = true; fSantri.hal = 1; render(); });
  $$("[data-bel]").forEach(b => b.onclick = e => { e.stopPropagation(); bukaNotif(b); });
  $$("[data-keluar]").forEach(b => b.onclick = keluar);
  HALAMAN[state.tab]();
  hitungNaik(animasi); pasangTarik();
}

/** Angka KPI menghitung: dari 0 saat halaman dibuka, dari nilai sebelumnya (naik atau turun) saat data berubah. */
const kpiLama = {};
function hitungNaik(baru = true) {
  const gerak = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  $$("[data-hitung]").forEach((el, i) => {
    const akhir = +el.dataset.hitung, kunci = state.tab + ":" + i, tulis = el.dataset.rp ? rp : n => String(Math.round(n));
    const lama = kpiLama[kunci]; kpiLama[kunci] = akhir;
    const awal = lama === undefined ? (baru ? 0 : akhir) : lama;
    if (!gerak || awal === akhir) { el.textContent = tulis(akhir); return; }
    el.classList.add(akhir < awal ? "turun" : "naik"); setTimeout(() => el.classList.remove("turun", "naik"), 1100);
    const mulai = performance.now();
    const langkah = kini => { const k = Math.min(1, (kini - mulai) / 900); el.textContent = tulis(awal + (akhir - awal) * (1 - (1 - k) ** 3)); if (k < 1 && el.isConnected) requestAnimationFrame(langkah); };
    el.textContent = tulis(awal); requestAnimationFrame(langkah);
  });
}

let popBuka = null;
function tutupProfil() { popBuka?.remove(); popBuka = null; $("[data-profil]")?.setAttribute("aria-expanded", "false"); }

/* ---------- Pemberitahuan ---------- */
const opsiKelas = () => { const ada = [...new Set(state.santri.map(x => `${x.jenjang} ${x.kelas}`))].sort((a, b) => a.localeCompare(b, "id", { numeric: true })), nilai = state.kelas ? "K:" + state.kelas : "J:" + state.jenjang;
  return [["J:Semua", "Pilih Kelas"], ["J:SMP", "Semua SMP"], ["J:SMK", "Semua SMK"], ...ada.map(k => ["K:" + k, k])].map(([v, t]) => `<option value="${esc(v)}" ${v === nilai ? "selected" : ""}>${esc(t)}</option>`).join(""); };
const tombolBel = n => `<button type="button" class="tombol-bel" data-bel aria-haspopup="dialog" aria-label="Pemberitahuan${n ? `, ${n} belum dibaca` : ""}">${ik("bel")}${n ? `<b class="num">${n > 9 ? "9+" : n}</b>` : ""}</button>`;
const sudahDibaca = id => { try { return (JSON.parse(localStorage.getItem("spp_notif_dibaca") || "[]")).includes(id); } catch { return false; } };
const tandaiDibaca = ids => { try { localStorage.setItem("spp_notif_dibaca", JSON.stringify([...new Set([...(JSON.parse(localStorage.getItem("spp_notif_dibaca") || "[]")), ...ids])].slice(-60))); } catch { /* abaikan */ } };
function daftarNotif() {
  const hasil = [], pk = P(), kini = periodeKini(), tempo = selisihTempo(kini), belumKini = boleh() ? barisPeriode(kini).filter(x => x.sisa > 0) : [];
  if (belumKini.length && tempo >= 0 && tempo <= pk.hariPengingat) hasil.push({ id: `tempo-${kini}`, tipe: "info", judul: `SPP ${namaPeriode(kini)} jatuh tempo ${tempo === 0 ? "hari ini" : tempo === 1 ? "besok" : `${tempo} hari lagi`}`, isi: `${belumKini.length} santri belum lunas. Kirim pengingat sopan ke wali.`, aksi: "Kirim pengingat", fn: () => formWAMassal(kini, "sebelum") });
  else if (belumKini.length && tempo < 0) hasil.push({ id: `lewat-${kini}`, tipe: "warn", judul: `SPP ${namaPeriode(kini)} sudah lewat jatuh tempo`, isi: `${belumKini.length} santri belum lunas.`, aksi: "Lihat tagihan", fn: () => pindah("tunggakan") });
  const u = umurTunggakan(periode()); if (u.b4?.n) hasil.push({ id: `lama-${periode()}-${u.b4.n}`, tipe: "bad", judul: `${u.b4.n} santri menunggak lebih dari 3 bulan`, isi: `Total ${rp(u.b4.rp)}. Sebaiknya hubungi wali secara langsung.`, aksi: "Lihat tagihan", fn: () => pindah("tunggakan") });
  if (boleh() && !(pk.alamat && pk.bendahara)) hasil.push({ id: "identitas", tipe: "warn", judul: "Lengkapi identitas pondok", isi: "Alamat dan nama bendahara belum diisi, jadi kop dan tanda tangan kwitansi masih kosong.", aksi: "Buka pengaturan", fn: () => pindah("pengaturan") });
  if (state.mode === "demo") hasil.push({ id: "demo", tipe: "info", judul: "Mode Demo aktif", isi: "Data hanya tersimpan di browser ini. Jangan dipakai untuk uang sungguhan." });
  return hasil;
}
let popNotif = null;
function tutupNotif() { popNotif?.remove(); popNotif = null; $$("[data-bel]").forEach(b => b.setAttribute("aria-expanded", "false")); }
function bukaNotif(btn) {
  if (popNotif) return tutupNotif();
  const daftar = daftarNotif(), el = document.createElement("div"); el.className = "pop pop-notif"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Pemberitahuan");
  el.innerHTML = `<div class="kepala"><b class="display">Pemberitahuan</b><span class="text-xs" style="color:var(--muted)">${daftar.length} item</span></div>
    ${daftar.length ? daftar.map((n, i) => `<div class="notif-item ${n.tipe}"><span class="ikon-kotak ${n.tipe === "bad" ? "merah" : n.tipe === "warn" ? "kuning" : "info"}">${ik(n.tipe === "info" ? "kilat" : "awas")}</span><div class="min-w-0 flex-1"><p class="font-semibold text-sm leading-snug">${esc(n.judul)}</p><p class="text-xs mt-0.5" style="color:var(--muted)">${esc(n.isi)}</p>${n.aksi ? `<button class="btn btn-o mt-2" data-n="${i}">${esc(n.aksi)}</button>` : ""}</div></div>`).join("") : `<p class="p-5 text-sm text-center" style="color:var(--muted)">Tidak ada pemberitahuan. Semua aman, alhamdulillah.</p>`}`;
  document.body.append(el); popNotif = el; btn.setAttribute("aria-expanded", "true");
  const r = btn.getBoundingClientRect(), lebar = Math.min(380, innerWidth - 24); el.style.width = lebar + "px"; el.style.top = Math.min(r.bottom + 8, innerHeight - 120) + "px"; el.style.left = Math.max(12, Math.min(r.right - lebar, innerWidth - lebar - 12)) + "px";
  $$("[data-n]", el).forEach(b => b.onclick = () => { const n = daftar[+b.dataset.n]; tutupNotif(); n.fn(); });
  tandaiDibaca(daftar.map(n => n.id)); $$("[data-bel] b").forEach(x => x.remove());
}
document.addEventListener("click", e => { if (popNotif && !popNotif.contains(e.target) && !e.target.closest("[data-bel]")) tutupNotif(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && popNotif) tutupNotif(); });
function bukaProfil(btn) {
  if (popBuka) return tutupProfil();
  const el = document.createElement("div"); el.className = "pop"; el.setAttribute("role", "menu");
  el.innerHTML = `<div class="kepala"><span class="ava-ikon" aria-hidden="true">${ik("orang")}</span><div class="min-w-0"><p class="font-semibold text-sm truncate" style="color:var(--head)">${esc(state.user.nama)}</p><p class="text-xs" style="color:var(--muted)">${boleh() ? "Bendahara" : "Pimpinan, hanya lihat"}${state.mode === "demo" ? ", Mode Demo" : ""}</p></div></div>
    <button role="menuitem" data-ke="pengaturan">${ik("setelan")}Pengaturan</button><hr><button role="menuitem" data-ke-keluar>${ik("keluar")}Keluar</button>`;
  document.body.append(el); popBuka = el; btn.setAttribute("aria-expanded", "true");
  el.querySelector("[data-ke]").onclick = () => { tutupProfil(); pindah("pengaturan"); };
  el.querySelector("[data-ke-keluar]").onclick = () => { tutupProfil(); keluar(); };
  el.querySelector("button").focus();
}
document.addEventListener("click", e => { if (popBuka && !popBuka.contains(e.target)) tutupProfil(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && popBuka) { tutupProfil(); $("[data-profil]")?.focus(); } });
if (storage.get("spp_rail") === "1") document.body.classList.add("rail");

const tombol = (id, ikon, teks, kelas = "btn-o") => `<button class="btn ${kelas}" id="${id}">${ik(ikon)}${teks}</button>`;
const toolbar = (cariTeks, kanan) => `
  <div class="toolbar-kartu">
    <div class="ada-ikon w-full lg:max-w-sm">${ik("cari")}<input id="cari" class="inp" type="search" placeholder="${cariTeks}" value="${esc(state.cari)}" aria-label="Cari"></div>
    <div class="toolbar-aksi">${kanan}</div>
  </div><div id="daftar" class="space-y-4"></div>`;
function pasangCari(gambar) { $("#cari").oninput = e => { state.cari = e.target.value; fSantri.hal = 1; gambar(); }; gambar(); }
const klik = (id, f) => { const el = $("#" + id); if (el) el.onclick = f; };
const grid3 = isi => `<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">${isi}</div>`;

function pasangAksi() {
  $$("[data-bayar]").forEach(b => b.onclick = () => formBayar(b.dataset.bayar));
  $$("[data-bayar-biaya]").forEach(b => b.onclick = () => formBayarBiaya(b.dataset.bayarBiaya));
  $$("[data-edit]").forEach(b => b.onclick = () => formSantri(b.dataset.edit));
  $$("[data-kwitansi]").forEach(b => b.onclick = () => cetakKwitansi(state.trx.find(t => t.id === b.dataset.kwitansi)));
  $$("[data-kirim-wa]").forEach(b => b.onclick = () => kirimKwitansiWA(state.trx.find(t => t.id === b.dataset.kirimWa)));
  $$("[data-batal]").forEach(b => b.onclick = () => formBatal(b.dataset.batal));
  $$("[data-batal-biaya]").forEach(b => b.onclick = () => formBatalBiaya(b.dataset.batalBiaya));
  $$("[data-batal-keluar]").forEach(b => b.onclick = () => formBatalKeluar(b.dataset.batalKeluar));
  $$("[data-wa]").forEach(a => a.addEventListener("click", () => { tandaiTerkirim(a.dataset.wa); a.closest("article")?.querySelector(".wa-tanda")?.classList.remove("hidden"); }));
}

/* ===================== Halaman ===================== */
const fBiaya = { hal: 1, q: "" };
const fTrx = { metode: "", hal: 1, q: "" };
const fTagih = { status: "" };
const fSantri = { kelas: "", beasiswa: "semua", hal: 1 };
const HALAMAN = {
  dashboard() {
    const r = ringkasan(), p = periode(), persenRp = r.tagihan ? Math.round(r.terbayar / r.tagihan * 100) : 0;
    const masukSemua = jumlahkan(kasBulan(p, true)), keluar = r.keluar;
    let i = 0;
    const peta = ["SMP", "SMK"].map(j => {
      const rows = r.rows.filter(x => x.s.jenjang === j);
      return rows.length ? `<div><p class="text-xs font-semibold opacity-75 mb-1.5">${j}, ${rows.filter(x => x.status === "Lunas").length} dari ${rows.length} lunas</p><div class="flex flex-wrap gap-1">${rows.map(x =>
        `<button class="bintang" style="--i:${Math.min(i++, 40)}" data-bintang="${esc(x.s.nis)}" aria-pressed="false" title="${esc(x.s.nama)}: ${x.status}" aria-label="${esc(x.s.nama)}: ${x.status}"><svg viewBox="0 0 24 24"><polygon class="${x.status === "Lunas" ? "s-lunas" : x.status === "Cicilan" ? "s-cicil" : "s-belum"}" points="${TITIK}" stroke-width="1"/></svg></button>`).join("")}</div></div>` : "";
    }).join("");
    const { d } = deretKpi(p), lalu = d[d.length - 2], target = P().targetLancar;
    const spark = (nilai, warna = "#2563EB") => {
      const w = 84, h = 30, mx = Math.max(...nilai), mn = Math.min(...nilai), rg = mx - mn || 1;
      const t = nilai.map((x, i) => [i / (nilai.length - 1) * (w - 6) + 3, h - 4 - (x - mn) / rg * (h - 8)]);
      return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${t.map(q => q.map(n => n.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="${warna}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${t.at(-1)[0].toFixed(1)}" cy="${t.at(-1)[1].toFixed(1)}" r="3" fill="${warna}"/></svg>`;
    };
    /** Panah perubahan dibanding bulan lalu. naikBaik=false untuk tunggakan (turun itu bagus). poin=true untuk persentase. */
    const delta = (kini, lal, naikBaik = true, poin = false) => {
      if (lal === 0 && kini === 0) return `<span class="delta net">tetap</span>`;
      if (lal === 0 && !poin) return `<span class="delta net">baru</span>`;
      const sel = poin ? kini - lal : Math.round((kini - lal) / lal * 100);
      if (sel === 0) return `<span class="delta net">tetap</span>`;
      return `<span class="delta ${(sel > 0) === naikBaik ? "baik" : "buruk"}" title="Dibandingkan dengan seluruh bulan lalu">${sel > 0 ? "▲" : "▼"} ${Math.abs(sel)}${poin ? " poin" : "%"}</span>`;
    };
    const kpi = ({ judul, nilai, angka, uang, ket, kanan, dl, ke, hitung = true, kelas = "" }) => `<button type="button" class="card lift kpi text-left min-w-0 ${kelas}" data-ke="${ke}" aria-label="${judul}, buka rincian">
      <span class="flex items-start justify-between gap-2"><span class="kpi-judul">${judul}</span>${kanan}</span>
      <span class="display num block kpi-nilai" ${hitung ? `data-hitung="${angka}" ${uang ? 'data-rp="1"' : ""}` : ""}>${nilai}</span>
      <span class="num block kpi-ket">${ket}</span>
      <span class="block mt-2">${dl}</span></button>`;
    const warnaLancar = r.persen >= target ? "#0F7B4B" : r.persen >= target - 15 ? "#F5A524" : "#EF4444";
    const status = r.persen >= target ? "Target tercapai" : `Target ${target}%`;
    const umur = umurTunggakan(p), selTempo = selisihTempo(periodeKini()), pk = P();
    const pengingat = boleh() && selTempo >= 0 && selTempo <= pk.hariPengingat ? barisPeriode(periodeKini()).filter(x => x.sisa > 0) : [];
    const kotak = (n, c = "") => `<span class="ikon-kotak grid ${c}">${ik(n)}</span>`;
    const bulan6 = [-5, -4, -3, -2, -1, 0].map(n => { const q = geser(p, n); return { q, v: jumlahkan(kasBulan(q)) }; });
    const maks = Math.max(1, ...bulan6.map(x => x.v));
    const metode = [["Tunai", "uang", "#2563EB"], ["Transfer BSI", "dompet", "#0B1B3F"], ["QRIS", "qr", "#60A5FA"]].map(([nama, ikon, warna]) => ({ nama, ikon, warna, v: jumlahkan(r.kas.filter(t => t.metode === nama)) }));
    const terbaru = r.kas.slice().sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id.localeCompare(a.id)).slice(0, 5);
    const besar = r.rows.filter(x => x.sisa).map(x => ({ ...x, total: bulanTunggak(x.s).reduce((a, y) => a + y.sisa, 0) })).sort((a, b) => b.total - a.total).slice(0, 5);
    const identitasKosong = boleh() && !(P().alamat && P().bendahara);

    $("#isi").innerHTML = `
      <section class="hero kisi p-5 sm:p-7 flex flex-col gap-5">
        <span class="chip-gelap">SPP / ${namaPeriode(p).toUpperCase()}</span>
        <h2 class="text-xl sm:text-4xl font-extrabold leading-tight">${r.aktif ? `${r.lunas} dari ${r.aktif} santri sudah melunasi SPP` : "Belum ada tagihan pada periode ini"}</h2>
        <div><div class="flex items-center justify-between text-sm font-semibold mb-2"><span>Tingkat pelunasan</span><b class="num">${r.persen}%</b></div>
          <div class="meter"><i style="width:${r.persen}%"></i></div></div>
      </section>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        ${kpi({ judul: "SPP diterima", nilai: rp(r.masukSpp), angka: r.masukSpp, uang: true, ket: `Target ${rp(r.tagihan)}`, kanan: kotak("dompet"), dl: delta(r.masukSpp, lalu.masuk), sp: "", ke: "transaksi" })}
        ${kpi({ judul: "Tunggakan Belum Bayar", nilai: rp(r.sisa), angka: r.sisa, uang: true, ket: `${r.aktif - r.lunas} santri belum lunas`, kanan: kotak("jam", "kuning"), dl: delta(r.sisa, lalu.sisa, false), sp: "", ke: "tunggakan" })}
        ${kpi({ judul: "Sudah Lunas", nilai: r.persen + "%", angka: r.persen, ket: `Target ${target}%`, kanan: kotak("check", "hijau"), dl: delta(r.persen, lalu.persen, true, true), sp: "", ke: "tunggakan", hitung: false })}
        ${kpi({ judul: "Total Santri", nilai: r.aktif + " Santri", angka: r.aktif, ket: ["SMP", "SMK"].map(j => `${j} ${r.rows.filter(x => x.s.jenjang === j).length}`).join(", "), kanan: kotak("santri", "info"), dl: r.aktif === lalu.aktif ? `<span class="delta tetap">stabil</span>` : delta(r.aktif, lalu.aktif), sp: "", ke: "santri", hitung: false })}
      </div>
      <div class="grid lg:grid-cols-3 gap-4">
        <section class="card p-5 lg:col-span-2"><h2 class="judul-kartu">Tren pembayaran</h2><p class="sub-kartu">Penerimaan bulanan · ${BULAN[+bulan6[0].q.slice(5) - 1].slice(0, 3)}–${BULAN[+p.slice(5) - 1].slice(0, 3)} ${p.slice(0, 4)}</p>
          <div class="tren"><div class="tren-y" aria-hidden="true">${[1, 2 / 3, 1 / 3, 0].map(f => `<span class="num">${f ? ringkas(Math.round(maks * f)) : "0"}</span>`).join("")}</div>
          <div class="batang">${bulan6.map(x => `<div title="${namaPeriode(x.q)}: ${rp(x.v)}"><span class="num text-[11px] font-semibold whitespace-nowrap">${ringkas(x.v)}</span><i style="height:${Math.max(3, x.v / maks * 140)}px"></i><span class="text-xs" style="color:var(--muted)">${BULAN[+x.q.slice(5) - 1].slice(0, 3)}</span></div>`).join("")}</div></div></section>
        <section class="card p-5 space-y-4"><div><h2 class="judul-kartu">Metode pembayaran</h2><p class="sub-kartu">Komposisi penerimaan bulan ini</p></div>
          ${metode.map(m => { const pr = r.masuk ? Math.round(m.v / r.masuk * 100) : 0; return `<div><div class="flex items-center justify-between gap-2 text-sm"><span class="flex items-center gap-2">${ik(m.ikon)}${m.nama}</span><b class="num">${rp(m.v)}</b></div>
            <div class="meter mt-1.5" style="background:var(--soft-3);height:7px"><i style="width:${pr}%;background:${m.warna}"></i></div></div>`; }).join("")}</section>
      </div>
      <div class="grid lg:grid-cols-[1.25fr_1fr] gap-4">
        <section class="card p-5"><div class="flex flex-wrap items-center justify-between gap-2 mb-4"><h2 class="judul-kartu">Umur tunggakan SPP</h2><span class="text-sm num" style="color:var(--muted)">${umur.jumlah} santri, total ${rp(umur.total)}</span></div>
          ${umur.jumlah ? `<div class="umur-bar" role="img" aria-label="Komposisi umur tunggakan">${[["b1", "#F5A524"], ["b3", "#F97316"], ["b4", "#EF4444"]].map(([k, w]) => umur[k].rp ? `<i style="flex:${umur[k].rp};background:${w}"></i>` : "").join("")}</div>
          <div class="grid grid-cols-3 gap-2 sm:gap-3 mt-4">${[["b1", "1 bulan", "#F5A524"], ["b3", "2–3 bulan", "#F97316"], ["b4", "Lebih dari 3 bulan", "#EF4444"]].map(([k, n, w]) => `<div class="ringkas-kotak"><p class="flex items-center gap-1.5 text-xs font-semibold" style="color:var(--muted)"><i class="titik" style="background:${w}"></i>${n}</p><p class="display num text-lg font-extrabold mt-1">${umur[k].n} <span class="text-xs font-semibold">santri</span></p><p class="num text-xs" style="color:var(--muted)">${rp(umur[k].rp)}</p></div>`).join("")}</div>` : kosong("Tidak ada tunggakan. Alhamdulillah.")}</section>
        <section class="card p-5"><div class="flex items-center justify-between mb-3"><h2 class="judul-kartu">Kas bulan ini</h2><button class="btn btn-o" id="ke-kas">Buka kas</button></div>
          <div class="space-y-2 text-sm"><p class="flex justify-between gap-3"><span class="flex items-center gap-2" style="color:var(--ok)">${ik("naik")}Pemasukan (semua jenjang)</span><b class="num whitespace-nowrap">${rp(masukSemua)}</b></p>
            <p class="flex justify-between gap-3"><span class="flex items-center gap-2" style="color:var(--bad)">${ik("turun")}Pengeluaran</span><b class="num whitespace-nowrap">${rp(keluar)}</b></p>
            <hr><p class="flex justify-between gap-3 text-base"><span class="font-semibold">Saldo bulan ini</span><b class="display num" style="color:${masukSemua - keluar < 0 ? "var(--bad)" : "var(--primary)"}">${rp(masukSemua - keluar)}</b></p></div></section>
      </div>
      <div class="grid lg:grid-cols-[1.25fr_1fr] gap-4">
        <section class="card p-5 order-2 lg:order-1"><h2 class="judul-kartu mb-2">Pembayaran Terbaru</h2>
          ${terbaru.length ? terbaru.map(t => `<div class="baris-daftar"><span class="ikon-kotak hijau">${ik("check")}</span><div class="min-w-0 flex-1"><p class="text-sm font-semibold break-words">${esc(t.nama)}</p><p class="num text-xs" style="color:var(--muted)">${tgl(t.tanggal)}, ${esc(labelTrx(t))}, ${esc(t.metode)}</p></div><b class="num text-sm whitespace-nowrap">${rp(t.jumlah)}</b></div>`).join("") : kosong("Belum ada pembayaran bulan ini.")}</section>
        <section class="card p-5 order-1 lg:order-2"><h2 class="judul-kartu mb-2">Tunggakan SPP terbesar</h2>
          ${besar.length ? besar.map(x => `<div class="baris-daftar"><span class="ava-ikon" aria-hidden="true">${ik("orang")}</span><div class="min-w-0 flex-1"><p class="text-sm font-semibold break-words">${esc(x.s.nama)}</p><p class="text-xs" style="color:var(--muted)">${esc(x.s.jenjang)} - ${esc(x.s.kelas)}</p></div><b class="num text-sm whitespace-nowrap" style="color:var(--bad)">${rp(x.total)}</b></div>`).join("") : kosong("Tidak ada tunggakan. Alhamdulillah.")}</section>
      </div>`;
    klik("rekap", () => bukaLaporan("lengkap")); klik("lihat", () => pindah("tunggakan")); klik("ke-kas", () => pindah("kas")); klik("ke-biaya", () => pindah("biaya")); klik("ke-setelan", () => pindah("pengaturan")); klik("ingat", () => formWAMassal(periodeKini(), "sebelum"));
    $$("[data-ke]").forEach(b => b.onclick = () => pindah(b.dataset.ke));
    $$("[data-bintang]").forEach(b => b.onclick = () => {
      const x = r.rows.find(y => y.s.nis === b.dataset.bintang);
      $$("[data-bintang]").forEach(o => o.setAttribute("aria-pressed", o === b));
      $("#info-bintang").innerHTML = `<span><b>${esc(x.s.nama)}</b>, ${esc(x.s.kelas)}<br>${x.sisa ? `${x.status}, sisa ${rp(x.sisa)}` : "Lunas"}</span>${boleh() && x.sisa ? `<button class="btn btn-w" id="bayar-bintang">Bayar SPP</button>` : ""}`;
      $("#bayar-bintang")?.addEventListener("click", () => formBayar(x.s.nis));
    });
  },

  santri() {
    $("#isi").innerHTML = toolbar("Cari nama, NIS, kelas, wali…",
      tombol("ekspor", "unduh", "Ekspor") + (boleh() ? tombol("impor", "unggah", "Impor") + tombol("naik", "topi", "Naik kelas") : "") + (boleh() ? tombol("tambah", "tambah", "Tambah Santri", "btn-p") : ""));
    klik("ekspor", eksporSantri); klik("impor", formImpor); klik("naik", formNaikKelas); klik("tambah", () => formSantri());
    const rantai = `<div class="seg seg-baris" role="group" aria-label="Jenis tagihan">${[["semua", "Semua"], ["non", "Non beasiswa"], ["beasiswa", "Beasiswa"]].map(([k, t]) => `<button type="button" data-fb="${k}" aria-pressed="${fSantri.beasiswa === k}">${t}</button>`).join("")}</div>`;
    $("#daftar").insertAdjacentHTML("beforebegin", rantai);
    $$("[data-fb]").forEach(b => b.onclick = () => { fSantri.beasiswa = b.dataset.fb; fSantri.hal = 1; HALAMAN.santri(); });
    const UKURAN = 9;
    pasangCari(() => {
      const p = periode();
      const semua = state.santri.filter(s => sesuaiJenjang(s) && cocok(s)
        && (fSantri.beasiswa === "semua" || (fSantri.beasiswa === "beasiswa") === (rincian(s, p).potongan > 0))).sort((a, b) => a.nis.localeCompare(b.nis));
      const total = semua.length, hal = Math.min(Math.max(fSantri.hal, 1), Math.max(1, Math.ceil(total / UKURAN))); fSantri.hal = hal;
      const tampil = semua.slice((hal - 1) * UKURAN, hal * UKURAN);
      const kartu = tampil.map(s => { const r = rincian(s, p), persen = r.potongan && r.bruto ? Math.min(100, Math.round(r.potongan / r.bruto * 100)) : 0;
        const tipe = persen >= 100 ? "ok" : persen >= 70 ? "warn" : "info";
        return `<article class="card lift p-4 flex flex-col gap-3 min-w-0">
        <div class="flex items-start gap-3"><span class="ava-ikon" aria-hidden="true">${ik("orang")}</span>
          <div class="min-w-0 flex-1"><h3 class="font-bold leading-snug break-words">${esc(s.nama)}</h3><p class="num text-xs" style="color:var(--muted)">NIS ${esc(s.nis)} · ${esc(s.jenjang)} ${esc(s.kelas)}</p></div>
          ${r.potongan ? `<span class="badge ${tipe}" title="Potongan ${persen}%${r.alasan ? ": " + esc(r.alasan) : ""}">${persen}%</span>` : !ditagih(s, p) ? '<span class="badge off">Tidak ditagih</span>' : ""}</div>
        <div class="space-y-1.5 text-sm"><p class="flex items-center gap-2">${ik("orang")}${esc(s.wali)}</p><p class="num flex items-center gap-2">${ik("wa")}+${esc(s.wa)}</p></div>
        <div class="mt-auto flex items-end justify-between gap-3 border-t pt-3">
          <div class="min-w-0"><p class="text-xs" style="color:var(--muted)">SPP per bulan${r.potongan && r.alasan ? `, ${esc(r.alasan)}` : ""}</p>
            <p class="display num font-extrabold">${r.potongan && r.neto > 0 ? `<s class="text-xs font-semibold" style="color:var(--muted)">${rp(r.bruto)}</s> ` : ""}${rp(r.neto)}</p></div>
          ${boleh() ? `<div class="flex gap-1.5 flex-none">${r.neto > 0 ? `<button class="btn btn-o" data-bayar="${esc(s.nis)}">Bayar SPP</button>` : ""}<button class="btn btn-o btn-ikon" data-edit="${esc(s.nis)}" aria-label="Ubah data ${esc(s.nama)}">${ik("ubah")}</button></div>` : ""}
        </div></article>`; });
      const awal = total ? (hal - 1) * UKURAN + 1 : 0, akhir = Math.min(hal * UKURAN, total), maks = Math.max(1, Math.ceil(total / UKURAN));
      $("#daftar").innerHTML = (kartu.length ? grid3(kartu.join("")) : `<div class="card">${kosong("Tidak ada santri yang cocok.")}</div>`) +
        `<nav class="halaman" aria-label="Halaman daftar santri"><span class="num">${awal}–${akhir} dari ${total} santri</span><div><button class="btn-x" data-hal="${hal - 1}" aria-label="Halaman sebelumnya" ${hal <= 1 ? "disabled" : ""}>${ik("panah").replace("<svg", '<svg style="transform:rotate(180deg)"')}</button><b class="num">${hal} / ${maks}</b><button class="btn-x" data-hal="${hal + 1}" aria-label="Halaman berikutnya" ${hal >= maks ? "disabled" : ""}>${ik("panah")}</button></div></nav>`;
      $$("[data-hal]").forEach(b => b.onclick = () => { fSantri.hal = +b.dataset.hal; HALAMAN.santri(); scrollTo(0, 0); });
      pasangAksi();
    });
  },

  tunggakan() {
    const statusSel = `<select id="f-status" class="inp inp-ringkas" aria-label="Filter status">${[["", "Semua status"], ["Belum Bayar", "Belum Bayar"], ["Cicilan", "Cicilan"]].map(([v, t]) => `<option value="${v}" ${v === fTagih.status ? "selected" : ""}>${t}</option>`).join("")}</select>`;
    $("#isi").innerHTML = `<div id="tagih-atas" class="space-y-4"></div>
      <div class="baris-cari"><div class="ada-ikon">${ik("cari")}<input id="cari" class="inp" type="search" placeholder="Cari nama atau NIS…" value="${esc(state.cari)}" aria-label="Cari"></div>
        <button class="btn btn-p" id="wa-massal">${ik("wa")}Kirim Masal</button>${statusSel}${tombol("ekspor", "unduh", "Ekspor")}</div>
      <div id="daftar" class="space-y-4"></div>`;
    klik("rekap", () => bukaLaporan("rekap")); klik("ekspor", eksporRekap);
    $("#f-status").onchange = e => { fTagih.status = e.target.value; HALAMAN.tunggakan(); };
    $("#wa-massal").onclick = () => formWAMassal(periode(), state.jenisPesan);
    pasangCari(() => {
      const list = barisPeriode().filter(r => r.sisa > 0 && cocok(r.s) && (!fTagih.status || r.status === fTagih.status)), { tampil, catatan } = potong(list);
      const nCicil = list.filter(r => r.status === "Cicilan").length, otomatis = jenisOtomatis(periode());
      const rows = tampil.map(r => { const lain = bulanTunggak(r.s).length, tandai = sudahTerkirim(r.s.nis);
        return `<tr>
        <td data-l="" class="sel-santri"><span class="ava-ikon" aria-hidden="true">${ik("orang")}</span>
          <div class="min-w-0"><p class="font-semibold leading-snug break-words">${esc(r.s.nama)}</p><p class="num text-xs" style="color:var(--muted)">${esc(r.s.nis)} · ${esc(r.s.jenjang)} ${esc(r.s.kelas)}${lain > 1 ? ` · ${lain} bulan` : ""}</p></div></td>
        <td data-l="Status">${badge(r.status)}</td>
        <td data-l="Sisa tagihan" class="num font-bold">${rp(r.sisa)}</td>
        <td data-l="" class="aksi-tagih">${tautanWA(r, periode(), state.jenisPesan === "auto" ? undefined : state.jenisPesan, tandai)}${boleh() ? `<button class="btn btn-p" data-bayar="${esc(r.s.nis)}">Bayar SPP</button>` : ""}</td></tr>`; });
      $("#tagih-atas").innerHTML = `<section class="kisi hero banner-tagih" aria-label="Ringkasan sisa tagihan"><span class="ikon-kaca">${ik("struk")}</span>
        <div class="bt-isi"><p class="bt-eyebrow">Sisa tagihan / ${namaPeriode(periode())}</p><p class="display num bt-nilai">${rp(list.reduce((a, r) => a + r.sisa, 0))}</p></div>
        <div class="bt-kanan"><span class="bt-chip">${list.length} santri</span><span>${nCicil} cicilan · ${list.length - nCicil} belum bayar</span></div></section>
        <div class="flex flex-wrap items-center gap-2"><span class="text-sm font-semibold" style="color:var(--primary-text)">Isi pesan WA :</span><div class="seg" role="group" aria-label="Jenis pesan WhatsApp">${[["auto", "Otomatis"], ["sebelum", "Jatuh tempo"], ["tunggak", "Menunggak"]].map(([k, t]) => `<button data-jp="${k}" aria-pressed="${state.jenisPesan === k}" ${k === "auto" ? `title="Sekarang: ${otomatis === "sebelum" ? "sebelum jatuh tempo" : "menunggak"}"` : ""}>${t}</button>`).join("")}</div></div>` +
        (state.mode === "demo" ? notif("info", "Mode Demo", "Nomor WA contoh bersifat fiktif. Ganti dengan nomor asli sebelum mengirim.", { kecil: true }) : "");
      $("#daftar").innerHTML = (rows.length ? tabel(["Santri", "Status", "Sisa tagihan", '<span class="block text-right">Tindakan</span>'], rows, "").replace('class="card overflow-hidden"><table class="rt"', 'class="card overflow-hidden kartu-tagih"><table class="rt rt-tagih"') : `<div class="card">${kosong(fTagih.status || state.cari ? "Tidak ada tagihan yang cocok dengan filter." : "Alhamdulillah, tidak ada santri yang belum lunas pada filter ini.")}</div>`) + catatan;
      $$("[data-wa]").forEach(a => a.addEventListener("click", () => { tandaiTerkirim(a.dataset.wa); a.classList.add("terkirim"); a.innerHTML = `${ik("check")}Terkirim`; }));
      $$("[data-jp]").forEach(b => b.onclick = () => { state.jenisPesan = b.dataset.jp; HALAMAN.tunggakan(); });
      pasangAksi();
    });
  },

  biaya() {
    const UK = 6;
    $("#isi").innerHTML = `<div class="baris-cari baris-trx baris-biaya"><div class="ada-ikon">${ik("cari")}<input id="cari" class="inp" type="search" placeholder="Cari nama atau NIS…" value="${esc(state.cari)}" aria-label="Cari biaya, nama, atau NIS"></div>
        <select id="f-sb" class="inp" aria-label="Filter status">${[["belum", "Belum lunas"], ["lunas", "Lunas"], ["semua", "Semua status"]].map(([k, t]) => `<option value="${k}" ${sel(state.statusBiaya, k)}>${t}</option>`).join("")}</select>
        <button class="btn btn-o btn-hp-ikon" id="ekspor" aria-label="Ekspor" title="Ekspor">${ik("unduh")}<span class="teks-btn">Ekspor</span></button>${boleh() ? `<button class="btn btn-p btn-tagih-biaya" id="tagih">${ik("tambah")}Tagih Biaya</button>` : ""}</div>
      <div id="daftar" class="space-y-4"></div>`;
    klik("ekspor", eksporBiaya); klik("tagih", formBiaya);
    $("#f-sb").onchange = e => { state.statusBiaya = e.target.value; fBiaya.hal = 1; HALAMAN.biaya(); };
    pasangCari(() => {
      const q = state.cari.toLowerCase();
      if (q !== fBiaya.q) { fBiaya.q = q; fBiaya.hal = 1; }
      const list = daftarBiaya().filter(r => (state.statusBiaya === "semua" || (state.statusBiaya === "lunas" ? r.sisa === 0 : r.sisa > 0)) && (!q || `${r.b.judul} ${r.s.nis} ${r.s.nama} ${r.s.kelas}`.toLowerCase().includes(q)));
      const total = list.length, maks = Math.max(1, Math.ceil(total / UK)); fBiaya.hal = Math.min(Math.max(1, fBiaya.hal), maks);
      const hal = fBiaya.hal, awal = total ? (hal - 1) * UK + 1 : 0, akhir = Math.min(hal * UK, total);
      const rows = list.slice((hal - 1) * UK, hal * UK).map(r => `<tr>
        <td data-l="Biaya" class="teks-lembut">${esc(r.b.judul)}</td>
        <td data-l="Santri" class="sel-trx"><div><p class="font-semibold">${esc(r.s.nama)}</p><p class="num text-xs" style="color:var(--muted)">${esc(r.s.nis)} · Kelas ${esc(r.s.kelas)}</p></div></td>
        <td data-l="Tagihan" class="num">${rp(r.b.jumlah)}</td><td data-l="Dibayar" class="num">${rp(r.bayar)}</td>
        <td data-l="Sisa" class="num">${rp(r.sisa)}</td><td data-l="Status">${badge(r.status)}</td>
        <td data-l="" class="aksi-trx">${r.sisa ? `<div class="flex gap-1.5 justify-end">${tautanWABiaya(r)}${boleh() ? `<button class="btn btn-p" data-bayar-biaya="${esc(r.b.id)}" aria-label="Bayar biaya" title="Bayar">${ik("tambah")}</button>` : ""}${boleh() ? (!r.bayar ? `<button class="btn btn-d" data-batal-biaya="${esc(r.b.id)}" aria-label="Batalkan tagihan" title="Batalkan tagihan">${ik("sampah")}</button>` : `<span style="width:40px;flex:none" aria-hidden="true"></span>`) : ""}</div>` : `<div class="flex justify-end"><span class="selesai">Selesai${ik("check")}</span></div>`}</td></tr>`);
      const tb = rows.length ? tabel(["Biaya", "Santri", "Tagihan", "Dibayar", "Sisa", "Status", '<span class="block text-center">Aksi</span>'], rows, "").replace('class="card overflow-hidden"><table class="rt"', 'class="card overflow-hidden kartu-tagih kartu-trx"><table class="rt rt-trx"') : `<div class="card">${kosong(state.statusBiaya === "belum" ? "Tidak ada tagihan biaya lain yang belum lunas." : "Belum ada tagihan biaya lain.")}</div>`;
      $("#daftar").innerHTML = tb + `<nav class="halaman" aria-label="Halaman biaya lain"><span class="num">${awal}–${akhir} dari ${total} tagihan</span><div><button class="btn-x" data-hal="${hal - 1}" aria-label="Halaman sebelumnya" ${hal <= 1 ? "disabled" : ""}>${ik("panah").replace("<svg", '<svg style="transform:rotate(180deg)"')}</button><b class="num">${hal} / ${maks}</b><button class="btn-x" data-hal="${hal + 1}" aria-label="Halaman berikutnya" ${hal >= maks ? "disabled" : ""}>${ik("panah")}</button></div></nav>`;
      $$("[data-hal]").forEach(b => b.onclick = () => { fBiaya.hal = +b.dataset.hal; HALAMAN.biaya(); scrollTo(0, 0); });
      pasangAksi();
    });
  },

  transaksi() {
    const UK = 6, metodeAda = [...new Set(state.trx.map(t => t.metode))].filter(Boolean);
    $("#isi").innerHTML = `<div class="baris-cari baris-trx"><div class="ada-ikon">${ik("cari")}<input id="cari" class="inp" type="search" placeholder="Cari nama atau NIS…" value="${esc(state.cari)}" aria-label="Cari kwitansi, nama, atau NIS"></div>
        <select id="f-metode" class="inp" aria-label="Filter metode"><option value="">Metode</option>${metodeAda.map(m => `<option ${sel(fTrx.metode, m)}>${esc(m)}</option>`).join("")}</select>
        ${tombol("ekspor", "unduh", "Ekspor")}<button class="btn btn-p" id="wa-massal">Kirim Masal</button></div>
      <div id="daftar" class="space-y-4"></div>`;
    klik("ekspor", eksporTransaksi);
    $("#f-metode").onchange = e => { fTrx.metode = e.target.value; fTrx.hal = 1; HALAMAN.transaksi(); };
    $("#wa-massal").onclick = () => formWAMassal(periode(), state.jenisPesan);
    pasangCari(() => {
      const nisFilter = new Set(state.santri.filter(sesuaiJenjang).map(s => s.nis)), q = state.cari.toLowerCase();
      if (q !== fTrx.q) { fTrx.q = q; fTrx.hal = 1; }
      const list = state.trx.filter(t => (t.tanggal.startsWith(periode()) || (t.jenis !== "lain" && t.periode === periode())) && nisFilter.has(t.nis) && (!fTrx.metode || t.metode === fTrx.metode) && `${t.id} ${t.nis} ${t.nama} ${labelTrx(t)}`.toLowerCase().includes(q))
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.id.localeCompare(a.id));
      const total = list.length, maks = Math.max(1, Math.ceil(total / UK)); fTrx.hal = Math.min(Math.max(1, fTrx.hal), maks);
      const hal = fTrx.hal, awal = total ? (hal - 1) * UK + 1 : 0, akhir = Math.min(hal * UK, total);
      const rows = list.slice((hal - 1) * UK, hal * UK).map(t => { const s = state.santri.find(x => x.nis === t.nis);
        return `<tr>
        <td data-l="No. Kwitansi" class="num text-xs">${esc(t.id)}</td>
        <td data-l="Santri" class="sel-trx"><div><p class="font-semibold">${esc(t.nama)}</p><p class="num text-xs" style="color:var(--muted)">${esc(t.nis)}${s ? ` · Kelas ${esc(s.kelas)}` : ""}</p></div></td>
        <td data-l="Tanggal" class="num">${tgl(t.tanggal)}</td>
        <td data-l="Untuk">${esc(labelTrx(t))}</td><td data-l="Metode">${esc(t.metode)}</td><td data-l="Jumlah" class="num font-bold">${rp(t.jumlah).replace("Rp ", "Rp")}</td>
        <td data-l="" class="aksi-trx">${t.status === "sah"
          ? `<div class="flex gap-1.5 justify-end"><button class="btn btn-wa" data-kirim-wa="${esc(t.id)}" aria-label="Kirim kwitansi ke WhatsApp wali" title="Kirim ke WhatsApp">${ik("wa")}</button><button class="btn btn-p" data-kwitansi="${esc(t.id)}" aria-label="Cetak kwitansi" title="Cetak kwitansi">${ik("cetak")}</button>${boleh() ? `<button class="btn btn-d" data-batal="${esc(t.id)}" aria-label="Batalkan transaksi" title="Batalkan">${ik("sampah")}</button>` : ""}</div>`
          : `<span class="badge off" title="${esc(t.alasanBatal)}">Dibatalkan: ${esc(t.alasanBatal)}</span>`}</td></tr>`; });
      const tb = rows.length ? tabel(["No. Kwitansi", "Santri", "Tanggal", "Untuk", "Metode", "Jumlah", "Cetak Kwitansi"], rows, "").replace('class="card overflow-hidden"><table class="rt"', 'class="card overflow-hidden kartu-tagih kartu-trx"><table class="rt rt-trx"') : `<div class="card">${kosong("Belum ada transaksi pada periode ini.")}</div>`;
      $("#daftar").innerHTML = tb + `<nav class="halaman" aria-label="Halaman transaksi"><span class="num">${awal}–${akhir} dari ${total} transaksi</span><div><button class="btn-x" data-hal="${hal - 1}" aria-label="Halaman sebelumnya" ${hal <= 1 ? "disabled" : ""}>${ik("panah").replace("<svg", '<svg style="transform:rotate(180deg)"')}</button><b class="num">${hal} / ${maks}</b><button class="btn-x" data-hal="${hal + 1}" aria-label="Halaman berikutnya" ${hal >= maks ? "disabled" : ""}>${ik("panah")}</button></div></nav>`;
      $$("[data-hal]").forEach(b => b.onclick = () => { fTrx.hal = +b.dataset.hal; HALAMAN.transaksi(); scrollTo(0, 0); });
      pasangAksi();
    });
  },

  kas() {
    const p = periode(), masuk = kasBulan(p, true), keluar = pengeluaranBulan(p), tm = jumlahkan(masuk), tk = jumlahkan(keluar);
    const per = {}; masuk.forEach(t => { const k = t.jenis === "lain" ? (t.label || "Biaya lain") : "SPP"; per[k] = (per[k] || 0) + t.jumlah; });
    const semuaKeluar = state.pengeluaran.filter(x => x.tanggal.startsWith(p)).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
    const ring = (judul, nilai, warna, ikon) => `<div class="card kas-kpi"><span class="ikon-kotak ${warna}">${ik(ikon)}</span><div class="min-w-0"><p class="text-xs" style="color:var(--muted)">${judul}</p><p class="display num font-extrabold">${nilai}</p></div></div>`;
    const rows = semuaKeluar.map(x => `<tr><td data-l="Tanggal" class="num">${tgl(x.tanggal)}</td><td data-l="Kategori">${esc(x.kategori)}</td><td data-l="Uraian">${esc(x.uraian)}</td><td data-l="Metode">${esc(x.metode)}</td>
      <td data-l="Jumlah" class="num font-bold">${rp(x.jumlah)}</td><td data-l="" class="aksi-trx">${x.status === "sah" ? (boleh() ? `<div class="flex justify-end"><button class="btn btn-d" data-batal-keluar="${esc(x.id)}" aria-label="Batalkan pengeluaran" title="Batalkan pengeluaran">${ik("sampah")}</button></div>` : "") : `<span class="badge off" title="${esc(x.alasanBatal)}">Dibatalkan</span>`}</td></tr>`);
    $("#isi").innerHTML = `
      <div class="grid sm:grid-cols-3 gap-3">${ring("Pemasukan", rp(tm), "hijau", "naik")}${ring("Pengeluaran", rp(tk), "merah", "turun")}${ring("Saldo bulan ini", rp(tm - tk), "", "dompetkas")}</div>
      <p class="text-xs" style="color:var(--muted)">Kas mencakup semua jenjang, tidak terpengaruh filter jenjang.</p>
      <section class="card p-5"><h2 class="font-bold mb-3">Pemasukan menurut sumber</h2>${Object.keys(per).length ? Object.entries(per).map(([k, v]) => `<p class="flex justify-between text-sm py-1.5 border-b last:border-0"><span>${esc(k)}</span><b class="num">${rp(v)}</b></p>`).join("") : '<p class="text-sm" style="color:var(--muted)">Belum ada pemasukan bulan ini.</p>'}</section>
      <div><h2 class="font-bold mb-3">Pengeluaran ${namaPeriode(p)}</h2>${tabel(["Tanggal", "Kategori", "Uraian", "Metode", "Jumlah", "Aksi"], rows, "Belum ada pengeluaran bulan ini.").replace('class="card overflow-hidden"><table class="rt"', 'class="card overflow-hidden kartu-tagih kartu-trx"><table class="rt rt-trx"')}</div>`;
    klik("keluar-baru", formPengeluaran); klik("lap-kas", () => bukaLaporan("kas")); klik("ekspor", eksporKas); pasangAksi();
  },

  pengaturan() {
    const p = P(), b = boleh(), draf = { logo: p.logo || "", stempel: p.stempel || "", ttd: p.ttd || "" };
    const f = (id, label, val, attr = "") => `<div><label class="lbl" for="${id}">${label}</label><input id="${id}" class="inp" value="${esc(val)}" ${b ? "" : "disabled"} ${attr}></div>`;
    const gambar = (k, judul, ket) => `<div class="flex items-center gap-4"><div class="gbr" id="g-${k}"></div><div class="space-y-2 min-w-0"><p class="font-semibold text-sm">${judul}</p><p class="text-xs" style="color:var(--muted)">${ket}</p>
      ${b ? `<div class="flex gap-2 flex-wrap"><label class="btn btn-o" style="cursor:pointer">${ik("gambar")}Pilih gambar<input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" data-gbr="${k}"></label><button type="button" class="btn btn-o" data-hapus-gbr="${k}">Hapus</button></div>` : ""}</div></div>`;
    const bag = (id, ikon, judul, ket, isi, lebar = "") => `<section class="card set-bag ${lebar}" id="bag-${id}"><header class="set-kepala"><span class="ikon-kotak">${ik(ikon)}</span><div class="min-w-0"><h2>${judul}</h2><p>${ket}</p></div></header><div class="set-badan">${isi}</div></section>`;
    const MENU = [["identitas", "orang", "Identitas pondok"], ["bayar", "dompet", "Pembayaran"], ["merek", "gambar", "Logo dan tanda tangan"], ["wa", "wa", "Pesan WhatsApp"], ["tampil", "mata", "Tampilan"], ["data", "unduh", "Cadangan data"], ["app", "ponsel", "Aplikasi"]];
    $("#isi").innerHTML = `
      <div class="set-profil card"><div class="set-logo">${logo(56)}</div><div class="min-w-0 flex-1"><p class="display font-extrabold text-lg leading-tight truncate">${esc(p.nama || "Pondok")}</p><p class="text-sm truncate" style="color:var(--muted)">${esc(p.alamat || "Alamat belum diisi")}</p></div>
        <div class="set-chip"><span class="badge info">v${VERSI_APP}</span><span class="badge ${state.mode === "demo" ? "warn" : "ok"}">${state.mode === "demo" ? "Mode Demo" : "Firebase"}</span></div></div>
      <div class="set-tata">
        <nav class="set-menu" aria-label="Bagian pengaturan">${MENU.map(([id, ik2, nm], i) => `<button type="button" data-bag="${id}" ${i ? "" : 'aria-current="true"'}>${ik(ik2)}<span>${nm}</span></button>`).join("")}</nav>
        <div class="set-isi">
          <form id="fp" class="set-isi">
            ${bag("identitas", "orang", "Identitas pondok", "Tampil di kop kwitansi dan laporan A4.", `<div class="set-kolom">${f("p-nama", "Nama pondok", p.nama, "required maxlength=80")}${f("p-kontak", "Telepon atau WhatsApp", p.kontak, "maxlength=80")}<div class="set-penuh">${f("p-alamat", "Alamat", p.alamat, "maxlength=160")}</div>${f("p-kota", "Kota (untuk tanggal tanda tangan)", p.kota, "maxlength=40")}${f("p-bendahara", "Nama bendahara", p.bendahara, "maxlength=80")}<div class="set-penuh">${f("p-pimpinan", "Nama pimpinan (laporan A4)", p.pimpinan, "maxlength=80")}</div></div>`)}
            ${bag("bayar", "dompet", "Pembayaran dan pengingat", "Atur rekening, jatuh tempo, dan target pelunasan.", `<div class="set-kolom"><div class="set-penuh">${f("p-rek", "Rekening BSI (tampil di pesan WA, boleh kosong)", p.rekeningBSI, "maxlength=120")}</div>${f("p-tempo", "Tanggal jatuh tempo tiap bulan", p.jatuhTempo, 'type="number" min="1" max="28" step="1"')}${f("p-hari", "Ingatkan berapa hari sebelum jatuh tempo", p.hariPengingat, 'type="number" min="0" max="14" step="1"')}${f("p-target", "Target kelancaran pembayaran (%)", p.targetLancar, 'type="number" min="50" max="100" step="1"')}${f("p-url", "Alamat aplikasi (untuk tautan)", p.urlAplikasi, 'type="url" placeholder="https://spp.domainanda.com"')}</div><p class="text-xs mt-3" style="color:var(--muted)">Kosongkan alamat aplikasi bila ingin memakai alamat halaman ini secara otomatis.</p>`)}
            ${bag("merek", "gambar", "Logo, stempel, dan tanda tangan", "Dipakai di kop dan kwitansi cetak.", `<div class="set-gbr">${gambar("logo", "Logo pondok", "Tampil di kop dan layar masuk. PNG transparan paling bagus.")}${gambar("stempel", "Stempel", "Dicetak di dekat tanda tangan bendahara.")}${gambar("ttd", "Tanda tangan bendahara", "Foto tanda tangan di kertas putih atau PNG transparan.")}</div>`)}
            ${bag("wa", "wa", "Template pesan WhatsApp", "Ubah isi pesan ke wali. Tulis *teks* agar tebal di WhatsApp.", `<div class="seg" role="group" aria-label="Jenis template">${[["sebelum", "Sebelum jatuh tempo"], ["tunggak", "Menunggak"], ["biaya", "Biaya lain"], ["kwitansi", "Kwitansi"]].map(([k, t]) => `<button type="button" data-tpl="${k}" aria-pressed="${k === "sebelum"}">${t}</button>`).join("")}</div>
              <div class="grid lg:grid-cols-2 gap-4 mt-4"><div class="space-y-2 min-w-0"><label class="lbl" for="tpl-isi">Isi pesan</label><textarea id="tpl-isi" class="inp" rows="12" style="font-size:14px" ${b ? "" : "disabled"}></textarea>
              <p class="text-xs" style="color:var(--muted)">Tekan penanda untuk menyisipkan data otomatis.</p><div class="flex flex-wrap gap-1.5" id="tpl-tanda"></div>
              ${b ? `<button type="button" class="btn btn-o" id="tpl-reset">Pulihkan teks bawaan</button>` : ""}</div>
              <div class="min-w-0"><p class="lbl">Pratinjau dengan data contoh</p><div class="wa-gelembung" id="tpl-pratinjau"></div></div></div>`)}
            ${b ? `<div class="set-simpan"><p class="text-sm hidden sm:block" style="color:var(--muted)">Perubahan belum disimpan sampai Anda menekan tombol.</p><button type="submit" class="btn btn-p">${ik("check")}Simpan pengaturan</button></div>` : `<p class="text-sm" style="color:var(--muted)">Hanya bendahara yang dapat mengubah pengaturan.</p>`}
          </form>
          ${bag("tampil", "mata", "Tampilan", "Pilihan ini tersimpan di perangkat ini saja.", `<div class="seg" role="group" aria-label="Tema tampilan">${[["auto", "Ikuti ponsel"], ["terang", "Terang"], ["gelap", "Gelap"]].map(([k, t]) => `<button type="button" data-tema="${k}" aria-pressed="${pilihanTema() === k}">${t}</button>`).join("")}</div>`)}
          ${bag("data", "unduh", "Cadangan data", "Simpan seluruh data ke satu berkas Excel secara berkala.", `<p class="text-sm mb-3" style="color:var(--muted)">Berisi santri, transaksi, biaya lain, dan pengeluaran.</p><div class="flex flex-wrap gap-2">${tombol("cadangan", "unduh", "Unduh cadangan lengkap (Excel)", "btn-p")}${state.mode === "demo" && b ? tombol("reset-demo", "sampah", "Setel ulang data demo", "btn-d") : ""}</div>`)}
          ${bag("app", "ponsel", "Aplikasi", `Versi ${VERSI_APP}, ${state.mode === "demo" ? "Mode Demo (data tersimpan di browser ini saja)" : "terhubung ke Firebase"}.`, pwa.event ? tombol("pasang", "ponsel", "Pasang di layar utama", "btn-o") : `<p class="text-sm" style="color:var(--muted)">Untuk memasang di ponsel, buka menu browser lalu pilih "Pasang aplikasi" atau "Tambahkan ke layar utama".</p>`)}
        </div>
      </div>`;
    $$("[data-bag]").forEach(x => x.onclick = () => { $$("[data-bag]").forEach(q => q.removeAttribute("aria-current")); x.setAttribute("aria-current", "true"); document.getElementById("bag-" + x.dataset.bag)?.scrollIntoView({ behavior: "smooth", block: "start" }); });

    const KT = { sebelum: "tplSebelum", tunggak: "tplTunggak", biaya: "tplBiaya", kwitansi: "tplKwitansi" };
    const tpl = Object.fromEntries(Object.keys(KT).map(k => [k, templat(k)]));
    let aktifTpl = "sebelum";
    const gambarTpl = () => {
      $("#tpl-isi").value = tpl[aktifTpl];
      const daftar = [...PENANDA.filter(([k]) => aktifTpl === "biaya" ? !["{bulan}", "{tempo}", "{hari}", "{tunggakan_lain}"].includes(k) : aktifTpl === "kwitansi" ? ["{wali}", "{nama}", "{nis}", "{kelas}", "{pondok}", "{bendahara}"].includes(k) : true), ...(aktifTpl === "biaya" ? PENANDA_BIAYA : []), ...(aktifTpl === "kwitansi" ? PENANDA_KWITANSI : [])];
      $("#tpl-tanda").innerHTML = b ? daftar.map(([k, n]) => `<button type="button" class="btn btn-o" style="min-height:30px;padding:.15rem .6rem;font-size:.75rem" data-sisip="${esc(k)}" title="${esc(n)}">${esc(k)}</button>`).join("") : "";
      $$("[data-sisip]").forEach(x => x.onclick = () => { const t = $("#tpl-isi"), a = t.selectionStart, z = t.selectionEnd; t.setRangeText(x.dataset.sisip, a, z, "end"); t.focus(); t.dispatchEvent(new Event("input")); });
      pratinjauTpl();
    };
    const pratinjauTpl = () => { $("#tpl-pratinjau").innerHTML = esc(contohWA(aktifTpl, tpl[aktifTpl])).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/\n/g, "<br>"); };
    $("#tpl-isi").oninput = e => { tpl[aktifTpl] = e.target.value; pratinjauTpl(); };
    $$("[data-tpl]").forEach(x => x.onclick = () => { aktifTpl = x.dataset.tpl; $$("[data-tpl]").forEach(q => q.setAttribute("aria-pressed", q === x)); gambarTpl(); });
    klik("tpl-reset", () => { tpl[aktifTpl] = TPL_BAWAAN[aktifTpl]; gambarTpl(); });
    $$("[data-tema]").forEach(x => x.onclick = () => { storage.set("spp_tema", x.dataset.tema); terapkanTema(); $$("[data-tema]").forEach(q => q.setAttribute("aria-pressed", q === x)); });
    gambarTpl();
    const lukis = () => ["logo", "stempel", "ttd"].forEach(k => { $("#g-" + k).innerHTML = draf[k] ? `<img src="${esc(draf[k])}" alt="">` : `<span class="text-xs" style="color:var(--muted)">Kosong</span>`; });
    lukis();
    $$("[data-gbr]").forEach(inp => inp.onchange = async () => {
      const k = inp.dataset.gbr, file = inp.files[0]; if (!file) return;
      try { draf[k] = await perkecilGambar(file, k === "logo" ? 320 : 360); lukis(); } catch (e) { toast(e.message); }
    });
    $$("[data-hapus-gbr]").forEach(x => x.onclick = () => { draf[x.dataset.hapusGbr] = ""; lukis(); });
    klik("cadangan", eksporSemua);
    klik("pasang", async () => { const e = pwa.event; pwa.event = null; e.prompt(); await e.userChoice; render(); });
    klik("reset-demo", () => { if (confirm("Semua data demo akan dikembalikan ke contoh awal. Lanjutkan?")) { layanan.toko.reset(); toast("Data demo disetel ulang."); } });
    $("#fp").onsubmit = async e => {
      e.preventDefault(); if (!b) return;
      const v = id => $("#" + id).value.trim(), tempo = Number(v("p-tempo")), url = v("p-url"), hari = Number(v("p-hari")), target = Number(v("p-target"));
      if (!(Number.isInteger(tempo) && tempo >= 1 && tempo <= 28)) return toast("Tanggal jatuh tempo harus 1 sampai 28.");
      if (!(Number.isInteger(hari) && hari >= 0 && hari <= 14)) return toast("Hari pengingat harus 0 sampai 14.");
      if (!(Number.isInteger(target) && target >= 50 && target <= 100)) return toast("Target kelancaran harus 50 sampai 100 persen.");
      if (url && !/^https?:\/\//i.test(url)) return toast("Alamat aplikasi harus diawali https://");
      const tombolSimpan = $("[type=submit]", e.target); tombolSimpan.disabled = true;
      try {
        await layanan.toko.simpanPengaturan({ nama: v("p-nama"), alamat: v("p-alamat"), kontak: v("p-kontak"), kota: v("p-kota"), bendahara: v("p-bendahara"), pimpinan: v("p-pimpinan"), rekeningBSI: v("p-rek"), jatuhTempo: tempo, hariPengingat: hari, targetLancar: target, urlAplikasi: url, ...Object.fromEntries(Object.entries(KT).map(([k, nm]) => [nm, tpl[k].trim() === TPL_BAWAAN[k].trim() ? "" : tpl[k].trim()])), ...draf });
        toast("Pengaturan tersimpan.");
      } catch (er) { toast(er.code === "permission-denied" ? "Akses ditolak oleh aturan Firestore. Pasang firestore.rules terbaru." : er.message); }
      tombolSimpan.disabled = false;
    };
  },

  lainnya() {
    const kartu = (id, ikon, judul, ket) => `<button class="card lift menu-kartu" data-tab="${id}"><span class="ikon-kotak">${ik(ikon)}</span><span class="flex-1"><span class="block font-bold">${judul}</span><span class="block text-xs" style="color:var(--muted)">${ket}</span></span>${ik("panah")}</button>`;
    $("#isi").innerHTML = `<div class="grid gap-3 sm:grid-cols-2">${kartu("biaya", "label", "Biaya lain", "Seragam, kegiatan, dan tagihan di luar SPP")}${kartu("kas", "brankas", "Kas pondok", "Pemasukan, pengeluaran, dan saldo")}${kartu("pengaturan", "setelan", "Pengaturan", "Identitas pondok, logo, cadangan data")}
      <button class="card lift menu-kartu" data-keluar><span class="ikon-kotak merah">${ik("keluar")}</span><span class="flex-1 font-bold">Keluar</span></button></div>`;
    $$("#isi [data-tab]").forEach(b => b.onclick = () => pindah(b.dataset.tab));
    $$("#isi [data-keluar]").forEach(b => b.onclick = keluar);
  }
};

/* ===================== Data dan sesi ===================== */
export function muatData() {
  layanan.berhenti?.(); state.anim = true;
  tutupSplash(); $("#app").innerHTML = kerangka(); history.replaceState({ tab: "dashboard" }, "");
  let pertama = true;
  layanan.berhenti = layanan.toko.mulai(
    d => {
      state.santri = d.santri; state.trx = d.trx; state.biaya = d.biaya; state.pengeluaran = d.pengeluaran;
      state.pengaturan = d.pengaturan || {}; simpanCachePengaturan();
      render();
      if (pertama) { pertama = false; if (state.cek) { const id = state.cek; state.cek = null; history.replaceState(null, "", location.pathname); formCek(id); } }
    },
    () => { $("#app").innerHTML = `<p class="p-8 text-center">Data tidak dapat dibaca. Periksa koneksi dan aturan Firestore, lalu muat ulang.</p>`; });
}
export async function keluar() {
  layanan.berhenti?.(); layanan.berhenti = null; modal.close();
  state.user = null; state.santri = []; state.trx = []; state.biaya = []; state.pengeluaran = [];
  $("#print-area").innerHTML = ""; document.body.classList.remove("has-print");
  if (state.mode === "demo") layarLogin(); else await layanan.toko.auth.keluar();
}


/** Tarik layar ke bawah untuk menyegarkan data (khusus layar sentuh) */
function pasangTarik() {
  if (window.__ptr || !("ontouchstart" in window)) return; window.__ptr = true;
  const el = document.createElement("div"); el.id = "ptr"; el.innerHTML = ik("putar"); document.body.appendChild(el);
  let y0 = null, dy = 0;
  addEventListener("touchstart", e => { y0 = scrollY <= 0 && !document.querySelector("dialog[open]") && state.user ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  addEventListener("touchmove", e => {
    if (y0 === null) return; dy = Math.max(0, (e.touches[0].clientY - y0) * .5); if (dy <= 0) return;
    const d = Math.min(dy, 90); el.style.opacity = Math.min(1, d / 50); el.style.transform = `translateY(${d - 20}px)`; el.querySelector("svg").style.transform = `rotate(${d * 4}deg)`;
  }, { passive: true });
  addEventListener("touchend", async () => {
    if (y0 === null) return; const pergi = dy > 60; y0 = null;
    if (!pergi) { el.style.opacity = 0; el.style.transform = "translateY(-60px)"; return; }
    el.style.transform = "translateY(56px)"; el.classList.add("jalan");
    try { layanan.toko.segarkan(); render(); } catch { /* data tetap yang lama */ }
    setTimeout(() => { el.classList.remove("jalan"); el.style.opacity = 0; el.style.transform = "translateY(-60px)"; toast("Data diperbarui", "ok"); }, 700);
  });
}
