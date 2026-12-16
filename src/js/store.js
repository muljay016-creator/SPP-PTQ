/* Penyimpanan data. Dua implementasi dengan antarmuka yang sama:
   tokoDemo()     -> localStorage (percobaan)
   tokoFirebase() -> Firebase Auth + Firestore
   Bila nanti pindah ke server Hostinger (PHP/MySQL), cukup tulis implementasi ketiga
   dengan fungsi-fungsi yang sama; tampilan tidak perlu diubah. */
import { storage, toast, pad, geser, hariIni, periodeKini, kelompokkan, netoTarif } from "./util.js";
import { firebaseConfig, FIREBASE_VERSION } from "./core.js";

/* ===================== Data contoh (Mode Demo) ===================== */
export function dataContoh() {
  const now = new Date(), kini = periodeKini();
  const awalTA = `${now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1}-07`;
  const daftar = [
    ["Ahmad Fauzan Hakim", "SMP", "VII A", "Bpk. Hendra Hakim", 750000], ["Muhammad Rizki Ramadhan", "SMP", "VII A", "Ibu Siti Aminah", 750000],
    ["Abdullah Azzam", "SMP", "VII B", "Bpk. Yusuf Maulana", 750000], ["Fathir Al Ghifari", "SMP", "VIII A", "Bpk. Dedi Kurniawan", 750000],
    ["Hanif Nur Hidayat", "SMP", "VIII A", "Ibu Nur Hayati", 750000], ["Raihan Maulana Yusuf", "SMP", "VIII B", "Bpk. Asep Saepudin", 750000],
    ["Zaid Abdurrahman", "SMP", "IX A", "Bpk. Rahmat Hidayat", 800000], ["Salman Al Farisi", "SMP", "IX A", "Ibu Dewi Lestari", 800000],
    ["Ilham Akbar Pratama", "SMP", "IX B", "Bpk. Agus Pratama", 800000], ["Naufal Hafizh", "SMK", "X TKJ", "Bpk. Irfan Setiawan", 900000],
    ["Dzaki Aulia Rahman", "SMK", "X TKJ", "Ibu Rina Marlina", 900000], ["Arkan Putra Nugraha", "SMK", "X RPL", "Bpk. Bambang Nugraha", 900000],
    ["Fikri Haikal", "SMK", "XI TKJ", "Bpk. Ujang Supriatna", 950000], ["Yazid Ibrahim", "SMK", "XI RPL", "Ibu Fatimah Zahra", 950000],
    ["Luqman Hakim", "SMK", "XI RPL", "Bpk. Sofyan Hadi", 950000], ["Wildan Firdaus", "SMK", "XII TKJ", "Bpk. Cecep Firdaus", 1000000],
    ["Hamzah Asadullah", "SMK", "XII RPL", "Ibu Lilis Suryani", 1000000], ["Umar Faruq", "SMK", "XII RPL", "Bpk. Taufik Ismail", 1000000]
  ];
  const diskon = { 1: { diskonJenis: "persen", diskonNilai: 20, diskonAlasan: "Yatim" }, 13: { diskonJenis: "nominal", diskonNilai: 100000, diskonAlasan: "Hafizh berprestasi" } };
  const santri = daftar.map((d, i) => ({
    nis: String(2026001 + i), nama: d[0], jenjang: d[1], kelas: d[2], wali: d[3],
    wa: "62812000000" + pad(i + 1), mulai: awalTA, keluar: "", tarif: [{ mulai: awalTA, nominal: d[4], ...(diskon[i] || {}) }], punyaTransaksi: true
  }));
  const trx = []; let urut = 0;
  for (let p = awalTA; p <= kini; p = geser(p, 1)) {
    santri.forEach((s, i) => {
      let rasio = 1;
      if (p === kini) rasio = [1, 1, 0, 1, .5, 1, 0, 1, 1][i % 9];
      else if (i === 6 && p >= geser(kini, -2)) rasio = 0;
      else if (i === 12 && p === geser(kini, -1)) rasio = .5;
      if (!rasio) return;
      const neto = netoTarif(s.tarif[0]).neto, hari = p === kini ? Math.min(1 + i % 9, now.getDate()) : 2 + i % 8;
      trx.push({ id: `TRX-${p.replace("-", "")}${pad(hari)}-DEMO${pad(++urut)}`, jenis: "spp", label: "", nis: s.nis, nama: s.nama, kelas: `${s.jenjang} ${s.kelas}`, wali: s.wali,
        periode: p, jumlah: Math.round(neto * rasio), sisaSetelah: Math.round(neto * (1 - rasio)),
        metode: ["Tunai", "Transfer BSI", "QRIS"][i % 3], tanggal: `${p}-${pad(hari)}`, petugas: "Bendahara Demo", status: "sah" });
    });
  }
  /* Biaya lain */
  const biaya = [], tanggalBiaya = `${awalTA}-05`;
  const tagih = (idx, judul, jumlah, bayar) => {
    const s = santri[idx], id = `BYA-DEMO-${pad(biaya.length + 1)}`;
    biaya.push({ id, nis: s.nis, judul, jumlah, tanggal: tanggalBiaya, jatuhTempo: "", status: "aktif", petugas: "Bendahara Demo" });
    if (bayar) trx.push({ id: `TRX-${kini.replace("-", "")}0${3 + (urut % 5)}-DEMO${pad(++urut)}`, jenis: "lain", label: judul, biayaId: id, nis: s.nis, nama: s.nama, kelas: `${s.jenjang} ${s.kelas}`, wali: s.wali,
      periode: id, jumlah: bayar, sisaSetelah: jumlah - bayar, metode: "Tunai", tanggal: `${kini}-0${3 + (urut % 5)}`, petugas: "Bendahara Demo", status: "sah" });
  };
  tagih(0, "Seragam", 450000, 450000); tagih(1, "Seragam", 450000, 200000); tagih(2, "Seragam", 450000, 0);
  for (let i = 9; i < 18; i++) tagih(i, "Uang Kegiatan Semester", 250000, i < 15 ? 250000 : 0);
  /* Pengeluaran */
  const pengeluaran = []; let k = 0;
  for (let p = awalTA; p <= kini; p = geser(p, 1)) {
    [["Honor ustadz", "Honor ustadz dan pengajar", 6000000, 8], ["Konsumsi", "Belanja dapur santri", 4500000, 5], ["Listrik dan air", "Tagihan listrik, air, internet", 1250000, 12]].forEach(([kategori, uraian, jumlah, hari]) => {
      const h = p === kini ? Math.min(hari, now.getDate()) : hari;
      pengeluaran.push({ id: `KLR-DEMO-${pad(++k)}`, tanggal: `${p}-${pad(h)}`, kategori, uraian, jumlah, metode: kategori === "Honor ustadz" ? "Transfer BSI" : "Tunai", petugas: "Bendahara Demo", status: "sah" });
    });
  }
  return { santri, trx, biaya, pengeluaran, pengaturan: {} };
}

