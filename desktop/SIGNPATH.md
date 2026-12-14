# Apex Rush · SignPath Foundation

Draf pengajuan, belum dikirim. [Formulir resmi](https://signpath.org/apply) · [Ketentuan](https://signpath.org/terms) · [Code signing policy](WINDOWS.md#code-signing-policy)

## Application details

| Field | Value |
| --- | --- |
| Project name | Apex Rush |
| Project owner | https://github.com/elzevircode |
| Repository and project homepage | https://github.com/elzevircode/game-balap |
| Website | https://elzevircode.github.io/game-balap/ |
| License | MIT, https://github.com/elzevircode/game-balap/blob/main/LICENSE |
| Public releases | https://github.com/elzevircode/game-balap/releases |
| Signing and privacy policy | https://github.com/elzevircode/game-balap/blob/main/desktop/WINDOWS.md#code-signing-policy |
| Trusted build | GitHub Actions, https://github.com/elzevircode/game-balap/blob/main/.github/workflows/windows-release.yml |
| Artifact | ApexRush.exe, Windows x64 PE, Authenticode with timestamp |
| Product name | Apex Rush |
| Requested service | Free OSS signing through SignPath Foundation |

## Project description

Apex Rush is an open-source racing game with an Indonesian interface, solo races against AI, offline practice and private multiplayer rooms. The Windows x64 launcher is built from Go source. It serves the bundled web client on the loopback interface and opens the player's browser. The game uses Three.js and cannon-es. Players can optionally join a separately hosted multiplayer server. The repository includes build scripts, tests, asset credits and release checksums.

## Signing request

We would like to request review for free OSS code signing of the Apex Rush Windows launcher. We plan to submit only ApexRush.exe built from the public main branch on GitHub-hosted runners. The build runs tests and embeds versioned product metadata. Signing requires manual release approval and verification of the resulting Authenticode signature and timestamp. The optional Node.js multiplayer server, tunnel software, APK and portable web package are outside the signing request. Apex Rush is a new public project. Its releases and commit history are linked above for review.

## Langkah pemilik repositori

1. Tinjau hak distribusi semua komponen, persyaratan reputasi proyek dan kebijakan penandatanganan. Pastikan peran yang dicantumkan sudah benar. Aktifkan MFA untuk GitHub dan SignPath bagi setiap anggota tim. Jangan menyatakan sudah melakukan pemeriksaan yang masih tertunda.
2. Masukkan nama dan email pemilik atau pengelola resmi di formulir, salin rincian di atas, dan sertakan bukti penggunaan publik yang bisa diverifikasi jika diminta. Jangan mencantumkan token. Baca ketentuan dan kirim bila disetujui. Proyek baru dapat ditolak meski memiliki lisensi MIT.
3. Jika disetujui, kaitkan repositori, aktifkan validasi asal build serta pembatasan metadata untuk ApexRush.exe, nama produk Apex Rush dan versi yang sama dengan package.json ditambah komponen keempat 0. Wajibkan persetujuan manual. Ikuti [konfigurasi GitHub Actions](WINDOWS.md#code-signing-policy). Ganti keterangan rencana di kebijakan dengan kredit layanan aktif hanya setelah disetujui.
