/* Titik awal aplikasi */
import { $, storage, terapkanTema, pilihanTema, tutupSplash } from "./util.js";
import { state, layanan, pwa } from "./core.js";
import { tokoDemo, tokoFirebase } from "./store.js";
import { layarLogin, muatData } from "./views.js";

/* Alamat ?cek=ID dari kode QR kwitansi: dibuka setelah petugas masuk */
try { const c = new URLSearchParams(location.search).get("cek"); if (c) state.cek = c.slice(0, 60); } catch { /* abaikan */ }

/* Tema: ikuti pengaturan ponsel bila dipilih "Ikuti ponsel" */
terapkanTema();
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { if (pilihanTema() === "auto") terapkanTema(); });

/* PWA: pemasangan dan service worker (hanya lewat http/https) */
addEventListener("beforeinstallprompt", e => { e.preventDefault(); pwa.event = e; });
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

(async () => {
  if (state.mode === "demo") {
    layanan.toko = tokoDemo(); layarLogin();
    addEventListener("storage", () => { if (state.user) layanan.toko.segarkan(); });
    return;
  }
  try {
    layanan.toko = await tokoFirebase();
    layanan.toko.auth.pantau(async u => {
      if (!u) { layanan.berhenti?.(); layanan.berhenti = null; state.user = null; return layarLogin(state.pesan); }
      try {
        const prof = await layanan.toko.auth.profil(u.uid);
        if (!["bendahara", "admin"].includes(prof?.role)) { state.pesan = "Akun ini belum diberi peran. Hubungi pengelola."; return layanan.toko.auth.keluar(); }
        state.pesan = ""; state.user = { role: prof.role, nama: prof.nama || u.email }; muatData();
      } catch { state.pesan = "Gagal memuat profil. Periksa aturan Firestore."; layanan.toko.auth.keluar(); }
    });
  } catch (e) {
    console.error(e);
    tutupSplash();
    $("#app").innerHTML = `<div class="p-8 text-center space-y-3"><p>Firebase gagal dimuat. Periksa koneksi dan konfigurasi.</p><button class="btn btn-p" id="ke-demo">Pakai Mode Demo</button></div>`;
    $("#ke-demo").onclick = () => { storage.set("spp_mode", "demo"); location.reload(); };
  }
})();
