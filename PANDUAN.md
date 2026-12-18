# Panduan SPP PTQ Imam Ath Thobari (v2.0.0)

## 1. Isi paket

| Berkas / folder | Fungsi |
|---|---|
| `index.html`, `assets/`, `sw.js`, `manifest.webmanifest` | Aplikasi jadi. Ini yang diunggah ke hosting. |
| `config.js` | **Satu-satunya berkas yang perlu Anda edit**: konfigurasi Firebase. |
| `firestore.rules` | Aturan keamanan database (ditempel di Firebase Console). |
| `.htaccess` | Pengaturan HTTPS dan cache untuk Hostinger. |
| `kebijakan-privasi.html` | Halaman privasi (wajib untuk Play Store). Isi tanggal dan kontak. |
| `.well-known/assetlinks.json` | Penghubung aplikasi Play Store dengan domain (diisi nanti, lihat bagian 6). |
| `src/`, `package.json`, `tailwind.config.js` | Kode sumber, hanya perlu bila ingin mengubah tampilan atau fitur. |

## 2. Mencoba dulu (tanpa Firebase)

1. Ekstrak ZIP, lalu buka `index.html` di browser. Pilih **Masuk sebagai Bendahara**.
2. Mode Demo menyimpan data di browser itu saja. Semua fitur bisa dicoba: bayar, kwitansi, impor, biaya lain, kas, dan seterusnya.
3. Catatan: service worker dan kode QR kwitansi baru bekerja penuh bila aplikasi dibuka lewat `https://` (hosting) atau `http://localhost`.

## 3. Memasang Firebase (paket gratis Spark)

1. Buka console.firebase.google.com, **Add project**.
2. **Build > Firestore Database > Create database**. Pilih *production mode*, lokasi `asia-southeast2` (Jakarta).
3. **Build > Authentication > Get started**, aktifkan **Email/Password**.
4. **Project settings > Your apps > Web (`</>`)**, daftarkan aplikasi, lalu salin isi `firebaseConfig` ke `config.js`.
5. **Authentication > Users > Add user**: buat akun bendahara dan akun pimpinan.
6. **Firestore > Start collection** bernama `users`. Untuk tiap akun, buat dokumen dengan **ID = UID akun** (kolom UID di daftar Users) dan isi:

   | Field | Bendahara | Pimpinan |
   |---|---|---|
   | `role` | `bendahara` | `admin` |
   | `nama` | nama bendahara | nama pimpinan |

7. **Firestore > Rules**: tempel isi `firestore.rules`, lalu **Publish**. Aturan ini wajib diperbarui jika Anda sebelumnya memakai versi 1, karena ada koleksi baru (`biaya`, `pengeluaran`, `pengaturan`).
8. Setelah domain hosting aktif: **Authentication > Settings > Authorized domains > Add domain**, tambahkan domain Anda (misal `spp.domainanda.com`). Tanpa ini, login ditolak.

## 4. Mengunggah ke Hostinger

1. Di hPanel, pastikan domain atau subdomain sudah dibuat dan **SSL aktif** (gratis di Hostinger).
2. **File Manager > public_html** (atau folder subdomain). Unggah **isi** folder aplikasi, bukan folder induknya: `index.html`, `config.js`, `sw.js`, `manifest.webmanifest`, `.htaccess`, `kebijakan-privasi.html`, folder `assets` dan `.well-known`. Folder `src` tidak perlu diunggah.
3. Buka `https://domainanda.com`. Login dengan akun bendahara.
4. Buka **Pengaturan**, isi alamat, kota, nama bendahara dan pimpinan, rekening, dan **alamat aplikasi** (untuk kode QR kwitansi). Unggah logo, stempel, dan tanda tangan.
5. **Setiap kali Anda mengganti berkas aplikasi**, ubah nomor `VERSI` di baris atas `sw.js` (misal `spp-v2.0.1`) agar ponsel pengguna mengambil versi baru.

## 5. Pemakaian fitur baru

