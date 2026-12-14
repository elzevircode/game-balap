# Distribusi Windows

**Status versi 3.1** – `release/ApexRush.exe` di GitHub belum bertanda tangan Authenticode. Belum ada edisi Microsoft Store yang disahkan. Pemain dapat membuka [Apex Rush lewat Edge atau Chrome](https://elzevircode.github.io/game-balap/) lalu memilih **Pasang di laptop**. Biarkan SmartScreen aktif.

## Memilih jalur penerbitan

| Tujuan | Persyaratan | Hasil |
| --- | --- | --- |
| Instal lewat Microsoft Store | Akun pengembang, identitas produk dan sertifikasi Microsoft | Microsoft menandatangani paket MSIX untuk distribusi melalui Store. EXE lepas di GitHub tetap terpisah. |
| Tanda tangan EXE publik melalui SignPath Foundation | Proyek open source yang disetujui SignPath, alur build terverifikasi dan persetujuan penandatanganan | EXE Authenticode setelah verifikasi. SmartScreen masih dapat memberi peringatan untuk berkas baru. |

Tidak ada sertifikat buatan sendiri yang perlu dipasang. SHA-256 digunakan untuk membandingkan isi berkas. Kepercayaan Windows terhadap penerbit dan reputasi SmartScreen diperiksa terpisah.

## Microsoft Store

1. Masuk ke [Partner Center](https://partner.microsoft.com/dashboard) dengan akun penerbit terverifikasi. Daftarkan nama produk yang tersedia untuk edisi MSIX.
2. Salin data **Product identity** persis dari Partner Center ke **Settings → Secrets and variables → Actions → Variables** di GitHub. Gunakan tabel berikut.

| Variabel | Nilai |
| --- | --- |
| `STORE_IDENTITY_NAME` | Package/Identity/Name |
| `STORE_IDENTITY_PUBLISHER` | Package/Identity/Publisher lengkap, termasuk awalan `CN=` |
| `STORE_PUBLISHER_DISPLAY_NAME` | Package/Properties/PublisherDisplayName |
| `STORE_DISPLAY_NAME` | Nama yang dipesan, nilai awal Apex Rush |

3. Di **Actions → Windows release → Run workflow**, pilih `main` dan `microsoft-store`. Ekstrak hasil `unsigned-for-partner-center-only`. Unggah berkas MSIX ke pengajuan paket di Partner Center, lengkapi informasi produk dan kirim untuk sertifikasi.
4. Jelaskan kebutuhan kemampuan `runFullTrust` saat diminta. Peluncur desktop Go menjalankan server loopback di 127.0.0.1 untuk aset game dan membuka Edge atau Chrome dalam jendela aplikasi. Uji paket pada perangkat Windows dan penuhi kebijakan Store sebelum merilis. Microsoft dapat menolak pengajuan. Jangan membagikan MSIX prapengajuan sebagai unduhan resmi.

Untuk menjalankan tanpa GitHub Actions, pasang Node.js 22+ dan Windows SDK 10/11. Sediakan variabel di atas di sesi terminal, lalu jalankan `npm ci --include=dev` dan `npm run windows:store` dari akar repositori. Perintah ini mengemas `release/ApexRush.exe` yang ada. Periksa bahwa EXE sesuai dengan versi di package.json. Di Linux dibutuhkan [makemsix](https://github.com/microsoft/msix-packaging) dengan fitur pack dan validasi skema. Paket tersimpan di direktori baru dalam `build/store/`. Naikkan versi di package.json untuk pembaruan Store berikutnya. Komponen versi keempat selalu 0 untuk Store.

## Code signing policy

Kode asli Apex Rush memakai [lisensi MIT](../LICENSE). EXE saat ini belum ditandatangani. [Draf pengajuan SignPath Foundation](SIGNPATH.md) tersedia untuk ditinjau pemilik. Persetujuan proyek dan reputasi SmartScreen belum terjamin.

Kredit yang direncanakan bila layanan disetujui — Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

- Author, reviewer dan approver untuk rilis resmi adalah pemilik repositori [elzevircode](https://github.com/elzevircode). Perubahan dari kontributor lain wajib ditinjau pemilik, termasuk perubahan workflow dan dependensi.
- Semua anggota yang terlibat wajib memakai MFA di GitHub dan SignPath sebelum penandatanganan. Setiap permintaan harus disetujui secara manual setelah sumber, hasil tes, asal artefak, nama produk dan versinya diperiksa. Alur resmi hanya menerima EXE yang dibuat dari kode sumber di main. Berkas unggahan bebas tidak memenuhi syarat.
- Baca [ketentuan Foundation](https://signpath.org/terms) dan [kebijakan privasi](#privasi-dan-penghapusan) sebelum [mengajukan proyek](https://signpath.org/apply).

Setelah mendapat persetujuan, hubungkan proyek menggunakan [integrasi GitHub SignPath](https://docs.signpath.io/trusted-build-systems/github). Atur konfigurasi artefak untuk ZIP berisi `ApexRush.exe` di akar. Izinkan alur pada cabang utama yang ditinjau. Gunakan token pengaju dengan izin terbatas. Persetujuan rilis tetap dilakukan di SignPath.

- Tambahkan `SIGNPATH_ORGANIZATION_ID`, `SIGNPATH_PROJECT_SLUG` dan `SIGNPATH_SIGNING_POLICY_SLUG` sebagai **Variables** di pengaturan GitHub Actions.
- Tambahkan `SIGNPATH_API_TOKEN` hanya sebagai **Secret** di GitHub Actions. Jangan menyimpannya di berkas sumber, log, atau percakapan.
- Jalankan **Windows release** di `main` dengan target `signpath`. Periksa dan setujui permintaan dari build yang benar di SignPath.
- Ambil hanya artefak `ApexRush-signed-x64`. Alur memeriksa validitas Authenticode, penerbit SignPath Foundation dan stempel waktu di Windows. Hasil menyertakan SHA-256 baru. Periksa EXE dan terbitkan sebagai versi baru beserta checksum. Proses ini tidak mengganti rilis lama.

[Opsi penandatanganan Windows](https://learn.microsoft.com/windows/apps/package-and-deploy/code-signing-options) · [Reputasi SmartScreen](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation)

## Privasi dan penghapusan

Peluncur Windows membuka aset lokal melalui 127.0.0.1. Profil, verifikator kata sandi dan setelan disimpan pada perangkat. Kata sandi tidak dikirim ke server. Solo lokal dapat dimainkan tanpa jaringan. Pemindaian QR diproses di perangkat. Game tidak menyimpan gambar kamera. Server akan menerima kode room saat pemain memilih Gabung.

Saat membuka versi web, penyedia hosting menerima permintaan aset beserta alamat IP. APK dapat meminta alamat server dari GitHub. Menu multiplayer memeriksa koneksi ke server yang dipilih. Lomba online mengirim nama, pilihan mobil, room dan kendali. Jika status online diaktifkan, server menerima kode pemain, nama dan daftar kode teman. Pemegang kode dapat melihat status dan nama saat fitur aktif. Nonaktifkan melalui Multiplayer → Teman. Data sesi server game disimpan di memori. Host dan perantara jaringan dapat mencatat permintaan menurut kebijakan mereka. Lihat kebijakan [GitHub](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement), [ngrok](https://ngrok.com/privacy), [Netlify](https://www.netlify.com/privacy/), atau pengelola server pilihan Anda.

Hapus EXE portabel atau copot aplikasi web lewat menu aplikasi browser, lalu bersihkan data situs pada profil browser jika ingin menghapus akun lokal. APK dapat dicopot melalui setelan Android. Penghapusan data lokal tidak bisa dibatalkan.
