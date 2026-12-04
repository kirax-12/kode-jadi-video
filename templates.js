/* Template bawaan Remike CodeVideo Studio.
   Semua komposisi ditulis dari nol untuk proyek ini.
   Format: badan fungsi dengan variabel ctx, t, W, H, D, P, hash.
   Blok opsional: /* props [...] *\/ dan /* config {...} *\/ di awal kode. */

window.CODEVIDEO_TEMPLATES = [
  {
    id: "bola-memantul",
    nama: "Bola Memantul",
    deskripsi: "Bola jatuh, memantul, dan menggelinding dengan bayangan yang ikut membesar-mengecil. Cocok buat ngetes fisika sederhana.",
    durasi: 6,
    kode:
`/* props [
  {"key":"warna","label":"Warna bola","type":"color","value":"#FFD23F"},
  {"key":"cepat","label":"Kecepatan","type":"range","min":0.5,"max":3,"step":0.1,"value":1},
  {"key":"jejak","label":"Tampilkan jejak","type":"checkbox","value":true}
] */
/* config {"durasi":6,"rasio":"16:9","resolusi":720,"fps":30} */

// Bola memantul — posisi dihitung penuh dari t
ctx.save();
ctx.fillStyle = "#FFF8EC";
ctx.fillRect(0, 0, W, H);

// garis lantai
ctx.fillStyle = "#111111";
ctx.fillRect(0, H * 0.82, W, 4);

var g = 2600 * P.cepat * P.cepat;   // gravitasi (px/dtk^2)
var lantai = H * 0.82;
var r = Math.min(W, H) * 0.09;
var periode = 1.1 / P.cepat;
var tt = t % periode;
var y = lantai - r - (g * tt * (periode - tt)) / 2;
if (y > lantai - r) y = lantai - r;
var x = W * 0.12 + (W * 0.76) * (t / D);

// jejak
if (P.jejak) {
  for (var i = 1; i <= 8; i++) {
    var tj = t - i * 0.03;
    if (tj < 0) break;
    var ttj = tj % periode;
    var yj = lantai - r - (g * ttj * (periode - ttj)) / 2;
    if (yj > lantai - r) yj = lantai - r;
    var xj = W * 0.12 + (W * 0.76) * (tj / D);
    ctx.globalAlpha = 0.28 * (1 - i / 8);
    ctx.fillStyle = P.warna;
    ctx.beginPath(); ctx.arc(xj, yj, r * (1 - i * 0.06), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// bayangan di lantai
var tinggi = (lantai - r - y) / (H * 0.5);
ctx.fillStyle = "rgba(17,17,17,0.25)";
ctx.beginPath();
ctx.ellipse(x, lantai + 14, r * (1.2 - tinggi * 0.45), r * 0.22, 0, 0, Math.PI * 2);
ctx.fill();

// bola (sedikit gepeng saat menyentuh lantai)
var gepeng = Math.max(0, 1 - (lantai - r - y) / 26);
ctx.fillStyle = P.warna;
ctx.strokeStyle = "#111111";
ctx.lineWidth = 4;
ctx.beginPath();
ctx.ellipse(x, y, r * (1 + gepeng * 0.25), r * (1 - gepeng * 0.25), 0, 0, Math.PI * 2);
ctx.fill(); ctx.stroke();

// mata bola
ctx.fillStyle = "#111111";
ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.25, r * 0.12, 0, Math.PI * 2); ctx.fill();
ctx.beginPath(); ctx.arc(x + r * 0.35, y - r * 0.25, r * 0.12, 0, Math.PI * 2); ctx.fill();

ctx.restore();`
  },
  {
    id: "teks-kinetik",
    nama: "Teks Kinetik",
    deskripsi: "Kata demi kata muncul membesar dengan pantulan halus, lalu kalimat penutup menyapu masuk dari bawah.",
    durasi: 8,
    kode:
`/* props [
  {"key":"teks","label":"Teks utama","type":"text","value":"KODE JADI VIDEO"},
  {"key":"sub","label":"Teks penutup","type":"text","value":"tulis sekali, tonton berkali-kali"},
  {"key":"warnaBg","label":"Warna latar","type":"color","value":"#111111"},
  {"key":"warnaTeks","label":"Warna teks","type":"color","value":"#FFD23F"}
] */
/* config {"durasi":8,"rasio":"16:9","resolusi":720,"fps":30} */

// Teks kinetik — tiap kata muncul berurutan dengan efek pop
ctx.save();
ctx.fillStyle = P.warnaBg;
ctx.fillRect(0, 0, W, H);

var kata = P.teks.split(" ");
var ukuran = Math.min(W / (P.teks.length * 0.62), H * 0.22);
ctx.textAlign = "center";
ctx.textBaseline = "middle";
ctx.font = "700 " + ukuran + "px 'Space Grotesk', sans-serif";

// ukur lebar total supaya kata-kata terpusat
var lebar = kata.map(function (k) { return ctx.measureText(k + " ").width; });
var total = lebar.reduce(function (a, b) { return a + b; }, 0);
var x0 = W / 2 - total / 2;

kata.forEach(function (k, i) {
  var mulai = 0.4 + i * 0.45;
  var p = Math.max(0, Math.min(1, (t - mulai) / 0.35));
  // ease-out-back: membesar lalu settle
  var e = 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
  var skala = p === 0 ? 0.001 : Math.max(0.001, e);
  var alpha = Math.min(1, p * 2);
  var cx = x0 + lebar.slice(0, i).reduce(function (a, b) { return a + b; }, 0) + lebar[i] / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, H * 0.42);
  ctx.scale(skala, skala);
  ctx.fillStyle = i % 2 === 0 ? P.warnaTeks : "#FF90E8";
  ctx.fillText(k, 0, 0);
  ctx.restore();
});

// garis bawah muncul setelah semua kata
var pg = Math.max(0, Math.min(1, (t - 0.4 - kata.length * 0.45) / 0.4));
ctx.fillStyle = P.warnaTeks;
ctx.fillRect(W / 2 - (W * 0.3 * pg) / 2, H * 0.58, W * 0.3 * pg, 6);

// teks penutup menyapu dari bawah
var ps = Math.max(0, Math.min(1, (t - 1.2 - kata.length * 0.45) / 0.6));
var es = 1 - Math.pow(1 - ps, 3);
ctx.globalAlpha = ps;
ctx.font = "500 " + Math.round(H * 0.055) + "px 'Space Grotesk', sans-serif";
ctx.fillStyle = "#FFF8EC";
ctx.fillText(P.sub, W / 2, H * 0.68 + (1 - es) * 40);
ctx.restore();`
  },
  {
    id: "gelombang",
    nama: "Gelombang Sinus",
    deskripsi: "Tiga lapis gelombang sinus mengalir dengan warna berbeda dan titik-titik yang menari di atasnya.",
    durasi: 10,
    kode:
`/* props [
  {"key":"lapis","label":"Jumlah lapis gelombang","type":"range","min":1,"max":5,"step":1,"value":3},
  {"key":"tinggi","label":"Amplitudo","type":"range","min":10,"max":120,"step":5,"value":55},
  {"key":"cepat","label":"Kecepatan alir","type":"range","min":0.3,"max":3,"step":0.1,"value":1}
] */
/* config {"durasi":10,"rasio":"16:9","resolusi":720,"fps":30} */

// Gelombang sinus berlapis
ctx.save();
ctx.fillStyle = "#FFF8EC";
ctx.fillRect(0, 0, W, H);

var warna = ["#FF90E8", "#7AB8FF", "#4ADE80", "#FFD23F", "#FF7A45"];
var n = Math.round(P.lapis);

for (var L = 0; L < n; L++) {
  var dasar = H * (0.32 + L * 0.13);
  var amp = P.tinggi * (1 - L * 0.12);
  var frek = 2 + L * 0.6;
  var fase = t * 1.6 * P.cepat + L * 1.3;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (var x = 0; x <= W; x += 6) {
    var y = dasar + Math.sin((x / W) * Math.PI * frek + fase) * amp
                  + Math.sin((x / W) * Math.PI * frek * 2.7 - fase * 0.7) * amp * 0.25;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = warna[L % warna.length];
  ctx.fill();
  ctx.globalAlpha = 1;
  // titik penari di puncak gelombang
  ctx.fillStyle = "#111111";
  for (var d = 0; d < 7; d++) {
    var px = ((d / 6) * W + t * 60 * P.cepat) % W;
    var py = dasar + Math.sin((px / W) * Math.PI * frek + fase) * amp
                   + Math.sin((px / W) * Math.PI * frek * 2.7 - fase * 0.7) * amp * 0.25;
    ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
  }
}

// judul kecil di tengah
ctx.globalAlpha = Math.min(1, t * 2);
ctx.fillStyle = "#111111";
ctx.font = "700 " + Math.round(H * 0.075) + "px 'Space Grotesk', sans-serif";
ctx.textAlign = "center";
ctx.fillText("GELOMBANG", W / 2, H * 0.14);
ctx.restore();`
  },
  {
    id: "orbit",
    nama: "Orbit Planet",
    deskripsi: "Matahari di tengah, planet-planet mengorbit dengan kecepatan dan jarak masing-masing, lengkap dengan jejak orbit.",
    durasi: 12,
    kode:
`/* props [
  {"key":"planet","label":"Jumlah planet","type":"range","min":1,"max":6,"step":1,"value":4},
  {"key":"cepat","label":"Kecepatan orbit","type":"range","min":0.3,"max":3,"step":0.1,"value":1}
] */
/* config {"durasi":12,"rasio":"16:9","resolusi":720,"fps":30} */

// Tata surya mini — semua posisi dari t
ctx.save();
ctx.fillStyle = "#111111";
ctx.fillRect(0, 0, W, H);

// bintang latar (deterministik lewat hash)
for (var s = 0; s < 90; s++) {
  var sx = hash(s * 3 + 1) * W;
  var sy = hash(s * 3 + 2) * H;
  var sr = 0.8 + hash(s * 3 + 3) * 1.8;
  var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.5 + s));
  ctx.globalAlpha = tw;
  ctx.fillStyle = "#FFF8EC";
  ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
}
ctx.globalAlpha = 1;

var cx = W / 2, cy = H / 2;
var warnaPlanet = ["#FFD23F", "#FF90E8", "#7AB8FF", "#4ADE80", "#FF7A45", "#E8E8E8"];
var n = Math.round(P.planet);

// matahari
var pulsa = 1 + 0.06 * Math.sin(t * 2);
var rMatahari = Math.min(W, H) * 0.09 * pulsa;
var grad = ctx.createRadialGradient(cx, cy, rMatahari * 0.2, cx, cy, rMatahari * 1.9);
grad.addColorStop(0, "#FFE98A");
grad.addColorStop(0.45, "#FFD23F");
grad.addColorStop(1, "rgba(255,210,63,0)");
ctx.fillStyle = grad;
ctx.beginPath(); ctx.arc(cx, cy, rMatahari * 1.9, 0, Math.PI * 2); ctx.fill();
ctx.fillStyle = "#FFD23F";
ctx.beginPath(); ctx.arc(cx, cy, rMatahari, 0, Math.PI * 2); ctx.fill();

for (var i = 0; i < n; i++) {
  var orbit = Math.min(W, H) * (0.17 + i * 0.075);
  var sudut = t * (0.9 - i * 0.11) * P.cepat + i * 1.7;
  var px = cx + Math.cos(sudut) * orbit;
  var py = cy + Math.sin(sudut) * orbit * 0.62;
  // garis orbit
  ctx.strokeStyle = "rgba(255,248,236,0.28)";
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(cx, cy, orbit, orbit * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
  // planet
  var rp = Math.min(W, H) * (0.028 - i * 0.002);
  ctx.fillStyle = warnaPlanet[i % warnaPlanet.length];
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, Math.max(6, rp), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

ctx.restore();`
  },
  {
    id: "hitung-mundur",
    nama: "Hitung Mundur",
    deskripsi: "Angka besar berhitung mundur dengan cincin progress yang menipis — siap pakai buat intro atau penutup video.",
    durasi: 10,
    kode:
`/* props [
  {"key":"dari","label":"Mulai dari angka","type":"number","value":10},
  {"key":"warna","label":"Warna cincin","type":"color","value":"#4ADE80"}
] */
/* config {"durasi":10,"rasio":"1:1","resolusi":720,"fps":30} */

// Hitung mundur dengan cincin progress
ctx.save();
ctx.fillStyle = "#FFF8EC";
ctx.fillRect(0, 0, W, H);

var cx = W / 2, cy = H / 2;
var rCincin = Math.min(W, H) * 0.3;
var mulai = Math.max(1, Math.round(P.dari));
var sisa = mulai - Math.floor(t);
if (sisa < 0) sisa = 0;
var pecahan = t - Math.floor(t);

// cincin latar
ctx.strokeStyle = "rgba(17,17,17,0.15)";
ctx.lineWidth = Math.min(W, H) * 0.045;
ctx.beginPath(); ctx.arc(cx, cy, rCincin, 0, Math.PI * 2); ctx.stroke();

// cincin progress (menipis seiring waktu)
var progres = 1 - t / D;
ctx.strokeStyle = P.warna;
ctx.lineCap = "round";
ctx.beginPath();
ctx.arc(cx, cy, rCincin, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progres);
ctx.stroke();

// angka — membesar tiap pergantian detik
var skala = 1 + (1 - pecahan) * 0.12;
ctx.fillStyle = "#111111";
ctx.textAlign = "center";
ctx.textBaseline = "middle";
ctx.font = "700 " + Math.round(rCincin * 1.1 * skala) + "px 'Space Grotesk', sans-serif";
ctx.globalAlpha = 0.35 + 0.65 * (1 - pecahan);
ctx.fillText(String(sisa), cx, cy + 4);
ctx.globalAlpha = 1;

// label bawah
ctx.font = "500 " + Math.round(H * 0.05) + "px 'Space Grotesk', sans-serif";
ctx.fillStyle = "#55534E";
ctx.fillText(sisa === 0 ? "MULAI!" : "detik lagi", cx, cy + rCincin + H * 0.09);

ctx.restore();`
  }
];
