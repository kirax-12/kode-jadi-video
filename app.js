/* Remike CodeVideo Studio — logika aplikasi.
   100% klien: editor komposisi canvas, preview live, rekam via
   canvas.captureStream + MediaRecorder menjadi WebM. Tanpa server. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  var editor = $("editor"), canvas = $("stage"), ctx = canvas.getContext("2d");
  var btnTerapkan = $("btn-terapkan"), btnReset = $("btn-reset"), btnPlay = $("btn-play");
  var scrub = $("scrub"), timeLabel = $("time-label"), errorBox = $("error");
  var cfgDariKode = $("cfg-dari-kode"), propsBox = $("props-box"), propsForm = $("props-form");
  var setDurasi = $("set-durasi"), setFps = $("set-fps"), setResolusi = $("set-resolusi"), setRasio = $("set-rasio");
  var resLabel = $("res-label");
  var btnRekam = $("btn-rekam"), btnBatal = $("btn-batal");
  var progress = $("progress"), progressBar = $("progress-bar"), progressLabel = $("progress-label");
  var statusEl = $("status"), resultBox = $("result"), resultVideo = $("result-video");
  var btnUnduh = $("btn-unduh"), resultSize = $("result-size"), btnBuang = $("btn-buang");

  var DRAFT_KEY = "codevideo-draft-v1";
  var TEMPLATE_KEY = "codevideo-template-v1";

  var state = {
    fn: null,            // fungsi komposisi terkompilasi
    propsDef: [],        // definisi props dari blok /* props */
    props: {},           // nilai props saat ini
    templateId: null,
    duration: 10,
    fps: 30,
    playing: true,
    t: 0,
    lastTick: 0,
    recording: false,
    recTimer: null,
    recorder: null,
    chunks: [],
    cancelRec: false,
    resultUrl: null
  };

  /* ---------- util ---------- */

  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function genap(n) { return Math.max(2, Math.round(n / 2) * 2); }

  function ukuranRender() {
    var sisi = parseInt(setResolusi.value, 10) || 720;
    var rasio = setRasio.value;
    var w, h;
    if (rasio === "16:9") { w = sisi; h = genap(sisi * 9 / 16); }
    else if (rasio === "9:16") { w = genap(sisi * 9 / 16); h = sisi; }
    else { w = sisi; h = sisi; }
    return { w: genap(w), h: genap(h) };
  }

  function formatWaktu(detik) {
    return detik.toFixed(2).replace(".", ",") + " dtk";
  }

  function formatUkuran(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function tampilError(pesan) {
    errorBox.textContent = pesan;
    errorBox.hidden = false;
  }

  function sembunyiError() { errorBox.hidden = true; errorBox.textContent = ""; }

  /* ---------- parsing blok props / config ---------- */

  function parseBlok(kode, nama) {
    var re = new RegExp("/\\*\\s*" + nama + "\\s+([\\s\\S]*?)\\*/");
    var m = kode.match(re);
    if (!m) return null;
    try { return JSON.parse(m[1]); }
    catch (e) { throw new Error("Blok /* " + nama + " */ bukan JSON yang valid: " + e.message); }
  }

  function bangunFormProps() {
    propsForm.innerHTML = "";
    if (!state.propsDef.length) { propsBox.hidden = true; return; }
    propsBox.hidden = false;
    state.propsDef.forEach(function (def) {
      var label = document.createElement("label");
      var judul = document.createElement("span");
      judul.textContent = def.label || def.key;
      label.appendChild(judul);
      var input;
      var val = state.props[def.key];
      if (def.type === "color") {
        input = document.createElement("input");
        input.type = "color"; input.value = val;
      } else if (def.type === "range") {
        input = document.createElement("input");
        input.type = "range";
        input.min = def.min != null ? def.min : 0;
        input.max = def.max != null ? def.max : 1;
        input.step = def.step || 0.1;
        input.value = val;
        var angka = document.createElement("span");
        angka.className = "prop-val";
        angka.textContent = val;
        label.appendChild(angka);
        input.addEventListener("input", function () { angka.textContent = input.value; });
      } else if (def.type === "number") {
        input = document.createElement("input");
        input.type = "number"; input.value = val;
        if (def.min != null) input.min = def.min;
        if (def.max != null) input.max = def.max;
        if (def.step) input.step = def.step;
      } else if (def.type === "checkbox") {
        input = document.createElement("input");
        input.type = "checkbox"; input.checked = !!val;
      } else {
        input = document.createElement("input");
        input.type = "text"; input.value = val == null ? "" : val;
      }
      input.addEventListener("input", function () { ubahProp(def, input); });
      input.addEventListener("change", function () { ubahProp(def, input); });
      label.appendChild(input);
      propsForm.appendChild(label);
    });
  }

  function ubahProp(def, input) {
    var v;
    if (def.type === "range" || def.type === "number") v = parseFloat(input.value);
    else if (def.type === "checkbox") v = input.checked;
    else v = input.value;
    state.props[def.key] = v;
    gambarFrame(state.t);
  }

  /* ---------- kompilasi & render ---------- */

  function terapkanConfigDariKode(cfg) {
    if (!cfg || !cfgDariKode.checked) return;
    if (cfg.durasi && cfg.durasi > 0) {
      setDurasi.value = Math.min(120, Math.round(cfg.durasi));
      state.duration = parseFloat(setDurasi.value);
    }
    if (cfg.rasio && ["16:9", "9:16", "1:1"].indexOf(cfg.rasio) !== -1) setRasio.value = cfg.rasio;
    if (cfg.resolusi && [720, 1080].indexOf(parseInt(cfg.resolusi, 10)) !== -1) setResolusi.value = String(cfg.resolusi);
    if (cfg.fps && [24, 30, 60].indexOf(parseInt(cfg.fps, 10)) !== -1) setFps.value = String(cfg.fps);
    state.fps = parseInt(setFps.value, 10);
  }

  function kompilasi() {
    var kode = editor.value;
    sembunyiError();
    try {
      var defs = parseBlok(kode, "props");
      var cfg = parseBlok(kode, "config");
      terapkanConfigDariKode(cfg);
      state.propsDef = Array.isArray(defs) ? defs : [];
      state.props = {};
      state.propsDef.forEach(function (d) { state.props[d.key] = d.value; });
      // Komposisi dikompilasi sebagai fungsi; blok komentar /* props|config */
      // tetap jadi komentar JS biasa dan tidak dieksekusi.
      state.fn = new Function("ctx", "t", "W", "H", "D", "P", "hash", kode);
      bangunFormProps();
      terapkanUkuran();
      if (state.t > state.duration) state.t = 0;
      gambarFrame(state.t);
      perbaruiTransport();
      try { localStorage.setItem(DRAFT_KEY, kode); } catch (e) { /* abaikan */ }
      try { localStorage.setItem(TEMPLATE_KEY, state.templateId || ""); } catch (e) { /* abaikan */ }
      return true;
    } catch (e) {
      tampilError("Gagal mengompilasi kode: " + e.message);
      state.fn = null;
      return false;
    }
  }

  function terapkanUkuran() {
    var u = ukuranRender();
    if (canvas.width !== u.w || canvas.height !== u.h) {
      canvas.width = u.w;
      canvas.height = u.h;
    }
    resLabel.textContent = u.w + " × " + u.h + " · " + state.fps + " fps";
    scrub.max = state.duration;
  }

  function gambarFrame(t) {
    if (!state.fn) return;
    try {
      ctx.save();
      state.fn(ctx, t, canvas.width, canvas.height, state.duration, state.props, hash);
      ctx.restore();
    } catch (e) {
      tampilError("Error saat menggambar frame (t=" + t.toFixed(2) + "): " + e.message);
      state.playing = false;
      perbaruiTombolPlay();
    }
  }

  function perbaruiTransport() {
    scrub.max = state.duration;
    scrub.value = state.t;
    timeLabel.textContent = formatWaktu(state.t) + " / " + formatWaktu(state.duration);
  }

  function perbaruiTombolPlay() {
    btnPlay.textContent = state.playing ? "⏸ Jeda" : "▶ Putar";
  }

  /* ---------- loop preview ---------- */

  function loop(ts) {
    requestAnimationFrame(loop);
    if (state.recording || !state.playing || !state.fn) { state.lastTick = ts; return; }
    var dt = (ts - state.lastTick) / 1000;
    state.lastTick = ts;
    if (dt > 0.25) dt = 0.25; // tab sempat tidur — jangan loncat jauh
    state.t += dt;
    if (state.t >= state.duration) state.t = state.t % state.duration;
    gambarFrame(state.t);
    perbaruiTransport();
  }

  /* ---------- template ---------- */

  function renderTemplateGrid() {
    var grid = $("template-grid");
    grid.innerHTML = "";
    window.CODEVIDEO_TEMPLATES.forEach(function (tpl) {
      var kartu = document.createElement("button");
      kartu.type = "button";
      kartu.className = "tpl-card";
      kartu.innerHTML = "<h3></h3><p></p><span class='mono'></span>";
      kartu.querySelector("h3").textContent = tpl.nama;
      kartu.querySelector("p").textContent = tpl.deskripsi;
      kartu.querySelector(".mono").textContent = "⏱ " + tpl.durasi + " detik · klik untuk memakai";
      kartu.addEventListener("click", function () { muatTemplate(tpl.id, true); });
      grid.appendChild(kartu);
    });
  }

  function muatTemplate(id, gulir) {
    var tpl = null;
    window.CODEVIDEO_TEMPLATES.forEach(function (t) { if (t.id === id) tpl = t; });
    if (!tpl) return;
    state.templateId = id;
    editor.value = tpl.kode;
    state.t = 0;
    kompilasi();
    if (gulir) {
      document.getElementById("studio").scrollIntoView({ behavior: "smooth" });
      statusEl.textContent = "Template “" + tpl.nama + "” dimuat. Tekan Terapkan & Preview bila perlu, lalu Rekam Video.";
    }
  }

  /* ---------- rekaman ---------- */

  function pilihMime() {
    var kandidat = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    for (var i = 0; i < kandidat.length; i++) {
      try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(kandidat[i])) return kandidat[i]; }
      catch (e) { /* lanjut */ }
    }
    return "";
  }

  function mulaiRekam() {
    if (state.recording) return;
    if (!state.fn) { tampilError("Kompilasi dulu: tekan “Terapkan & Preview” sebelum merekam."); return; }
    if (!window.MediaRecorder || !canvas.captureStream) {
      tampilError("Browser ini tidak mendukung perekaman canvas (butuh MediaRecorder + canvas.captureStream). Coba Chrome atau Firefox terbaru.");
      return;
    }
    terapkanUkuran();
    state.recording = true;
    state.cancelRec = false;
    state.chunks = [];
    state.playing = false;
    perbaruiTombolPlay();
    btnRekam.disabled = true;
    btnBatal.disabled = false;
    btnTerapkan.disabled = true;
    progress.hidden = false;
    resultBox.hidden = true;
    if (state.resultUrl) { URL.revokeObjectURL(state.resultUrl); state.resultUrl = null; }

    var totalFrame = Math.round(state.duration * state.fps);
    var mime = pilihMime();
    var stream = canvas.captureStream(state.fps);
    var rec;
    try {
      rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 8 * 1000 * 1000 } : { videoBitsPerSecond: 8 * 1000 * 1000 });
    } catch (e) {
      tampilError("MediaRecorder gagal dibuat: " + e.message);
      akhiriModeRekam();
      return;
    }
    state.recorder = rec;
    rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) state.chunks.push(ev.data); };
    rec.onstop = function () { selesaiRekam(); };
    rec.onerror = function () {
      tampilError("MediaRecorder error saat merekam.");
      akhiriModeRekam();
    };
    rec.start(250);

    var frame = 0;
    var intervalMs = 1000 / state.fps;
    statusEl.textContent = "Merekam… jangan tutup tab ini. Frame 0/" + totalFrame + ".";
    state.recTimer = setInterval(function () {
      if (state.cancelRec) { clearInterval(state.recTimer); state.recTimer = null; try { rec.stop(); } catch (e) {} return; }
      if (frame >= totalFrame) {
        clearInterval(state.recTimer); state.recTimer = null;
        try { rec.stop(); } catch (e) { akhiriModeRekam(); }
        return;
      }
      var t = frame / state.fps;
      gambarFrame(t);
      frame++;
      var persen = Math.round((frame / totalFrame) * 100);
      progressBar.style.setProperty("--p", persen + "%");
      progressLabel.textContent = persen + "%";
      statusEl.textContent = "Merekam… frame " + frame + "/" + totalFrame + " (" + formatWaktu(t) + ").";
    }, intervalMs);
  }

  function selesaiRekam() {
    var dibatalkan = state.cancelRec;
    akhiriModeRekam();
    if (dibatalkan) {
      statusEl.textContent = "Rekaman dibatalkan.";
      return;
    }
    var blob = new Blob(state.chunks, { type: "video/webm" });
    state.chunks = [];
    if (!blob.size) {
      tampilError("Rekaman selesai tapi tidak ada data video yang tertangkap. Coba turunkan resolusi ke 720p lalu rekam lagi.");
      return;
    }
    state.resultUrl = URL.createObjectURL(blob);
    resultVideo.src = state.resultUrl;
    var nama = "kode-jadi-video-" + new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-") + ".webm";
    btnUnduh.href = state.resultUrl;
    btnUnduh.setAttribute("download", nama);
    resultSize.textContent = "· " + formatUkuran(blob.size);
    resultBox.hidden = false;
    statusEl.textContent = "Selesai! Video WebM " + formatUkuran(blob.size) + " siap diunduh. (WebM, bukan MP4 — lihat “Keterbatasan” di bawah.)";
    resultBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function akhiriModeRekam() {
    state.recording = false;
    state.recorder = null;
    if (state.recTimer) { clearInterval(state.recTimer); state.recTimer = null; }
    btnRekam.disabled = false;
    btnBatal.disabled = true;
    btnTerapkan.disabled = false;
    progress.hidden = true;
    progressBar.style.setProperty("--p", "0%");
    progressLabel.textContent = "0%";
    state.t = 0;
    gambarFrame(0);
    perbaruiTransport();
  }

  /* ---------- event ---------- */

  btnTerapkan.addEventListener("click", function () {
    if (kompilasi()) {
      state.playing = true;
      perbaruiTombolPlay();
      statusEl.textContent = "Kode diterapkan. Preview berjalan — tekan Rekam Video bila sudah cocok.";
    }
  });

  btnReset.addEventListener("click", function () {
    if (state.templateId) muatTemplate(state.templateId, false);
    else muatTemplate(window.CODEVIDEO_TEMPLATES[0].id, false);
  });

  btnPlay.addEventListener("click", function () {
    state.playing = !state.playing;
    perbaruiTombolPlay();
  });

  scrub.addEventListener("input", function () {
    state.t = parseFloat(scrub.value) || 0;
    gambarFrame(state.t);
    perbaruiTransport();
  });

  [setDurasi, setFps, setResolusi, setRasio].forEach(function (el) {
    el.addEventListener("change", function () {
      state.duration = Math.max(1, Math.min(120, parseFloat(setDurasi.value) || 10));
      state.fps = parseInt(setFps.value, 10) || 30;
      terapkanUkuran();
      if (state.t > state.duration) state.t = 0;
      gambarFrame(state.t);
      perbaruiTransport();
    });
  });

  cfgDariKode.addEventListener("change", function () { kompilasi(); });

  btnRekam.addEventListener("click", mulaiRekam);
  btnBatal.addEventListener("click", function () {
    state.cancelRec = true;
    statusEl.textContent = "Membatalkan rekaman…";
  });
  btnBuang.addEventListener("click", function () {
    if (state.resultUrl) { URL.revokeObjectURL(state.resultUrl); state.resultUrl = null; }
    resultVideo.removeAttribute("src");
    resultVideo.load();
    resultBox.hidden = true;
    statusEl.textContent = "Hasil dibuang. Siap merekam lagi.";
  });

  // Tab di editor: sisipkan 2 spasi, bukan pindah fokus.
  editor.addEventListener("keydown", function (e) {
    if (e.key === "Tab") {
      e.preventDefault();
      var s = editor.selectionStart, en = editor.selectionEnd;
      editor.value = editor.value.slice(0, s) + "  " + editor.value.slice(en);
      editor.selectionStart = editor.selectionEnd = s + 2;
    }
  });

  /* ---------- init ---------- */

  renderTemplateGrid();
  var draft = null, tplId = null;
  try { draft = localStorage.getItem(DRAFT_KEY); } catch (e) { /* abaikan */ }
  try { tplId = localStorage.getItem(TEMPLATE_KEY); } catch (e) { /* abaikan */ }
  if (draft) {
    editor.value = draft;
    state.templateId = tplId || null;
    kompilasi();
  } else {
    muatTemplate(window.CODEVIDEO_TEMPLATES[0].id, false);
  }
  state.playing = true;
  perbaruiTombolPlay();
  requestAnimationFrame(loop);
})();