- **Impor santri**: Santri > Impor > Unduh template > isi > unggah. Baris diperiksa dulu; yang bermasalah ditampilkan alasannya dan tidak ikut masuk. NIS yang sudah ada dilewati, bukan ditimpa.
- **Diskon atau beasiswa**: di form santri, pilih persen atau rupiah. Perubahan berlaku mulai bulan yang Anda pilih dan tidak mengubah bulan yang sudah dibayar.
- **Biaya lain**: menu Biaya Lain > Tagih Biaya. Bisa untuk semua santri, satu jenjang, satu kelas, atau satu santri. Tiap tagihan dibayar dan dikwitansikan sendiri.
- **Pengeluaran dan laporan kas**: menu Kas. Saldo bulanan = semua pemasukan dikurangi pengeluaran. Tersedia Cetak Laporan Kas A4.
- **Kenaikan kelas**: Santri > Naik kelas, awal Juli. Usulan diisi dari nama kelas (VII ke VIII, IX ke lulus, dan seterusnya). Santri lulus ditandai berhenti ditagih, riwayat tagihan lama tetap utuh. Nominal SPP tidak berubah otomatis.
- **Pengingat WhatsApp massal**: SPP Belum Lunas > Pengingat massal. WhatsApp tidak mengizinkan kiriman otomatis, jadi satu klik per wali; aplikasi mencatat siapa yang sudah dikirimi.
- **Kwitansi dengan QR**: QR membuka halaman aplikasi dan menampilkan status kwitansi (sah atau dibatalkan). Hanya petugas yang sudah login yang bisa membukanya; wali tidak bisa memverifikasi sendiri.
- **Ekspor Excel**: tombol Ekspor di tiap halaman, dan **Pengaturan > Unduh cadangan lengkap**. Lakukan cadangan berkala.

## 6. Menjadi aplikasi Play Store (Trusted Web Activity)

Aplikasi ini adalah PWA, jadi dibungkus sebagai aplikasi Android tanpa menulis ulang.

**Syarat yang sudah dipenuhi:** manifest, ikon 192/512/maskable, service worker, HTTPS (setelah di Hostinger), halaman privasi.

**Langkah:**
1. Buat akun Google Play Console (biaya pendaftaran sekali bayar). Akun yayasan memerlukan verifikasi organisasi. Untuk akun pribadi baru, Google mewajibkan uji tertutup dengan sejumlah penguji dalam beberapa pekan sebelum rilis publik. Angka dan aturannya berubah dari waktu ke waktu, jadi baca syarat terbaru di Pusat Bantuan Play Console sebelum merencanakan jadwal.
2. Buka **pwabuilder.com**, masukkan alamat aplikasi, lalu pilih **Package for stores > Android**. Tentukan *Package ID* (misal `id.or.imamaththobari.spp`) dan simpan berkas *signing key* yang dihasilkan di tempat aman. Alternatifnya memakai Bubblewrap CLI dari Google.
3. Unggah berkas `.aab` hasilnya ke Play Console.
4. Di Play Console: **Setup > App signing**, salin **SHA-256 certificate fingerprint**.
5. Isi `.well-known/assetlinks.json` (ganti `package_name` dan fingerprint), lalu unggah ke `https://domainanda.com/.well-known/assetlinks.json`. Tanpa ini, aplikasi menampilkan bilah alamat browser.
6. Lengkapi data toko: deskripsi, tangkapan layar, kategori, formulir **Data safety**, dan **URL kebijakan privasi** (`https://domainanda.com/kebijakan-privasi.html`, isi dulu tanggal dan kontaknya).

## 7. Mengubah kode (opsional)

```
npm install
npm run build      # membuat assets/app.css dan assets/app.js
```
Kode sumber ada di `src/js/`. Hanya `store.js` yang berbicara dengan Firebase; bila kelak pindah ke server sendiri di Hostinger (PHP dan MySQL), cukup tulis versi ketiga dari `store.js` dengan fungsi yang sama.

## 8. Batasan yang perlu diketahui

- **Kuota gratis Firebase** terbatas per hari (jumlah baca dan tulis). Aplikasi membaca seluruh data saat dibuka dan memakai cache lokal untuk menghematnya. Bila santri mencapai ratusan dan riwayat bertahun-tahun, pantau penggunaan di Firebase Console atau pertimbangkan membatasi data per tahun ajaran.
- **Batas nominal pembayaran** diperiksa oleh aplikasi dan transaksi atomik Firestore, tetapi aturan server belum menolak pembayaran melebihi tagihan bila seseorang menulis langsung ke database dengan akun bendahara.
- **Impor dan ekspor Excel** memakai SheetJS 0.18.5, versi terakhir yang tersedia di npm. Versi itu memiliki kerentanan yang sudah diketahui dan baru diperbaiki di rilis SheetJS yang hanya dibagikan lewat situs mereka. Impor hanya berkas dari sumber tepercaya (template buatan sendiri).
- **Mode Demo** menyimpan data hanya di browser; jangan dipakai untuk uang sungguhan.
- Kode di folder ini sudah diuji penuh pada Mode Demo. **Mode Firebase dan `firestore.rules` belum diuji di Firebase sungguhan**, jadi uji dengan data percobaan sebelum dipakai.