/* ===================== Mode Demo ===================== */
export function tokoDemo() {
  const KEY = "spp_demo_v2";
  let mem = null, cb = () => {};
  const lengkapi = x => ({ santri: [], trx: [], biaya: [], pengeluaran: [], pengaturan: {}, ...x });
  const baca = () => {
    try { const x = JSON.parse(storage.get(KEY)); if (x?.santri && x?.trx) return (mem = lengkapi(x)); } catch { /* data rusak: buat ulang */ }
    if (!mem) { mem = dataContoh(); storage.set(KEY, JSON.stringify(mem)); }
    return mem;
  };
  const tulis = db => {
    mem = db;
    if (!storage.set(KEY, JSON.stringify(db))) toast("Peringatan: penyimpanan browser penuh atau tidak tersedia. Perubahan tidak tersimpan.");
    cb(structuredClone(db));
  };
  return {
    mulai(f) { cb = f; cb(structuredClone(baca())); return () => { cb = () => {}; }; },
    segarkan() { cb(structuredClone(baca())); },
    reset() { storage.del(KEY); mem = null; cb(structuredClone(baca())); },
    async simpanSantri(s, baru) {
      const db = baca(), i = db.santri.findIndex(x => x.nis === s.nis);
      if (baru && i >= 0) throw new Error("NIS sudah terdaftar.");
      if (i >= 0) db.santri[i] = s; else db.santri.push({ ...s, punyaTransaksi: false });
      tulis(db);
    },
    async simpanBanyakSantri(list, baru) {
      const db = baca();
      list.forEach(s => {
        const i = db.santri.findIndex(x => x.nis === s.nis);
        if (baru) { if (i >= 0) throw new Error(`NIS ${s.nis} sudah terdaftar.`); db.santri.push({ ...s, punyaTransaksi: false }); }
        else if (i >= 0) db.santri[i] = { ...db.santri[i], ...s };
      });
      tulis(db);
    },
    async hapusSantri(nis) {
      const db = baca();
      if (db.trx.some(t => t.nis === nis)) throw new Error("Santri sudah punya transaksi. Isi 'Periode terakhir ditagih' untuk menonaktifkan.");
      db.santri = db.santri.filter(s => s.nis !== nis); tulis(db);
    },
    async bayar(t, tagihan) {
      const db = baca();
      const sudah = db.trx.filter(x => x.nis === t.nis && x.periode === t.periode && x.status === "sah").reduce((a, x) => a + x.jumlah, 0);
      if (sudah + t.jumlah > tagihan) throw new Error("Nominal melebihi sisa tagihan. Data mungkin sudah berubah.");
      const hasil = { ...t, sisaSetelah: tagihan - sudah - t.jumlah };
      db.trx.push(hasil); tulis(db); return hasil;
    },
    async batal(id, alasan) {
      const db = baca(), t = db.trx.find(x => x.id === id);
      if (!t || t.status !== "sah") throw new Error("Transaksi tidak ditemukan atau sudah dibatalkan.");
      Object.assign(t, { status: "batal", alasanBatal: alasan, dibatalkanPada: hariIni() }); tulis(db);
    },
    async tambahBiaya(list) { const db = baca(); db.biaya.push(...list); tulis(db); },
    async batalBiaya(id, alasan) {
      const db = baca(), b = db.biaya.find(x => x.id === id);
      if (!b || b.status !== "aktif") throw new Error("Tagihan sudah dibatalkan.");
      if (db.trx.some(t => t.status === "sah" && t.nis === b.nis && t.periode === id)) throw new Error("Tagihan sudah ada pembayaran. Batalkan pembayarannya dulu.");
      Object.assign(b, { status: "batal", alasanBatal: alasan, dibatalkanPada: hariIni() }); tulis(db);
    },
    async simpanPengeluaran(x) { const db = baca(); db.pengeluaran.push(x); tulis(db); },
    async batalPengeluaran(id, alasan) {
      const db = baca(), x = db.pengeluaran.find(y => y.id === id);
      if (!x || x.status !== "sah") throw new Error("Pengeluaran sudah dibatalkan.");
      Object.assign(x, { status: "batal", alasanBatal: alasan, dibatalkanPada: hariIni() }); tulis(db);
    },
    async simpanPengaturan(p) { const db = baca(); db.pengaturan = p; tulis(db); }
  };
}

