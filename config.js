/* =====================================================================
   KONFIGURASI APLIKASI  (satu-satunya file yang perlu Anda edit)
   Tidak perlu build ulang setelah mengubah file ini.
   ===================================================================== */
window.SPP_CONFIG = {

  /* --- Firebase: Firebase Console > Project settings > Your apps > Web app ---
     Selama apiKey masih "ISI_...", aplikasi hanya berjalan di Mode Demo.
     Catatan: apiKey Firebase untuk web memang tidak rahasia; yang melindungi data
     adalah aturan Firestore (firestore.rules) dan login. */
  firebaseConfig: {
    apiKey:            "AIzaSyDQgIcMjtMFteMhLbIXXZ9xMZUWACCQLls",
    authDomain:        "spp-ptq.firebaseapp.com",
    projectId:         "spp-ptq",
    storageBucket:     "spp-ptq.firebasestorage.app",
    messagingSenderId: "635681054223",
    appId:             "1:635681054223:web:f0a455daa4228403cf4d7a"
  },
  firebaseVersion: "10.14.1",

  /* --- Nilai awal identitas pondok. Setelah login, ubah lewat menu Pengaturan. --- */
  pengaturanAwal: {
    nama: "PTQ Imam Ath Thobari",
    alamat: "Jl. Kampung Lebak Nangka RT 06 RW 06 Desa Petir Kec. Dramaga Kab. Bogor",
    kontak: "",
    kota: "Bogor",
    bendahara: "",
    pimpinan: "",
    rekeningBSI: "",
    jatuhTempo: 10,
    urlAplikasi: ""
  }
};