## Sistem desain (v3)

Token ada di bagian atas `src/base.css` (warna, radius, elevasi, fokus). Warna merek: biru `#2563EB`, navy `#0B1B3F`, latar `#E6EEFF`. Latar halaman memakai gradasi biru lembut; gradasi biru tua dipakai hanya di hero, header ponsel, dan layar masuk. Pesan singkat dan pemberitahuan memakai komponen alert (`notif()` di `src/js/ui.js`, `toast()` di `src/js/util.js`). Setelah mengubah berkas di `src/`, jalankan `npm run build` dan naikkan `VERSI` di `sw.js`. Prompt untuk Figma ada di `prompt-figma.txt` (di luar folder aplikasi).

## Fitur v3.1

- **Dasbor KPI:** tiap kartu menunjukkan perubahan dari bulan lalu dan grafik mini, bisa diketuk untuk membuka rinciannya. Target kelancaran diatur di Pengaturan. Ada kartu umur tunggakan dan saldo kas.
- **Pengingat jatuh tempo:** bila hari ini dalam rentang pengingat (Pengaturan), dasbor menampilkan tombol kirim pengingat. Pesan otomatis memakai template "Sebelum jatuh tempo" sebelum tanggal jatuh tempo dan "Menunggak" sesudahnya.
- **Template pesan WA:** ubah di Pengaturan, lengkap dengan pratinjau. Kosong berarti memakai teks bawaan.
- **Kirim kwitansi ke WA:** tombol hijau di Transaksi dan setelah pembayaran. Di ponsel memakai menu bagikan; di komputer, unduh gambar lalu lampirkan.
- **Cetak laporan:** pilih bagian, jenjang, arah kertas, lihat pratinjau, lalu cetak.
- **Tampilan:** mode gelap (Pengaturan), splash dan kerangka pemuatan, tombol Back Android menutup dialog lalu kembali ke tab sebelumnya, dialog menjadi lembar dari bawah di ponsel.

## Checklist sebelum dipakai untuk uang sungguhan (v3.3)

1. **Jangan pakai Mode Demo untuk data asli.** Isi `config.js` dengan konfigurasi Firebase, lalu matikan Mode Demo di halaman masuk.
2. **Pasang aturan Firestore.** Tempel isi `firestore.rules` di Firebase Console, tab Firestore, Rules, lalu Publish. Tanpa ini data tidak aman atau malah ditolak.
3. **Buat akun dan peran.** Di Authentication, tambah pengguna (email dan password). Di Firestore, buat dokumen `users/{uid}` dengan field `role` bernilai `bendahara` atau `admin`.
4. **Batasi akses.** Di Authentication, Settings, matikan pendaftaran sendiri bila ada. Beri akun Bendahara hanya kepada orang yang memang menerima uang.
5. **Uji dulu dengan 3 santri.** Catat satu pembayaran, cetak kwitansi, batalkan, lalu cek angka di Beranda, Kas, dan Tagihan SPP.
6. **Cadangan rutin.** Unduh cadangan dari Pengaturan setiap akhir pekan, simpan di Google Drive atau flashdisk.
7. **Hanya impor berkas Excel dari sumber tepercaya.**
8. **Perbarui aplikasi.** Timpa semua berkas kecuali `config.js`, lalu muat ulang sekali agar versi baru dipakai.
9. **Hosting.** Pakai HTTPS (Firebase Hosting atau Hostinger dengan SSL). PWA, tombol Bagikan, dan Play Store (TWA) butuh HTTPS.
10. **Rencana cadangan koneksi.** Aplikasi butuh internet pada mode Firebase. Siapkan buku kas kertas bila sinyal hilang.

## Pembaruan v3.4
- Palet warna diganti ke violet mengikuti frame terbaru (token ada di `:root` pada `src/base.css`).
- Filter "Pilih Kelas" menggantikan tombol SMP/SMK di header; periode (bulan dan tahun) ada dalam satu kotak.
- Ikon lonceng menampilkan pemberitahuan: jatuh tempo, tunggakan lebih dari 3 bulan, identitas pondok belum lengkap, dan Mode Demo. Penanda "sudah dibaca" disimpan per perangkat.
- Beranda tidak lagi menampilkan Peta pelunasan dan Biaya lain. Biaya lain tetap bisa dibuka dari menu Lainnya.

