/* Laporan cetak: pilih bagian yang tampil, lihat pratinjau, lalu cetak */
import { $, $$, esc, rp, tgl, namaPeriode, BULAN, storage, toast } from "./util.js";
import { state, P, periode, ringkasan, deretKpi, umurTunggakan, kasBulan, pengeluaranBulan, jumlahkan, daftarBiaya } from "./core.js";
import { buka, ik } from "./ui.js";
import { kop, ttd, cetak, barisMetode } from "./print.js";

const BAGIAN = [
  ["kop", "Kop pondok", "Logo, nama, dan alamat di bagian atas"],
  ["kpi", "Angka ringkasan", "Tagihan, terbayar, tunggakan, dan perbandingan dengan bulan lalu"],
  ["tren", "Grafik pemasukan", "Pemasukan enam bulan terakhir"],
  ["umur", "Umur tunggakan", "Pengelompokan lama menunggak dan lima penunggak terbesar"],
  ["santri", "Tabel SPP per santri", "Status tiap santri pada bulan terpilih"],
  ["kas", "Pemasukan kas", "Menurut sumber dan metode pembayaran"],
  ["keluar", "Pengeluaran dan saldo", "Daftar pengeluaran dan saldo bulan ini"],
  ["biaya", "Biaya lain belum lunas", "Seragam, kegiatan, dan tagihan di luar SPP"],
  ["catatan", "Catatan", "Teks bebas dari Anda, tampil di atas tanda tangan"],
  ["ttd", "Tanda tangan", "Pimpinan dan bendahara"]
];
const PRESET = {
  rekap: { judul: "REKAPITULASI SPP", bagian: ["kop", "kpi", "santri", "ttd"], belumSaja: false },
  kas: { judul: "LAPORAN KAS", bagian: ["kop", "kas", "keluar", "ttd"], belumSaja: false },
  lengkap: { judul: "LAPORAN BULANAN", bagian: ["kop", "kpi", "tren", "umur", "santri", "kas", "keluar", "biaya", "ttd"], belumSaja: true }
};
const NAMA_PRESET = { rekap: "Rekap SPP", kas: "Laporan kas", lengkap: "Laporan lengkap" };
const KUNCI = "spp_laporan";

const denganJenjang = (j, fn) => { const lama = state.jenjang, lamaK = state.kelas; state.jenjang = j; state.kelas = ""; try { return fn(); } finally { state.jenjang = lama; state.kelas = lamaK; } };
const persenNaik = (kini, lalu) => lalu ? Math.round((kini - lalu) / lalu * 100) : null;
const banding = (kini, lalu, naikBaik = true) => {
  const d = persenNaik(kini, lalu); if (d === null) return kini ? "baru bulan ini" : "";
  if (d === 0) return "sama dengan bulan lalu";
  return `${d > 0 ? "naik" : "turun"} ${Math.abs(d)}% dari bulan lalu${(d > 0) === naikBaik ? "" : " (perlu perhatian)"}`;
};

/** Grafik batang sederhana untuk cetak (SVG, tanpa pustaka) */
function grafik(data) {
  const maks = Math.max(1, ...data.map(x => x.v)), W = 600, H = 150, lebar = W / data.length;
  return `<svg viewBox="0 0 ${W} ${H + 36}" style="width:100%;max-height:200px" role="img" aria-label="Grafik pemasukan enam bulan terakhir">${data.map((x, i) => {
    const t = Math.max(2, x.v / maks * H), xx = i * lebar + lebar * .2, ww = lebar * .6, akhir = i === data.length - 1;
    return `<rect x="${xx}" y="${H - t + 14}" width="${ww}" height="${t}" rx="4" fill="${akhir ? "#5E00F8" : "#9DB8F3"}"/>
      <text x="${xx + ww / 2}" y="${H - t + 9}" font-size="11" text-anchor="middle" fill="#170743">${rp(x.v).replace("Rp ", "")}</text>
      <text x="${xx + ww / 2}" y="${H + 30}" font-size="12" text-anchor="middle" fill="#6A6A8A">${BULAN[+x.q.slice(5) - 1].slice(0, 3)}</text>`;
  }).join("")}</svg>`;
}

