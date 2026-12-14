# Apex Rush

Game balap 3D karya Peter untuk browser, Windows x64 dan Android. Tampilan dan menu berbahasa Indonesia.

[Main di browser](https://elzevircode.github.io/game-balap/) · [Paket Netlify](https://github.com/elzevircode/game-balap/raw/refs/heads/main/release/ApexRush-Netlify.zip) · [Windows 64-bit](https://github.com/elzevircode/game-balap/raw/refs/heads/main/release/ApexRush.exe) · [HTML portabel](https://github.com/elzevircode/game-balap/raw/refs/heads/main/release/ApexRush-Web.html) · [Web server ngrok saat host aktif](https://evasive-nuzzle-hunter.ngrok-free.dev) · [Unduh APK Android](https://github.com/elzevircode/game-balap/raw/refs/heads/main/release/ApexRush.apk) · [Paket server Pterodactyl](https://github.com/elzevircode/game-balap/raw/refs/heads/main/release/ApexRush-server.zip)

![Balap di Bow Valley dalam mode Full HD](release/ApexRush-FullHD.jpg)

[Lihat kokpit 1920 × 1080](release/ApexRush-Cockpit.jpg) · [SHA-256 unduhan](release/SHA256SUMS)

## Apex Rush 3.1

[Lisensi MIT](LICENSE) untuk kode asli · [Code signing policy](desktop/WINDOWS.md#code-signing-policy) · [Privasi dan penghapusan](desktop/WINDOWS.md#privasi-dan-penghapusan)

Komponen pihak ketiga, musik, font dan model mempertahankan lisensi masing-masing. Lihat [kredit](public/credits.txt) dan [lisensi model](public/models/Car-LICENSE.md). Merek dan nama kendaraan milik pemegangnya masing-masing.

- Pilih **Latihan sendiri** untuk lintasan kosong, **Tanpa kontak** untuk mengejar AI tanpa tabrakan, atau **Balap AI** untuk balap biasa. Mobil lalu lintas hanya muncul jika diaktifkan. Host juga bisa meniadakan kontak antarpemain. Perbarui paket server dan klien ke 3.1 untuk aturan baru.
- Ketuk **Pindai QR** dan arahkan kamera ke seluruh kode di lobi. Di Android, izinkan kamera saat diminta. Pemindaian video pada web memerlukan HTTPS atau localhost. Alternatifnya pilih tangkapan layar QR dari galeri. Periksa server undangan sebelum mengetuk **Gabung**. Untuk hotspot HTTP, gunakan APK pada jaringan yang sama.
- Musik lobi dan podium memakai cuplikan *The Second Comeback* karya Juan Linietsky dari demo Godot. Volume dapat diubah di Pengaturan.

## Grafis dan suara

Di HP, **Adaptif** mulai dari Full HD dan menyesuaikan resolusi jika banyak frame terlambat. Di desktop, **Full HD** adalah setelan awal. Pada layar 16∶9, balapan dirender pada 1920 × 1080. Layar yang lebih lebar mempertahankan tinggi 1080. Ukuran maksimum tetap mengikuti kemampuan WebGL dan batas sisi 4096. Resolusi fisik layar serta FPS ditentukan perangkat. Pengguna lama bisa memilih **Pengaturan → Resolusi render → Full HD** lalu menyimpan. Gunakan Seimbang atau Hemat jika HP terlalu panas.

Buka **Garasi → Tes suara mesin** untuk membandingkan 32 mobil. Buka **Pengaturan → Audio** untuk mengatur volume mesin dan knalpot, efek dan lawan, serta musik lobi. Mulailah dengan volume perangkat rendah. Audio diaktifkan setelah sentuhan pertama.

[Cuplikan audio akselerasi](release/ApexRush-sound.mp3) diambil dari uji mesin suara di Chromium dengan masukan kecepatan yang disimulasikan. Cuplikan melewati enam gigi dengan suara mobil sekitar. Game memadukan rekaman simulator mesin terpisah untuk setiap 1.000 RPM, suara knalpot, turbo, perpindahan gigi, letupan deselerasi, angin dan kontak ban. Posisi lawan memengaruhi posisi stereo dan nada. Kamera kokpit meredam frekuensi tinggi.

## Pilih platform

- Web publik memakai ekspor statis Next.js di GitHub Pages. Solo bisa dimainkan tanpa server multiplayer. Saat pertama kali membuka, tunggu unduhan aset selesai sebelum memutus internet. Jika versi lama masih muncul, muat ulang setelah pembaruan cache.
- HTML portabel memuat aset di satu berkas. Simpan sebagai `ApexRush-Web.html`, lalu buka di Chrome atau Edge dengan WebGL 2 dan penyimpanan lokal aktif. Profil di alamat file bisa berubah bila file dipindah.
- Windows 10/11 x64 memerlukan Edge atau Chrome. Jalankan `ApexRush.exe`. Peluncur Go memuat game dari dalam EXE di 127.0.0.1 port 38541. Data browser disimpan di LocalAppData/ApexRush/Profile. Tutup jendela untuk selesai. EXE belum ditandatangani dengan sertifikat penerbit Windows.
- Android 8+ memakai APK lokal. Jika memasang pembaruan di atas versi 2.1, pertahankan data aplikasi.
- Untuk mabar, satu host harus menjalankan server. GitHub Pages hanya menyajikan tampilan dan game. EXE, HTML portabel dan Pages memiliki alamat bawaan dari online.json saat dibangun. APK dapat mengambil perubahan alamat dari GitHub.

## Memasang di laptop

Di Windows, buka [Apex Rush](https://elzevircode.github.io/game-balap/) lewat Edge atau Chrome dan pilih **Pasang di laptop**. Jika opsi instal belum terlihat, gunakan menu aplikasi di Edge atau ikon instal di bilah alamat Chrome. Tunggu aset selesai diunduh sebelum bermain offline. Aplikasi web bisa dibuka dari menu Start. Akun, teman dan preferensi tersimpan lokal per perangkat, profil browser, alamat situs, serta versi klien.

EXE belum memiliki sertifikat Authenticode penerbit. Jika SmartScreen menampilkan “Windows protected your PC”, gunakan aplikasi web tanpa menonaktifkan SmartScreen. Penerbit yang memiliki sertifikat Code Signing tepercaya di penyimpanan sertifikat pengguna Windows bisa menjalankan `./desktop/sign.ps1 -Thumbprint <thumbprint>` di PowerShell pada hasil build. Skrip memeriksa rantai sertifikat, tanda tangan dan stempel waktu. Tanda tangan tidak menjamin reputasi SmartScreen. Buat ulang checksum sesudah penandatanganan.

[Panduan penerbitan Microsoft Store dan Code signing policy](desktop/WINDOWS.md) menjelaskan pengemasan MSIX dan syarat penandatanganan EXE gratis melalui SignPath Foundation. Kedua jalur memerlukan persetujuan penerbit.

## Main

1. Pasang APK di Android 8 atau lebih baru dengan Android System WebView terbaru dan dukungan WebGL 2, atau buka server lewat browser modern. Izinkan instalasi APK hanya dari sumber yang dipercaya. APK ini ditandatangani lokal untuk uji coba.
2. Pilih **Daftar**. Gunakan nama 3–16 huruf, angka atau garis bawah dan kata sandi unik minimal 6 karakter. Profil, verifikator PBKDF2, pilihan mobil dan setelan disimpan lokal per perangkat dan asal situs. Kata sandi tidak dikirim ke server. Menghapus data aplikasi atau situs akan menghapus profil. Nama tidak diamankan secara global, sehingga ini belum cocok untuk turnamen dengan hadiah.
3. Atur mobil di **Garasi**. Geser untuk memutar model. Pilih cat, pelek, kaca, aksen, lampu, sayap dan garis balap. Kedua panah di halaman depan hanya untuk melihat poster.
4. Pilih **Solo** untuk berlomba melawan tujuh AI dalam delapan tingkat kesulitan di 36 trek. APK menyertakan aset untuk bermain offline. Untuk web offline, buka dahulu dengan internet melalui HTTPS atau localhost hingga service worker menyelesaikan cache. Gunakan browser dan alamat yang sama.
5. Gunakan W / ↑ untuk gas, S / ↓ untuk rem, tahan spasi atau Shift sambil berbelok di atas 40 km/j untuk drift, A dan D / ← → untuk belok, C untuk kamera, H untuk klakson, Esc untuk menu. Di HP, gunakan layar mendatar dan tombol DRIFT sambil mengarahkan setir. Lepas rem tangan lalu belok berlawanan untuk mengembalikan kendali. Pilih setir analog, tombol, tukar sisi, jarak tepi, tinggi dan ukuran kontrol di **Pengaturan**. Balapan online terus berjalan saat menu dibuka.
6. Urutan finis ditentukan oleh waktu melintasi garis. Balapan berakhir ketika semua pemain yang masih terhubung finis atau waktu host habis. Jika pemain solo finis, hasil langsung ditampilkan. Pembalap yang belum finis diurutkan berdasarkan jarak. Pilih nama mobil di tabel untuk melihat modelnya.

Geser horizontal dan tahan di area lintasan untuk melihat sisi dan belakang mobil. Lepaskan untuk kembali. Tahan **B** untuk menoleh ke belakang di laptop. Tahan gas, drift, dan setir penuh lebih dari 0,46 detik saat di atas 40 km/j untuk berputar 360° di tengah lintasan. Mobil kehilangan kecepatan saat melintang. Setiap AI memilih jalur menurut lalu lintas dan tikungan di depan. Level tinggi memakai mobil lebih cepat dan bereaksi lebih sering.

## Teman dan server

- Di **Multiplayer → Teman**, aktifkan **Tampilkan status online** di kedua perangkat. Tukar kode 12 karakter dan tambahkan kode lawan. Daftar bersifat satu arah, maksimal 30 per profil dan per server. Simpan kode hanya dengan orang tepercaya. Kode dipakai untuk melihat nama dan status, tanpa autentikasi identitas global. Ketika fitur dimatikan, pengguna lain melihat status offline. Saat server terputus, status tak tersedia.
- Alamat server otomatis disembunyikan dari tampilan. URL publik tetap diperlukan untuk koneksi, QR dan undangan. Gunakan **Tambah server sendiri atau LAN → Cek & gunakan** untuk memeriksa versi dan rute WebSocket. **Otomatis** memulihkan pengaturan bawaan. Gunakan server dan klien versi 3.1 bersama-sama.

## Netlify

Impor repositori ini di Netlify menggunakan cabang `main`. File `netlify.toml` memilih Node 22, perintah `npm run netlify` dan direktori publikasi `build/www`. Untuk unggah manual, ekstrak isi `release/ApexRush-Netlify.zip` lalu unggah folder yang memuat `index.html`. Web statis dan solo berjalan di Netlify. Untuk mabar dan status teman, jalankan paket server Node di Pterodactyl atau laptop dan aktifkan domain ngrok di bawah. Netlify menggunakan alamat HTTPS dari `online.json` saat build, termasuk di domain kustom. Perubahan alamat memerlukan deploy ulang. Jangan memasukkan authtoken ke aset web.

## Online dan hotspot

- **Online** memerlukan satu server bersama. Web yang disajikan server Node memakai alamat halaman itu. APK 3.1 mengambil alamat HTTPS dari direktori resmi saat membuka **Multiplayer** atau mencari lawan. Jika belum ada alamat resmi, buka tautan web Render atau ngrok di HP, lalu ketuk **Buka di APK**. Periksa nama server sebelum bergabung. APK mengingat alamat online yang berhasil dipakai dan tidak menggantinya dengan alamat hotspot. Gunakan **Server lain atau LAN** hanya untuk mengganti tujuan secara manual. **Cari lawan acak** memasangkan dua pemain dari antrean di server yang sama.
- **Room** berisi 2–10 pemain. Host menentukan waktu, lalu lintas, dan performa setara atau sesuai mobil. Bagikan kode, tautan atau QR. Jika dua cat bodi sama, server memilih warna lain untuk pendatang. Semua pemain termasuk host menekan **Siap**. Host menekan **Mulai** lalu memilih voting atau acak. Voting menunggu seluruh suara. Bila seri, server mengundi di antara pilihan teratas.
- **Hotspot Android** bisa dipakai tanpa VPS. Aktifkan hotspot secara manual, sambungkan HP lain, lalu pilih **Multiplayer → Host hotspot** di APK host. Teman memindai QR dari menu APK atau menempel tautan ke kolom kode, lalu menekan **Gabung**. Host Android hanya melayani WebSocket pada port 8787. Tautan ini dipakai di APK, tidak menyajikan situs web. Jika IP yang dipilih tidak tepat, isi alamat gateway hotspot dengan port 8787 dan gunakan kode. Pertahankan aplikasi host di layar. Jaringan yang mengisolasi klien atau melarang koneksi masuk dapat menghambat mode ini.
- **LAN laptop** bisa dipakai tanpa internet setelah instalasi. Jalankan server di laptop yang terhubung ke Wi-Fi atau hotspot yang sama. Gunakan alamat LAN yang dicetak server pada **semua perangkat**, termasuk browser host agar QR dapat dibuka teman. Izinkan TCP pada port tersebut di jaringan pribadi. Pada HTTP biasa, pilih gambar QR atau gunakan kode bila kamera browser tidak tersedia.
- Room dan antrean berada di memori satu proses. Saat server berhenti, semua room hilang. Belum ada penyambungan kembali di tengah lomba. Server menghitung simulasi 50 kali per detik. Klien menerima posisi 25 kali per detik, memprediksi gerakan lokal dan mengoreksi perbedaan. Ping, FPS dan stabilitas dipengaruhi perangkat, jarak pusat data dan kualitas jaringan.

## Server Node.js

Gunakan Node.js 22 atau 24 dan npm. Dari direktori sumber jalankan perintah berikut.

```sh
npm ci --include=dev
npm test
npm start
```

Buka http://localhost:3000/ di komputer yang menjalankan server. Port mengikuti SERVER_PORT, lalu PORT, lalu 3000. Untuk pengujian 10 klien lokal, jalankan `npm run test:net` di terminal kedua pada Node.js 22+ dan port 3000. Untuk build terpisah gunakan `npm run build`, kemudian `node server.js`.

### Ngrok otomatis dengan domain tetap

Gunakan APK 3.1 atau web. Satu proses Node.js menjalankan game dan agen resmi ngrok. Host harus tetap menyala selama sesi. Tidak perlu membuat API key atau menjalankan perintah tunnel di terminal terpisah.

1. Masuk ke ngrok dan lihat [domain milik akun](https://dashboard.ngrok.com/domains). Gunakan domain pengembangan gratis yang diberikan ngrok. Jangan memilih domain acak.
2. Di mesin host, masukkan [authtoken ngrok](https://dashboard.ngrok.com/get-started/your-authtoken) sebagai variabel privat `NGROK_AUTHTOKEN`. Domain `evasive-nuzzle-hunter.ngrok-free.dev` sudah ditetapkan di online.json. Biarkan `NGROK_DOMAIN` kosong. Jika panel tidak menyediakan variabel privat, salin `.env.example` ke `.env` di samping server.js dan isi hanya NGROK_AUTHTOKEN di sana. Batasi akses file tersebut. Jangan pernah mengunggah `.env` atau token ke GitHub, APK, tangkapan layar atau chat.
3. Jalankan `node server.js` dari ZIP atau `npm run ngrok` dari repositori setelah `npm ci --include=dev`. Gunakan Node.js 22 atau 24. Jika memakai ZIP di Windows atau arsitektur lain selain Linux x64, jalankan `npm install --include=optional` di folder hasil ekstraksi agar paket ngrok sesuai OS. Pada Pterodactyl ikuti langkah di bawah.
4. Setelah konsol menampilkan **Apex Rush online**, bagikan URL HTTPS itu kepada pemain. Pada web, ngrok gratis bisa menampilkan halaman konfirmasi kunjungan. Pemain Android dapat membuka tautan di browser, memilih **Buka di APK** dan membuat atau bergabung ke room. APK menyimpan alamat online setelah koneksi berhasil.
5. APK 3.1 mendapatkan alamat dari online.json di GitHub saat pemain masuk ke Multiplayer. Tidak perlu memasukkan alamat server atau menginstal ulang. Pastikan file di ZIP dan di GitHub menunjuk domain yang sama.

Domain harus tetap terdaftar pada akun. Hentikan agen lain yang sudah menggunakan domain tersebut. Pengelola server lain dapat mengatur NGROK_DOMAIN untuk mengesampingkan nilai lokal tanpa mengubah direktori resmi. Server tidak akan meminta domain acak apabila alamat ditolak.

Jika ngrok tidak tersedia, `node server.js` masih dapat dipakai untuk LAN. Mode `npm run ngrok` berhenti jika tunnel gagal dibuka. Periksa aturan jaringan penyedia hosting, dukungan koneksi keluar ke ngrok, kuota gratis dan kode kesalahan di konsol. Restart server mengakhiri room yang aktif.

### Pterodactyl

1. Siapkan satu server dengan egg Node.js 22 atau 24. Unduh ZIP server di atas, unggah ke Files dan ekstrak di direktori utama sehingga server.js sejajar dengan package.json. ZIP sudah memuat aset dan dependensi runtime. Jangan jalankan git pull otomatis di direktori ZIP.
2. Isi file utama dengan `server.js` atau startup command `node server.js`. Untuk panel yang menjalankan npm, gunakan `npm start` di direktori hasil ekstraksi. Jika node_modules dihapus panel, jalankan `npm install --omit=dev` di paket ZIP.
3. Pastikan SERVER_PORT sesuai alokasi TCP. Server mendengarkan di 0.0.0.0. Dengan ngrok aktif, gunakan URL HTTPS di konsol. Ngrok meneruskan HTTP dan WebSocket /race ke port game secara otomatis. Gunakan satu instance server.
4. Jika memakai repositori lengkap sebagai pengganti ZIP, gunakan `npm ci --include=dev && npm start`. Jalankan `npm run pack:server` dari sumber untuk membuat ulang ZIP.

### Opsi lain untuk hosting

[Deploy di Render](https://render.com/deploy?repo=https://github.com/elzevircode/game-balap) menggunakan render.yaml. Hubungkan repositori ke akun Render, pilih Blueprint, periksa paket gratis dan wilayah Singapura, lalu deploy satu web service. Jika paket atau wilayah tidak tersedia, periksa opsi dan harga sebelum lanjut. Buka URL HTTPS hasil deploy. Pastikan /healthz memberikan respons JSON dengan game apex-rush dan protocol 1. Setelah layanan tidur, APK mencoba membuka koneksi Render selama maksimal 90 detik. GitHub Pages saja tidak menjalankan server WebSocket.

### Alamat otomatis untuk semua pemain

Pemilik repositori dapat mengaktifkan alamat bawaan dengan mengisi properti `server` di [online.json](online.json) menggunakan origin HTTPS publik yang sudah diuji, tanpa path, port tambahan, token atau kata sandi. Nilai `null` berarti alamat global belum ditentukan. Aplikasi resmi mengambil konfigurasi dari cabang main milik elzevircode/game-balap melalui HTTPS. GitHub bisa menyimpan versi lama selama beberapa menit. Jika alamat berubah, perbarui file tersebut tanpa membangun ulang APK. Hanya domain layanan Render dan ngrok yang didukung untuk deteksi otomatis. Undangan dari web dapat dibuka lewat **Buka di APK** untuk langsung memilih server dan mengisi kode room.

## Build APK dari sumber

Linux x86_64 memerlukan Java 21, curl, unzip, zip, sha256sum, Node dan npm. Tinjau dan setujui lisensi Android SDK sebelum menggunakan alatnya. Setelah `npm ci --include=dev`, jalankan `npm run apk`. Skrip memeriksa SHA-256 alat, membangun WebView, menyertakan aset web, menandatangani dan memverifikasi release/ApexRush.apk. Tanpa setelan lain, kunci pengujian dibuat di build/local.jks, tidak masuk Git. Untuk distribusi terkelola gunakan APEX_KEYSTORE berisi path absolut ke keystore pribadi dengan satu kunci, dan APEX_PASS dari penyimpanan rahasia. Simpan kunci yang sama untuk pembaruan. APK dengan penanda tangan berbeda membutuhkan pencopotan versi lama yang menghapus profil.

## Build web dan Windows

Gunakan Node.js 22 atau 24, npm serta Go 1.23+ untuk EXE. Dari Linux, jalankan `npm ci --include=dev` lalu salah satu perintah berikut.

- `npm run build` membangun halaman Next.js, bundel permainan dan cache offline di build/www.
- `npm run web` menghasilkan release/ApexRush-Web.html.
- `npm run exe` mengompilasi peluncur Windows amd64 dan menyisipkan ikon. Atur variabel GO ke path compiler bila diperlukan.
- `npm run pack:server` membuat ZIP server Linux x64. Build diperiksa agar selalu di bawah 100 MB. Tautan APK di server membuka unduhan terpisah dari GitHub.
- `bash scripts/pages.sh` memublikasikan ekspor statis ke cabang gh-pages di origin. Pengaturan GitHub Pages memakai direktori akar cabang tersebut.

## Aset dan batasan

- Three.js menjalankan balapan di WebGL 2 dengan ACES Filmic, cat clearcoat, tekstur PBR aspal, lampu sorot, asap ban, perubahan FOV dan motion blur di tepi layar. Anti-aliasing bergantung pada GPU, hingga 4 sampel untuk efek blur. Profil Ultra mendukung hingga 3840 × 2160. Profil Adaptif menaikkan resolusi secara bertahap saat FPS kembali stabil. Profil Hemat dan Seimbang juga bisa menurunkan resolusi. Tekstur aspal 4096, varian hemat 2048, normal 2048 dan roughness 1024 dapat dibuat ulang dengan `node scripts/textures.mjs`. Di HP, motion blur dan bayangan dinamis dinonaktifkan sampai profil Ultra untuk menghemat GPU. Di desktop, keduanya aktif di Full HD atau Ultra sesuai setelan.
- Mobil pertama masih memakai adaptasi geometri Concept Car dari [Khronos](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept), hasil adaptasi model Unity Fan di Sketchfab. 31 mobil lainnya dibentuk dari penampang bodi, posisi pilar, tinggi atap, jarak sumbu roda, roda, dan lampu di src/shapes.js dan src/vehicles.js. Kokpit memakai kombinasi instrumen dan setir sesuai profil. Semua model adalah interpretasi visual, tanpa CAD resmi. Mobil lalu lintas menggunakan model sederhana. Nama mobil hanya untuk referensi. Fisika arcade memakai rigid body Cannon-es di bidang jalan dan respons tabrakan khusus. Poster, ikon, pembalap, vegetasi dan panorama dibuat dengan bantuan AI.
- Godot 4.7 digunakan dalam pengolahan aset. Untuk membuat ulang model simpan CarConcept.glb dari Khronos ke build/CarConcept.glb. Jalankan `godot --headless --path tools/godot --script export.gd -- "$PWD/build/CarConcept.glb" "$PWD/build/body.glb"`, kemudian `npx gltfpack -i build/body.glb -o public/models/velocity.glb -cc -kn -si 0.48`. Untuk model lawan gunakan nama velocity-low.glb dengan opsi `-si 0.105`. Tenda paddock memakai model Kenney beserta tekstur colormap yang ditanam dalam GLB.
- Aset FLAC berisi suara mesin dan knalpot karya [CryHam](https://github.com/stuntrally/stuntrally3/blob/b12b88724042e96af0f01d9af09f33dec1333df2/data/sounds/_sounds.txt) dengan lisensi CC BY 4.0 serta suara turbo CC0. Sumber asli mono 44,1 kHz telah difilter, diratakan levelnya, di-loop dan dikonversi ke 48 kHz. Efek stereo tambahan disintesis pada 48 kHz. Untuk membuat ulang aset dan indeks sampel diperlukan Python 3, NumPy, SciPy, FFmpeg dan akses ke raw.githubusercontent.com. Jalankan `python3 scripts/master.py` lalu `python3 scripts/extra-audio.py` dari root. Dua puluh profil mesin tambahan menggunakan sintesis pulsa silinder dan resonansi yang dilapis dengan simulasi tadi. APK memakai FLAC, versi web dan desktop memakai Ogg untuk profil tambahan. Semua aset akhir sudah tersedia di repositori.
- Audio mesin cadangan, benturan dan ban selip berasal dari [Kenney Starter Kit Racing](https://github.com/KenneyNL/Starter-Kit-Racing/tree/2f2e5f2646dda89cb21d4e8539bab60c6e955dc8/audio) dengan lisensi CC0. Nada lobi, klakson, hitungan dan kemenangan menggunakan Web Audio. Audio dimulai setelah interaksi pertama.
- Rincian lisensi komponen pihak ketiga ada di [credits.txt](public/credits.txt) dan berkas lisensi font di folder public.