## Pembaruan v3.5.0
- Warna kembali ke biru desain sistem (Primary #2563EB, Navy #0B1B3F, Soft #E6EEFF, Surface #F8FAFC, Ink #0B1220, Muted #55607A, Border #DCE3F0).
- Header sidebar baru: logo persegi biru dengan ikon lencana-bintang-centang; pencarian cepat dan tombol ciut sidebar dihapus.
- HP: bilah atas penuh (tanpa sudut bulat), latar rata, tombol Cetak Laporan hanya ikon.
- Radius kartu, dialog, dan hero 8px.
- Halaman Pengaturan dirancang ulang: menu bagian, kartu berjudul, tombol simpan melayang.

## Pembaruan v3.5.1 dan cara mengganti ikon aplikasi
Ikon aplikasi kembali ke bintang delapan dengan buku terbuka di atas ubin biru bergradasi.

Cara mengganti ikon aplikasi:
1. Siapkan gambar persegi PNG. Ukuran: 512x512 (`icon-512.png`), 192x192 (`icon-192.png`), 180x180 (`apple-touch-icon.png`), dan 512x512 untuk `maskable-512.png` (isi gambar tetap di tengah, sisakan margin sekitar 15% di tiap sisi).
2. Timpa keempat berkas itu di folder `assets/icons/` dengan nama yang sama.
3. Ganti juga `assets/icons/favicon.svg` (ikon tab browser) bila ingin gambar baru.
4. Untuk logo di dalam aplikasi (sidebar, header HP, kop cetak), cukup unggah logo di Pengaturan > Logo, stempel, dan tanda tangan. Tanpa unggahan, aplikasi memakai bintang bawaan (fungsi `logo()` di `src/js/ui.js`).
5. Naikkan nomor versi `VERSI` di `sw.js` (misalnya `spp-v3.5.2`) supaya cache lama terhapus, lalu jalankan `npm run build` dan unggah ulang.
6. Di ponsel, hapus aplikasi yang sudah terpasang dan pasang ulang. Ikon layar utama tidak berubah otomatis.
7. Bila nanti dibuat untuk Play Store, pakai `icon-512.png` sebagai ikon toko dan `maskable-512.png` sebagai ikon adaptif.

Pembaruan lain: header HP tanpa motif batik (gradasi saja), garis pemisah tipis di bawah judul sidebar, tombol ciut sidebar (tanda kecil di samping judul) kembali, kartu Tagihan di HP dirapikan, dan jarak kartu Sisa tagihan dilonggarkan.

## Pembaruan v3.5.2
Halaman Riwayat Transaksi dirombak: toolbar (cari, Metode, Ekspor, Kirim Masal), tabel dengan nama dan kelas santri, tombol aksi ikon (WhatsApp, cetak, hapus), halaman 6 baris per halaman, dan kartu rapi di HP.

## Pembaruan v3.5.3
- Menu samping yang diciutkan kini berlatar navy dengan menu aktif biru.
- Halaman Biaya Lain mengikuti desain (filter status, aksi ikon, tombol Selesai, 6 baris per halaman, kartu di HP).
- Ikon WhatsApp memakai gelembung dengan gagang telepon di semua tombol WA.
- Animasi halaman: judul dan kartu masuk bertahap, baris tabel muncul bertahap, angka KPI naik, tombol menekan dan terangkat, lonceng bergoyang, dialog dan lembar bawah di HP bergeser masuk. Animasi dimatikan otomatis bila perangkat memilih "kurangi gerak".

## Pembaruan v3.5.4
- Menu samping yang diciutkan kembali mengikuti tema (putih di mode terang, gelap di mode gelap).
- Halaman Kas Pondok: judul dan aksi di header, tiga kartu ringkasan, ikon dompet baru di menu.
- Halaman bergeser halus di HP (arah mengikuti urutan menu).
- Tarik layar ke bawah untuk menyegarkan data (layar sentuh).
- Pembayaran tersimpan: kartu berkedip hijau, riak, dan centang melompat.
- Angka KPI menghitung dari nilai lama ke nilai baru, naik atau turun (hijau bila naik, merah bila turun).
- Ikon WhatsApp memakai logo resmi bergaya.

## Pembaruan v3.5.5
Tombol aksi di tabel pengeluaran (Kas Pondok) kini ikon tempat sampah seperti di Riwayat Transaksi. Garis pembatas di mode gelap (Kas Pondok, Data Santri, dan lainnya) dibuat redup mengikuti tema.

## Pembaruan v3.5.6
Kwitansi cetak/PDF kini memakai model yang sama dengan gambar kwitansi WhatsApp (kepala biru, kotak jumlah, cap LUNAS, tanda tangan bendahara). Sebelumnya ada dua model terpisah.
