# Apex Rush

Game balap 3D bergaya arcade karya Peter untuk browser dan Android. Tampilan dan menu berbahasa Indonesia.

[Buka web saat host aktif](https://evasive-nuzzle-hunter.ngrok-free.dev) · [Unduh APK Android](https://github.com/elzevircode/game-balap/raw/refs/heads/main/release/ApexRush.apk) · [Paket server Pterodactyl](https://github.com/elzevircode/game-balap/raw/refs/heads/main/release/ApexRush-server.zip)

![Apex Rush](public/art/apex.webp)

## Main

1. Pasang APK di Android 8 atau lebih baru dengan Android System WebView terbaru dan dukungan WebGL 2, atau buka server lewat browser modern. Izinkan instalasi APK hanya dari sumber yang dipercaya. APK ini ditandatangani lokal untuk uji coba.
2. Pilih **Daftar**. Gunakan nama 3–16 huruf, angka atau garis bawah dan kata sandi unik minimal 6 karakter. Profil, verifikator PBKDF2, pilihan mobil dan setelan disimpan lokal per perangkat dan asal situs. Kata sandi tidak dikirim ke server. Menghapus data aplikasi atau situs akan menghapus profil. Nama tidak diamankan secara global, sehingga ini belum cocok untuk turnamen dengan hadiah.
3. Atur mobil di **Garasi**. Geser untuk memutar model. Pilih cat, pelek, kaca, aksen, lampu, sayap dan garis balap. Kedua panah di halaman depan hanya untuk melihat poster.
4. Pilih **Solo** untuk berlomba melawan tujuh AI dalam delapan tingkat kesulitan di 15 trek. APK menyertakan aset untuk bermain offline. Untuk web offline, buka dahulu dengan internet melalui HTTPS atau localhost hingga service worker menyelesaikan cache. Gunakan browser dan alamat yang sama.
5. Gunakan W / ↑ untuk gas, S / ↓ / spasi untuk rem, A dan D / ← → untuk belok, C untuk kamera, H untuk klakson, Esc untuk menu. Di HP, gunakan layar mendatar. Pilih setir analog, tombol, tukar sisi, jarak tepi, tinggi dan ukuran kontrol di **Pengaturan**. Balapan online terus berjalan saat menu dibuka.
6. Urutan finis ditentukan oleh waktu melintasi garis. Balapan berakhir ketika semua pemain finis, waktu host habis, atau 12 detik setelah pembalap pertama finis, mana yang lebih dulu. Jika pemain solo finis, hasil langsung ditampilkan. Pembalap yang belum finis diurutkan berdasarkan jarak. Pilih nama mobil di tabel untuk melihat modelnya.

## Online dan hotspot

- **Online** memerlukan satu server bersama. Web menggunakan server halaman yang sedang dibuka. APK 1.1 mengambil alamat HTTPS dari direktori resmi saat membuka **Multiplayer** atau mencari lawan. Jika belum ada alamat resmi, buka tautan web Render atau ngrok di HP, lalu ketuk **Buka di APK**. Periksa nama server sebelum bergabung. APK mengingat alamat online yang berhasil dipakai dan tidak menggantinya dengan alamat hotspot. Gunakan **Server lain atau LAN** hanya untuk mengganti tujuan secara manual. **Cari lawan acak** memasangkan dua pemain dari antrean di server yang sama.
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

Gunakan APK 1.1 atau web. Satu proses Node.js menjalankan game dan agen resmi ngrok. Host harus tetap menyala selama sesi. Tidak perlu membuat API key atau menjalankan perintah tunnel di terminal terpisah.

1. Masuk ke ngrok dan lihat [domain milik akun](https://dashboard.ngrok.com/domains). Gunakan domain pengembangan gratis yang diberikan ngrok. Jangan memilih domain acak.
2. Di mesin host, masukkan [authtoken ngrok](https://dashboard.ngrok.com/get-started/your-authtoken) sebagai variabel privat `NGROK_AUTHTOKEN`. Domain `evasive-nuzzle-hunter.ngrok-free.dev` sudah ditetapkan di online.json. Biarkan `NGROK_DOMAIN` kosong. Jika panel tidak menyediakan variabel privat, salin `.env.example` ke `.env` di samping server.js dan isi hanya NGROK_AUTHTOKEN di sana. Batasi akses file tersebut. Jangan pernah mengunggah `.env` atau token ke GitHub, APK, tangkapan layar atau chat.
3. Jalankan `node server.js` dari ZIP atau `npm run ngrok` dari repositori setelah `npm ci --include=dev`. Gunakan Node.js 22 atau 24. Jika memakai ZIP di Windows atau arsitektur lain selain Linux x64, jalankan `npm install --include=optional` di folder hasil ekstraksi agar paket ngrok sesuai OS. Pada Pterodactyl ikuti langkah di bawah.
4. Setelah konsol menampilkan **Apex Rush online**, bagikan URL HTTPS itu kepada pemain. Pada web, ngrok gratis bisa menampilkan halaman konfirmasi kunjungan. Pemain Android dapat membuka tautan di browser, memilih **Buka di APK** dan membuat atau bergabung ke room. APK menyimpan alamat online setelah koneksi berhasil.
5. APK 1.1 mendapatkan alamat dari online.json di GitHub saat pemain masuk ke Multiplayer. Tidak perlu memasukkan alamat server atau menginstal ulang. Pastikan file di ZIP dan di GitHub menunjuk domain yang sama.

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

## Aset dan batasan

- Model 3D dibuat secara prosedural dengan beberapa bentuk dasar bersama. Nama kendaraan hanya untuk referensi. Ini bukan simulasi resmi pabrikan. Poster, ikon, pembalap, pohon, panorama dan pratinjau dibuat dengan bantuan AI. Resolusi render maksimum setara 1920 × 1080 piksel dan dapat turun otomatis saat perangkat lambat.
- Audio mesin, benturan dan ban selip berasal dari [Kenney Starter Kit Racing](https://github.com/KenneyNL/Starter-Kit-Racing/tree/2f2e5f2646dda89cb21d4e8539bab60c6e955dc8/audio) dengan lisensi CC0. Nada lobi, klakson, hitungan dan kemenangan menggunakan Web Audio. Audio dimulai setelah interaksi pertama.
- Rincian lisensi komponen pihak ketiga ada di [credits.txt](public/credits.txt) dan berkas lisensi font di folder public.
