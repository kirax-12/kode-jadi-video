# Kode Jadi Video — Remike CodeVideo Studio

Tulis kode canvas JavaScript, lihat preview-nya langsung, rekam jadi video WebM.
**100% statis di browser — tanpa server, tanpa build, tanpa instalasi.**

> Terinspirasi konsep [Frhanz79/code-video](https://github.com/Frhanz79/code-video).
> Kode di proyek ini ditulis ulang dari nol untuk browser statis: tidak ada satu baris
> pun yang disalin dari repositori tersebut, dan tidak ada server FFmpeg.

## Demo

Buka `index.html` di browser, atau kunjungi halaman live:

**https://kirax-12.github.io/kode-jadi-video/**

## Fitur

- **Editor komposisi canvas** — tulis fungsi animasi JavaScript dengan variabel
  `ctx`, `t` (detik), `W`, `H`, `D` (durasi total), `P` (properti), dan `hash(n)`
  (angka acak deterministik 0–1).
- **Preview live** — animasi berjalan langsung di canvas, bisa di-jeda dan di-scrub
  lewat slider waktu.
- **5 template bawaan** — Bola Memantul, Teks Kinetik, Gelombang Sinus, Orbit Planet,
  Hitung Mundur. Klik satu, kodenya masuk editor dan siap diutak-atik.
- **Panel properti otomatis** — blok `/* props [...] */` di kode membangun kontrol
  warna, teks, range, angka, dan checkbox sendiri.
- **Config dari kode** — blok `/* config {...} */` mengatur durasi, rasio, resolusi,
  dan FPS langsung dari komposisi.
- **Rekam jadi video** — `canvas.captureStream` + `MediaRecorder` menghasilkan file
  **WebM** yang bisa langsung diunduh. Tidak ada yang diunggah ke mana pun.
- **Pengaturan rekaman** — durasi 1–120 detik, FPS 24/30/60, resolusi 720p/1080p,
  rasio 16:9, 9:16, atau 1:1.
- **Draft tersimpan lokal** — kode terakhir tersimpan otomatis di `localStorage`
  dan pulih saat halaman dibuka lagi.

## Cara pakai

1. Pilih template atau tulis komposisi sendiri di editor.
2. Tekan **Terapkan & Preview**. Atur properti di panel Properti dan pengaturan
   rekaman (durasi, FPS, resolusi, rasio).
3. Tekan **Rekam Video**, tunggu sampai 100%, lalu unduh file WebM-nya.

## Format komposisi

```js
/* props [
  {"key":"warna","label":"Warna bola","type":"color","value":"#FFD23F"},
  {"key":"cepat","label":"Kecepatan","type":"range","min":0.5,"max":3,"step":0.1,"value":1}
] */
/* config {"durasi":6,"rasio":"16:9","resolusi":720,"fps":30} */

// ctx = context canvas 2D, t = waktu (detik), W/H = ukuran frame,
// D = durasi total, P = nilai properti, hash(n) = acak deterministik
ctx.save();
ctx.fillStyle = "#FFF8EC";
ctx.fillRect(0, 0, W, H);
ctx.fillStyle = P.warna;
ctx.beginPath();
ctx.arc(W / 2, H / 2 + Math.sin(t * 2 * P.cepat) * 80, 60, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
```

Aturan main supaya rekaman konsisten:

- Animasi **harus dihitung dari `t` saja**. Jangan pakai `Date.now()`,
  `performance.now()`, atau `Math.random()` — pakai `hash(n)` bila butuh acak.
- Gambar ulang seluruh frame setiap kali dipanggil, diawali isi latar.
- Bungkus dengan `ctx.save()` / `ctx.restore()`.
- Jangan pakai `import`, `fetch`, akses DOM, atau gambar/fon eksternal.

## Keterbatasan (jujur)

- Hasil rekaman adalah **WebM** (format video bawaan browser), **bukan MP4** —
  karena tidak ada server FFmpeg di baliknya. WebM bisa diputar di browser dan
  kebanyakan editor video, dan bisa dikonversi ke MP4 dengan FFmpeg lokal bila perlu.
- **Tidak ada audio.** Komposisi hanya menggambar canvas; suara ditambahkan
  belakangan di editor video.
- Rekaman berjalan **real-time** (video 10 detik butuh 10 detik merekam) dan
  berhenti bila tab ditutup, tab pindah ke latar, atau layar mati.
- Resolusi 1080p di perangkat lemah bisa tersendat — turunkan ke 720p bila perlu.

## Struktur proyek

```
kode-jadi-video/
├── index.html      Struktur halaman (Bahasa Indonesia)
├── style.css       Design system remike_web_style (cream neo-brutalist)
├── app.js          Editor, preview, panel properti, perekaman WebM
├── templates.js    5 template komposisi bawaan
├── README.md       Dokumen ini
└── LICENSE         MIT
```

## Kredit

- Konsep dan inspirasi: [Frhanz79/code-video](https://github.com/Frhanz79/code-video)
  (MIT) — ide editor komposisi canvas + preview + rekam video.
- Implementasi di sini ditulis ulang dari nol oleh
  [Wiranata Sutoyo (Remike Dev)](https://github.com/kirax-12) untuk portofolio
  statis — arsitektur 100% browser, tanpa Node.js dan tanpa FFmpeg server-side.

## Lisensi

MIT — lihat `LICENSE`.