/** Menyusun isi laporan sesuai pilihan */
export function susunLaporan(o) {
  return denganJenjang(o.jenjang, () => {
    const p = periode(), pk = P(), ada = k => o.bagian.includes(k);
    const r = ringkasan(p), { d } = deretKpi(p), lalu = d[d.length - 2], kini = d[d.length - 1];
    const masukSemua = r.masukSemua, kasMasuk = kasBulan(p, true), keluar = pengeluaranBulan(p).sort((a, b) => a.tanggal.localeCompare(b.tanggal)), tk = jumlahkan(keluar);
    const out = [];
    if (ada("kop")) out.push(kop());
    out.push(`<p class="judul">${esc(o.judul || "LAPORAN").toUpperCase()} ${namaPeriode(p).toUpperCase()}<br><span style="font-size:9.5pt;font-weight:500">Jenjang: ${o.jenjang}</span></p>`);

    if (ada("kpi")) out.push(`<table class="kv num">
      <tr><td>Santri ditagih / lunas</td><td>: ${r.aktif} / ${r.lunas} (${r.persen}%, target ${pk.targetLancar}%)</td></tr>
      <tr><td>Total tagihan SPP</td><td>: ${rp(r.tagihan)}</td></tr>
      <tr><td>Sudah dibayar</td><td>: ${rp(r.terbayar)}</td></tr>
      <tr><td>Sisa tunggakan bulan ini</td><td>: ${rp(r.sisa)}${lalu && lalu.sisa ? ` (${banding(kini.sisa, lalu.sisa, false)})` : ""}</td></tr>
      <tr><td>Akumulasi tunggakan</td><td>: ${rp(r.akumulasi)}</td></tr>
      <tr><td>Kas diterima</td><td>: ${rp(r.masuk)} (SPP ${rp(r.masukSpp)}, biaya lain ${rp(r.masukLain)})${lalu ? `, ${banding(kini.masuk, lalu.masuk)}` : ""}</td></tr>
    </table>`);
    if (ada("tren")) out.push(`<p class="sub">Pemasukan enam bulan terakhir</p>${grafik(d.map(x => ({ q: x.q, v: x.masuk })))}`);
    if (ada("umur")) {
      const u = umurTunggakan(p);
      out.push(`<p class="sub">Umur tunggakan SPP</p><table class="lap num"><thead><tr><th>Lama menunggak</th><th class="r">Santri</th><th class="r">Jumlah</th></tr></thead><tbody>
        ${[["1 bulan", u.b1], ["2 sampai 3 bulan", u.b3], ["Lebih dari 3 bulan", u.b4]].map(([n, g]) => `<tr><td>${n}</td><td class="r">${g.n}</td><td class="r">${rp(g.rp)}</td></tr>`).join("")}
        <tr><th>Total</th><th class="r">${u.jumlah}</th><th class="r">${rp(u.total)}</th></tr></tbody></table>
        ${u.top.length ? `<p class="sub">Penunggak terbesar</p><table class="lap num"><thead><tr><th>Nama Santri</th><th>Kelas</th><th class="r">Bulan</th><th class="r">Jumlah</th></tr></thead><tbody>${u.top.map(x => `<tr><td>${esc(x.s.nama)}</td><td>${esc(x.s.jenjang)} ${esc(x.s.kelas)}</td><td class="r">${x.bulan}</td><td class="r">${rp(x.total)}</td></tr>`).join("")}</tbody></table>` : ""}`);
    }
    if (ada("santri")) {
      const rows = r.rows.filter(x => !o.belumSaja || x.sisa > 0);
      out.push(`<p class="sub">Status SPP per santri${o.belumSaja ? " (yang belum lunas)" : ""}</p><table class="lap num"><thead><tr><th>No</th><th>NIS</th><th>Nama Santri</th><th>Kelas</th><th class="r">Tagihan</th><th class="r">Dibayar</th><th class="r">Sisa</th><th>Status</th></tr></thead><tbody>
        ${rows.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.s.nis)}</td><td>${esc(x.s.nama)}</td><td>${esc(x.s.jenjang)} ${esc(x.s.kelas)}</td><td class="r">${rp(x.tagihan)}</td><td class="r">${rp(x.bayar)}</td><td class="r">${rp(x.sisa)}</td><td>${x.status}</td></tr>`).join("") || `<tr><td colspan="8">Tidak ada data.</td></tr>`}
        <tr><th colspan="4">TOTAL</th><th class="r">${rp(rows.reduce((a, x) => a + x.tagihan, 0))}</th><th class="r">${rp(rows.reduce((a, x) => a + Math.min(x.bayar, x.tagihan), 0))}</th><th class="r">${rp(rows.reduce((a, x) => a + x.sisa, 0))}</th><th></th></tr></tbody></table>`);
    }
    if (ada("kas")) {
      const per = {}; kasMasuk.forEach(t => { const k = t.jenis === "lain" ? (t.label || "Biaya lain") : "SPP"; per[k] = (per[k] || 0) + t.jumlah; });
      out.push(`<p class="sub">Pemasukan kas (semua jenjang)</p><table class="lap num"><thead><tr><th>Sumber</th><th class="r">Jumlah</th></tr></thead><tbody>
        ${Object.entries(per).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r">${rp(v)}</td></tr>`).join("") || `<tr><td colspan="2">Belum ada pemasukan.</td></tr>`}
        <tr><th>Total pemasukan</th><th class="r">${rp(masukSemua)}</th></tr></tbody></table><p class="num" style="margin:-4px 0 8px">${barisMetode(kasMasuk)}</p>`);
    }
    if (ada("keluar")) out.push(`<p class="sub">Pengeluaran</p><table class="lap num"><thead><tr><th>Tanggal</th><th>Kategori</th><th>Uraian</th><th>Metode</th><th class="r">Jumlah</th></tr></thead><tbody>
        ${keluar.map(x => `<tr><td>${tgl(x.tanggal)}</td><td>${esc(x.kategori)}</td><td>${esc(x.uraian)}</td><td>${esc(x.metode)}</td><td class="r">${rp(x.jumlah)}</td></tr>`).join("") || `<tr><td colspan="5">Belum ada pengeluaran.</td></tr>`}
        <tr><th colspan="4">Total pengeluaran</th><th class="r">${rp(tk)}</th></tr></tbody></table>
        <p class="nominal num">Saldo bulan ini: ${rp(masukSemua - tk)}</p>`);
    if (ada("biaya")) {
      const bl = daftarBiaya().filter(x => x.sisa > 0);
      out.push(`<p class="sub">Biaya lain yang belum lunas</p><table class="lap num"><thead><tr><th>Biaya</th><th>Santri</th><th class="r">Tagihan</th><th class="r">Sisa</th></tr></thead><tbody>
        ${bl.map(x => `<tr><td>${esc(x.b.judul)}</td><td>${esc(x.s.nama)} (${esc(x.s.jenjang)} ${esc(x.s.kelas)})</td><td class="r">${rp(x.b.jumlah)}</td><td class="r">${rp(x.sisa)}</td></tr>`).join("") || `<tr><td colspan="4">Tidak ada.</td></tr>`}
        <tr><th colspan="3">Total sisa</th><th class="r">${rp(bl.reduce((a, x) => a + x.sisa, 0))}</th></tr></tbody></table>`);
    }
    if (ada("catatan") && o.catatan.trim()) out.push(`<p class="sub">Catatan</p><p style="white-space:pre-wrap;margin:0 0 8px">${esc(o.catatan.trim())}</p>`);
    if (ada("ttd")) out.push(ttd("Mengetahui,<br>Pimpinan Pesantren", pk.pimpinan, pk.bendahara));
    return out.join("");
  });
}

/** Dialog pengaturan laporan dengan pratinjau langsung */
export function bukaLaporan(preset = "lengkap") {
  let simpan = {}; try { simpan = JSON.parse(storage.get(KUNCI) || "{}"); } catch { /* abaikan */ }
  const awal = PRESET[preset];
  const o = { jenjang: state.jenjang, orientasi: simpan.orientasi || "portrait", judul: awal.judul, bagian: [...awal.bagian], belumSaja: awal.belumSaja, catatan: simpan.catatan || "" };

  buka("Cetak laporan", `
    <div class="lap-bangun">
      <div class="space-y-4 min-w-0">
        <div><p class="lbl">Mulai dari</p><div class="seg" role="group" aria-label="Pilihan cepat">${Object.keys(PRESET).map(k => `<button type="button" data-preset="${k}" aria-pressed="${k === preset}">${NAMA_PRESET[k]}</button>`).join("")}</div></div>
        <div><label class="lbl" for="lp-judul">Judul laporan</label><input id="lp-judul" class="inp" maxlength="60" value="${esc(o.judul)}"></div>
        <fieldset class="space-y-1.5"><legend class="lbl">Bagian yang ditampilkan</legend>
          ${BAGIAN.map(([k, n, ket]) => `<label class="lap-opsi"><input type="checkbox" class="chk" data-bagian="${k}"><span><b>${n}</b><small>${ket}</small></span></label>`).join("")}
        </fieldset>
        <label class="lap-opsi" id="lp-sub"><input type="checkbox" class="chk" id="lp-belum"><span><b>Tabel hanya yang belum lunas</b><small>Menyembunyikan santri yang sudah lunas</small></span></label>
        <div id="lp-catatan-kotak" class="hidden"><label class="lbl" for="lp-catatan">Catatan</label><textarea id="lp-catatan" class="inp" rows="3" maxlength="600" placeholder="Contoh: Tunggakan kelas XII akan ditagih saat pembagian rapor.">${esc(o.catatan)}</textarea></div>
        <div class="grid grid-cols-2 gap-3">
          <div><p class="lbl">Jenjang</p><div class="seg" role="group" aria-label="Jenjang laporan">${["Semua", "SMP", "SMK"].map(j => `<button type="button" data-lj="${j}" aria-pressed="${o.jenjang === j}">${j}</button>`).join("")}</div></div>
          <div><p class="lbl">Arah kertas</p><div class="seg" role="group" aria-label="Arah kertas">${[["portrait", "Tegak"], ["landscape", "Mendatar"]].map(([k, t]) => `<button type="button" data-ori="${k}" aria-pressed="${o.orientasi === k}">${t}</button>`).join("")}</div></div>
        </div>
      </div>
      <div class="min-w-0">
        <div class="flex items-center justify-between gap-2 mb-2"><p class="lbl" style="margin:0">Pratinjau, bulan ${namaPeriode(periode())}</p><span class="text-xs num" id="lp-hal" style="color:var(--muted)"></span></div>
        <div class="pv-wrap" id="lp-wrap"><div class="kertas" id="lp-kertas"></div></div>
      </div>
    </div>
    <div class="flex flex-wrap gap-2 justify-end mt-4 pt-4 border-t"><button type="button" class="btn btn-o" data-tutup>Batal</button><button type="button" class="btn btn-p" id="lp-cetak">${ik("cetak")}Cetak laporan</button></div>`, "xl");

  const kertas = $("#lp-kertas"), wrap = $("#lp-wrap");
  const sesuaikan = () => {
    const land = o.orientasi === "landscape";
    kertas.style.width = land ? "297mm" : "210mm"; kertas.style.minHeight = land ? "210mm" : "297mm";
    const s = Math.min(1, wrap.clientWidth / kertas.offsetWidth); kertas.style.transform = `scale(${s})`; wrap.style.height = Math.ceil(kertas.offsetHeight * s) + "px";
    const isi = kertas.offsetHeight - 2 * 45.35, hal = Math.max(1, Math.ceil(isi / ((land ? 210 : 297) - 24) / 3.7795));
    $("#lp-hal").textContent = `sekitar ${hal} halaman A4`;
  };
  const gambar = () => {
    $("#lp-sub").classList.toggle("hidden", !o.bagian.includes("santri"));
    $("#lp-catatan-kotak").classList.toggle("hidden", !o.bagian.includes("catatan"));
    kertas.innerHTML = o.bagian.length ? susunLaporan(o) : `<p style="text-align:center;color:#6A6A8A;padding:40mm 0">Pilih minimal satu bagian untuk ditampilkan.</p>`;
    $("#lp-cetak").disabled = !o.bagian.length; sesuaikan();
  };
  const tandai = () => { $$("[data-bagian]").forEach(c => c.checked = o.bagian.includes(c.dataset.bagian)); $("#lp-belum").checked = o.belumSaja; };
  $$("[data-bagian]").forEach(c => c.onchange = () => { o.bagian = BAGIAN.map(b => b[0]).filter(k => k === c.dataset.bagian ? c.checked : o.bagian.includes(k)); gambar(); });
  $("#lp-belum").onchange = e => { o.belumSaja = e.target.checked; gambar(); };
  $("#lp-judul").oninput = e => { o.judul = e.target.value; gambar(); };
  $("#lp-catatan").oninput = e => { o.catatan = e.target.value; gambar(); };
  $$("[data-preset]").forEach(b => b.onclick = () => {
    const x = PRESET[b.dataset.preset]; o.bagian = [...x.bagian]; o.belumSaja = x.belumSaja; o.judul = x.judul; $("#lp-judul").value = x.judul;
    $$("[data-preset]").forEach(q => q.setAttribute("aria-pressed", q === b)); tandai(); gambar();
  });
  $$("[data-lj]").forEach(b => b.onclick = () => { o.jenjang = b.dataset.lj; $$("[data-lj]").forEach(q => q.setAttribute("aria-pressed", q === b)); gambar(); });
  $$("[data-ori]").forEach(b => b.onclick = () => { o.orientasi = b.dataset.ori; $$("[data-ori]").forEach(q => q.setAttribute("aria-pressed", q === b)); gambar(); });
  $("#lp-cetak").onclick = () => {
    storage.set(KUNCI, JSON.stringify({ orientasi: o.orientasi, catatan: o.catatan }));
    if (!o.bagian.length) return toast("Pilih minimal satu bagian laporan.");
    cetak(susunLaporan(o), `${o.judul} ${periode()}`, o.orientasi);
  };
  tandai(); gambar();
  if (window.ResizeObserver) new ResizeObserver(sesuaikan).observe(wrap);
}
