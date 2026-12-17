/* Service worker: membuat aplikasi cepat dan bisa dibuka tanpa sinyal.
   Naikkan nomor VERSI setiap kali Anda mengganti berkas aplikasi. */
const VERSI = "spp-v3.5.5";
const INTI = ["./", "index.html", "config.js", "manifest.webmanifest", "assets/app.js", "assets/app.css", "assets/fonts.css",
  "assets/fonts/inter.woff2", "assets/fonts/jakarta.woff2", "assets/fonts/amiri.woff2",
  "assets/vendor/xlsx.full.min.js", "assets/vendor/qrcode.js",
  "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/favicon.svg"];

self.addEventListener("install", e => { e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI && x !== "spp-sdk" && x.startsWith("spp-")).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  /* SDK Firebase (versi tetap, tidak berubah): simpan setelah pemakaian pertama */
  if (u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/")) {
    e.respondWith(caches.open("spp-sdk").then(async c => (await c.match(r)) || fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; })));
    return;
  }
  if (u.origin !== location.origin) return; // Firestore, Auth, dan WhatsApp tidak disentuh
  /* Halaman: coba jaringan dulu agar pembaruan cepat sampai, cadangan dari cache */
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).catch(() => caches.match("index.html")));
    return;
  }
  /* Berkas statis: cache dulu, perbarui di latar belakang */
  e.respondWith(caches.match(r).then(hit => {
    const jaringan = fetch(r).then(res => { if (res.ok) caches.open(VERSI).then(c => c.put(r, res.clone())); return res; }).catch(() => hit);
    return hit || jaringan;
  }));
});
