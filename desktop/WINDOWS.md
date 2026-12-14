# Distribusi Windows

**Status versi 3.0** – `release/ApexRush.exe` di GitHub belum bertanda tangan Authenticode. Belum ada edisi Microsoft Store yang disahkan. Pemain dapat membuka [Apex Rush lewat Edge atau Chrome](https://elzevircode.github.io/game-balap/) lalu memilih **Pasang di laptop**. Biarkan SmartScreen aktif.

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

Penandatanganan SignPath belum aktif. Lisensi kode proyek belum ditetapkan. Repositori publik saja belum memenuhi syarat program gratis. Pemilik harus memilih lisensi yang disetujui OSI, memeriksa hak atas komponen dan aset, mengaktifkan MFA, serta mendokumentasikan pihak yang meninjau dan menyetujui rilis dan kebijakan privasi. SignPath juga meninjau reputasi proyek. Baca [ketentuan Foundation](https://signpath.org/terms) sebelum [mengajukan proyek](https://signpath.org/apply).

Setelah mendapat persetujuan, hubungkan proyek menggunakan [integrasi GitHub SignPath](https://docs.signpath.io/trusted-build-systems/github). Atur konfigurasi artefak untuk ZIP berisi `ApexRush.exe` di akar. Izinkan alur pada cabang utama yang ditinjau. Gunakan token pengaju dengan izin terbatas. Persetujuan rilis tetap dilakukan di SignPath.

- Tambahkan `SIGNPATH_ORGANIZATION_ID`, `SIGNPATH_PROJECT_SLUG` dan `SIGNPATH_SIGNING_POLICY_SLUG` sebagai **Variables** di pengaturan GitHub Actions.
- Tambahkan `SIGNPATH_API_TOKEN` hanya sebagai **Secret** di GitHub Actions. Jangan menyimpannya di berkas sumber, log, atau percakapan.
- Jalankan **Windows release** di `main` dengan target `signpath`. Periksa dan setujui permintaan dari build yang benar di SignPath.
- Ambil hanya artefak `ApexRush-signed-x64`. Alur memeriksa validitas Authenticode, penerbit SignPath Foundation dan stempel waktu di Windows. Hasil menyertakan SHA-256 baru. Periksa EXE dan terbitkan sebagai versi baru beserta checksum. Proses ini tidak mengganti rilis lama.

[Opsi penandatanganan Windows](https://learn.microsoft.com/windows/apps/package-and-deploy/code-signing-options) · [Reputasi SmartScreen](https://learn.microsoft.com/windows/apps/package-and-deploy/smartscreen-reputation)