/* ===================== Firebase ===================== */
export async function tokoFirebase() {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
  const [A, AU, F] = await Promise.all([import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-firestore.js`)]);
  const app = A.initializeApp(firebaseConfig), auth = AU.getAuth(app);
  /* Cache lokal: membaca ulang data tanpa menghabiskan kuota baca gratis, dan tetap terbuka saat sinyal buruk */
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch { db = F.getFirestore(app); }
  const tagihanRef = (nis, p) => F.doc(db, "tagihan", `${nis}_${p}`);
  return {
    auth: {
      pantau: f => AU.onAuthStateChanged(auth, f),
      masuk: async (e, p, ingat = true) => { try { await AU.setPersistence(auth, ingat ? AU.browserLocalPersistence : AU.browserSessionPersistence); } catch { /* lanjut dengan bawaan */ } return AU.signInWithEmailAndPassword(auth, e, p); },
      lupa: e => AU.sendPasswordResetEmail(auth, e),
      keluar: () => AU.signOut(auth),
      async profil(uid) { const s = await F.getDoc(F.doc(db, "users", uid)); return s.exists() ? s.data() : null; }
    },
    mulai(f, gagal) {
      const d = { santri: null, trx: null, biaya: null, pengeluaran: null, pengaturan: undefined };
      const siap = () => { if (d.santri && d.trx && d.biaya && d.pengeluaran && d.pengaturan !== undefined) f({ ...d }); };
      const dengar = (nama, kunci) => F.onSnapshot(F.collection(db, nama), s => { d[kunci] = s.docs.map(x => x.data()); siap(); }, gagal);
      const u = [dengar("santri", "santri"), dengar("transaksi", "trx"), dengar("biaya", "biaya"), dengar("pengeluaran", "pengeluaran"),
        F.onSnapshot(F.doc(db, "pengaturan", "umum"), s => { d.pengaturan = s.exists() ? s.data() : {}; siap(); }, gagal)];
      return () => u.forEach(x => x());
    },
    segarkan() {},
    simpanSantri(s, baru) {
      return F.runTransaction(db, async tx => {
        const ref = F.doc(db, "santri", s.nis), lama = await tx.get(ref);
        if (baru && lama.exists()) throw new Error("NIS sudah terdaftar.");
        tx.set(ref, { ...s, punyaTransaksi: lama.exists() ? !!lama.data().punyaTransaksi : false });
      });
    },
    async simpanBanyakSantri(list, baru) {
      for (const grup of kelompokkan(list, 400)) {
        const b = F.writeBatch(db);
        grup.forEach(s => baru ? b.set(F.doc(db, "santri", s.nis), { ...s, punyaTransaksi: false }) : b.update(F.doc(db, "santri", s.nis), s));
        await b.commit();
      }
    },
    hapusSantri: nis => F.deleteDoc(F.doc(db, "santri", nis)),
    /* Transaksi atomik: mencegah dua bendahara membayar tagihan yang sama melebihi nominal */
    bayar(t, tagihan) {
      return F.runTransaction(db, async tx => {
        const ref = tagihanRef(t.nis, t.periode), snap = await tx.get(ref);
        const sudah = snap.exists() ? snap.data().dibayar : 0;
        if (sudah + t.jumlah > tagihan) throw new Error("Nominal melebihi sisa tagihan.");
        const hasil = { ...t, sisaSetelah: tagihan - sudah - t.jumlah, uid: auth.currentUser.uid };
        tx.set(F.doc(db, "transaksi", t.id), hasil);
        tx.set(ref, { nis: t.nis, periode: t.periode, dibayar: sudah + t.jumlah, trxTerakhir: t.id });
        tx.update(F.doc(db, "santri", t.nis), { punyaTransaksi: true });
        return hasil;
      });
    },
    batal(id, alasan) {
      return F.runTransaction(db, async tx => {
        const ref = F.doc(db, "transaksi", id), snap = await tx.get(ref);
        if (!snap.exists() || snap.data().status !== "sah") throw new Error("Transaksi sudah dibatalkan.");
        const t = snap.data(), tr = tagihanRef(t.nis, t.periode), tg = await tx.get(tr);
        tx.update(ref, { status: "batal", alasanBatal: alasan, dibatalkanPada: hariIni() });
        tx.set(tr, { nis: t.nis, periode: t.periode, dibayar: tg.data().dibayar - t.jumlah, trxTerakhir: id });
      });
    },
    async tambahBiaya(list) {
      for (const grup of kelompokkan(list, 400)) {
        const b = F.writeBatch(db);
        grup.forEach(x => b.set(F.doc(db, "biaya", x.id), x));
        await b.commit();
      }
    },
    batalBiaya(id, alasan) {
      return F.runTransaction(db, async tx => {
        const ref = F.doc(db, "biaya", id), snap = await tx.get(ref);
        if (!snap.exists() || snap.data().status !== "aktif") throw new Error("Tagihan sudah dibatalkan.");
        const tg = await tx.get(tagihanRef(snap.data().nis, id));
        if (tg.exists() && tg.data().dibayar > 0) throw new Error("Tagihan sudah ada pembayaran. Batalkan pembayarannya dulu.");
        tx.update(ref, { status: "batal", alasanBatal: alasan, dibatalkanPada: hariIni() });
      });
    },
    simpanPengeluaran: x => F.setDoc(F.doc(db, "pengeluaran", x.id), x),
    batalPengeluaran: (id, alasan) => F.updateDoc(F.doc(db, "pengeluaran", id), { status: "batal", alasanBatal: alasan, dibatalkanPada: hariIni() }),
    simpanPengaturan: p => F.setDoc(F.doc(db, "pengaturan", "umum"), p)
  };
}
