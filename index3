<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light">
<meta name="format-detection" content="telephone=no">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="Dear Tomorrow">
<title>Dear Tomorrow</title>
<!--
  Dear Tomorrow — fully offline. No scripts, fonts, images or data ever leave the device
  BY THEMSELVES: the page makes no network requests. A recording only leaves the device
  when a person uses CLOUD (native share sheet -> Google Drive / OneDrive / Dropbox app)
  or EXPORT (a local copy). Uploads are performed by the chosen cloud app, not by this page.

  OFFLINE: this page expects `sw.js` to sit beside it in the same folder on the web
  server (e.g. GitHub Pages). The service worker saves the page on the iPad at first
  visit; after that the page opens with no internet at all. It refreshes itself in the
  background whenever internet is available, so an updated page appears on the NEXT
  open. Recordings are stored on-device (IndexedDB) and are unaffected either way.

  SETUP STAGE (one time, done by a helper BEFORE the senior uses the iPad):
  On open, the page checks camera & microphone permission. If either is not yet
  "allowed", it shows a big SET UP button that triggers Safari's permission prompts.
  The helper allows them; the page then shows the normal START screen. The setup
  screen reappears automatically if permission is later lost or revoked.
  Note: the iPad treats a Safari tab and a Home Screen icon as two separate places,
  so SET UP runs once in each. The only iOS prompts this app needs are camera and
  microphone; keep-awake and storage permissions are handled silently.

  Layout: logo pinned near the top (fixed header); the single button loops
  START -> STOP -> SAVED -> START and is centered exactly in the middle of the screen.
  A message under the button nudges it upward slightly while an error is showing,
  which is unavoidable. A faint "···" sits in the bottom corner (deliberately subtle so
  it is not tapped by accident; it opens the recordings list: EXPORT for a local copy,
  CLOUD for uploading via a cloud app, DELETE, storage overview). It is only visible
  while the main button reads START.
  Must be served over https:// (or added to the Home Screen from https). Test the
  60-second silence auto-save on the exact iPad and iPadOS version before use.
  Internal storage names (IndexedDB "memory-recorder", filename memory_DD-MM-YY_N.mp4)
  are kept unchanged so recordings saved by earlier versions still appear.
-->
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  [hidden] { display: none !important; }
  html, body { height: 100%; }
  body {
    margin: 0; background: #ffffff; color: #111111;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
    -webkit-text-size-adjust: 100%;
    display: flex; align-items: center; justify-content: center;
  }
  #app { width: 100%; max-width: 620px; padding: 20px; text-align: center; }
  button { font-family: inherit; }
  .sr-only {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
  }
  .brand {
    position: fixed;
    top: calc(12px + env(safe-area-inset-top));
    left: 0; right: 0;
    margin: 0;
  }
  .brand svg {
    display: block; width: min(100%, 136px); height: auto; margin: 0 auto;
    filter: drop-shadow(0 8px 18px rgba(35, 75, 64, .16));
  }
  .btn {
    display: block; width: 100%; min-height: 220px;
    -webkit-appearance: none; appearance: none;
    border: 6px solid #111; border-radius: 26px;
    padding: 34px 16px; font-size: 56px; font-weight: 800; letter-spacing: 1px; line-height: 1.15;
    color: #fff; cursor: pointer; touch-action: manipulation; user-select: none; -webkit-user-select: none;
  }
  #btnSetup { font-size: 44px; }
  .btn:active { transform: scale(.99); }
  .btn:focus-visible { outline: 5px solid #0051c9; outline-offset: 3px; }
  .btn:disabled { opacity: .8; }
  .btn.idle, .btn.starting, .btn.saved, .btn.setup { background: #234B40; }
  .btn.recording, .btn.saving, .btn.error, .btn.savefail { background: #c0291b; }
  .btn.recording { animation: ring 1.2s ease-out infinite; }
  @keyframes ring {
    0%, 100% { box-shadow: 0 0 0 0 rgba(192, 41, 27, .55); }
    50% { box-shadow: 0 0 0 26px rgba(192, 41, 27, 0); }
  }
  @media (prefers-reduced-motion: reduce) { .btn.recording { animation: none; } }
  #btnTime { display: block; font-size: 44px; margin-top: 10px; font-variant-numeric: tabular-nums; }
  #msg {
    font-size: 27px; font-weight: 700; color: #c0291b; line-height: 1.4;
    max-width: 560px; margin: 24px auto 0;
  }
  #setupMsg {
    font-size: 25px; font-weight: 700; color: #c0291b; line-height: 1.4;
    max-width: 560px; margin: 22px auto 0;
  }
  #setupMsg.neutral { color: #333; }
  .setupNote {
    font-size: 17px; color: #666; line-height: 1.45;
    max-width: 520px; margin: 18px auto 0;
  }
  .ghost { position: fixed; top: 0; left: 0; width: 2px; height: 2px; opacity: .02; pointer-events: none; }
  /* Recordings toggle: intentionally faint — hard to notice or hit by accident,
     still findable in the corner by a helper who knows it is there. */
  #libToggle {
    position: fixed; right: 6px; bottom: calc(8px + env(safe-area-inset-bottom));
    width: 38px; height: 38px; border-radius: 50%;
    border: none; background: transparent; color: #b8b8b8;
    font-size: 20px; line-height: 1; opacity: .35; cursor: pointer;
    touch-action: manipulation; user-select: none; -webkit-user-select: none;
  }
  #libToggle:active { opacity: .8; color: #666; }
  #libToggle:focus-visible { outline: 2px solid #0051c9; outline-offset: 2px; opacity: .8; }
  #overlay {
    position: fixed; inset: 0; z-index: 10; background: #fff; overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    padding: 22px 16px calc(40px + env(safe-area-inset-bottom)); text-align: center;
  }
  .ovTitle { font-size: 38px; font-weight: 800; margin: 4px 0 4px; }
  .hint { font-size: 17px; color: #555; margin: 2px 10px 12px; line-height: 1.45; }
  .storage-line { font-size: 19px; font-weight: 600; color: #333; margin: 6px 0 12px; line-height: 1.45; }
  .storage-line.low { color: #c0291b; font-weight: 800; }
  .libitem { border: 3px solid #111; border-radius: 14px; padding: 14px; margin: 12px auto; max-width: 560px; }
  .libname { font-size: 23px; font-weight: 800; word-break: break-all; line-height: 1.3; }
  .libmeta { font-size: 18px; color: #333; margin-top: 4px; }
  .libbtns { display: flex; gap: 10px; margin-top: 12px; }
  .libbtns button {
    flex: 1; -webkit-appearance: none; appearance: none;
    min-height: 0; padding: 16px 6px; font-size: 21px; font-weight: 800;
    border-width: 4px; border-radius: 14px; border-style: solid; cursor: pointer; touch-action: manipulation;
  }
  .lb-export { background: #234B40; color: #fff; border-color: #111; }
  .lb-cloud { background: #fff; color: #234B40; border-color: #234B40; }
  .lb-del { background: #fff; color: #c0291b; border-color: #c0291b; }
  .empty { font-size: 22px; color: #333; margin: 16px 0; }
  .small { font-size: 19px; color: #333; line-height: 1.45; }
  .small-red { color: #c0291b; font-weight: 800; }
  #btnDone {
    display: block; width: 100%; max-width: 560px; margin: 26px auto 0; min-height: 96px;
    -webkit-appearance: none; appearance: none;
    border: 4px solid #111; border-radius: 18px; background: #111; color: #fff;
    font-size: 34px; font-weight: 800; cursor: pointer; touch-action: manipulation;
  }
</style>
</head>
<body>

<main id="app">
  <header class="brand">
    <h1 class="sr-only">Dear Tomorrow</h1>
    <svg xmlns="http://www.w3.org/2000/svg"
         viewBox="0 0 768 768"
         role="img" aria-label="Dear Tomorrow logo: a lined notebook page with “Dear Tomorrow,” handwritten in green">
      <rect width="768" height="768" rx="120" fill="#FAF6EE"/>

      <!-- ruled lines -->
      <path d="M30 155H738M30 194H738M30 233H738M30 272H738M30 311H738M30 350H738M30 389H738M30 428H738M30 467H738M30 506H738M30 545H738M30 584H738M30 623H738M30 662H738M30 701H738"
            fill="none" stroke="#B4CEE2" stroke-width="3"/>

      <!-- margin line -->
      <path d="M130 14V754" fill="none" stroke="#E08894" stroke-width="5"/>

      <!-- punched holes -->
      <g>
        <circle cx="78" cy="118" r="30" fill="#E9E5D8"/>
        <circle cx="78" cy="118" r="25" fill="#FFFFFF" stroke="#D8D3C4" stroke-width="2"/>
        <circle cx="78" cy="380" r="30" fill="#E9E5D8"/>
        <circle cx="78" cy="380" r="25" fill="#FFFFFF" stroke="#D8D3C4" stroke-width="2"/>
        <circle cx="78" cy="652" r="30" fill="#E9E5D8"/>
        <circle cx="78" cy="652" r="25" fill="#FFFFFF" stroke="#D8D3C4" stroke-width="2"/>
      </g>

      <!-- handwritten title -->
      <text x="162" y="250"
            fill="#234B40"
            font-family="'Bradley Hand', 'Bradley Hand ITC', Noteworthy, 'Marker Felt', 'Segoe Script', cursive"
            font-size="84"
            font-weight="600"
            letter-spacing="1"
            transform="rotate(1.5 162 250)">Dear Tomorrow,</text>
    </svg>
  </header>

  <button id="btnSetup" class="btn setup" hidden>SET UP CAMERA &amp; MICROPHONE</button>
  <p id="setupMsg" role="status" hidden></p>
  <p id="setupNote" class="setupNote" hidden>Helper step, done once: tap SET UP and choose “Allow” when the iPad asks about the camera and microphone. This button then disappears, leaving only the recording button.</p>

  <button id="mainBtn" class="btn idle" hidden>
    <span id="btnLabel">START</span>
    <span id="btnTime" hidden>00:00</span>
  </button>
  <p id="msg" aria-live="assertive" hidden></p>
</main>

<video id="ghost" class="ghost" autoplay muted playsinline></video>

<button id="libToggle" aria-label="Recordings" hidden>···</button>

<div id="overlay" hidden>
  <div class="ovTitle">Recordings</div>
  <p class="hint">EXPORT keeps a copy on this device (Files/Downloads). CLOUD sends a copy to Google&nbsp;Drive, OneDrive or another cloud app. The page itself never goes online; the cloud app does the uploading while internet is on.</p>
  <div id="storageLine" class="storage-line"></div>
  <div id="libraryList"></div>
  <div id="libraryStatus" class="small" hidden></div>
  <button id="btnDone">DONE</button>
</div>

<script>
'use strict';

/* ---------- Tunable settings ---------- */
var SILENCE_STOP_SECONDS = 60;   // continuous quiet that triggers an automatic stop and save
var SPEECH_LEVEL = 0.02;         // loudness that counts as "speech" (raise to 0.04 in a noisy room)
var REQUEST_W = 1280, REQUEST_H = 720, REQUEST_FPS = 15;
var REQUEST_VIDEO_KBPS = 1000, REQUEST_AUDIO_KBPS = 64;
var TICK_MS = 250;

/* ---------- Elements and state ---------- */
const $ = (function () {
  const cache = {};
  return function (id) { if (!(id in cache)) cache[id] = document.getElementById(id); return cache[id]; };
})();

let state = 'setup'; // setup | idle | starting | recording | saving | saved | error | savefail | fatal
let inFlight = false, savedTimer = null;
let stream = null, recorder = null, chunks = [], chosenMime = '', fileExt = 'mp4';
let startTime = 0, silenceMs = 0, levelSmooth = 0;
let audioCtx = null, analyser = null, floatBuf = null, byteBuf = null, floatOK = true;
let wakeLock = null;
let pendingSave = null; // recording held in memory until a retry succeeds
let db = null;

/* ---------- Offline registration (pairs with sw.js beside this file) ---------- */
function registerOffline() {
  try {
    if ('serviceWorker' in navigator && window.isSecureContext) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
  } catch (e) {}
}

/* ---------- Button states ---------- */
const LABELS = { idle: 'START', starting: 'START', recording: 'STOP', saving: 'SAVING…', saved: 'SAVED ✓', error: 'TRY AGAIN', savefail: 'TRY SAVING AGAIN' };
function setBtn(mode) {
  const b = $('mainBtn');
  b.hidden = (mode === 'fatal');
  b.disabled = (mode === 'saving' || mode === 'saved' || mode === 'starting');
  b.className = 'btn ' + mode;
  $('btnLabel').textContent = LABELS[mode] || '';
  $('btnTime').hidden = (mode !== 'recording');
  $('libToggle').hidden = (mode !== 'idle');
}
function showMsg(text) { $('msg').hidden = false; $('msg').textContent = text; }
function hideMsg() { $('msg').hidden = true; $('msg').textContent = ''; }
function fatal(text) {
  state = 'fatal';
  setBtn('fatal');
  $('libToggle').hidden = true;
  $('btnSetup').hidden = true;
  $('setupNote').hidden = true;
  showSetupMsg('', false);
  showMsg(text);
}

/* ---------- Helper setup: pre-authorise camera & microphone before senior use ---------- */
async function permissionState(name) {
  try {
    if (!navigator.permissions || !navigator.permissions.query) return 'unknown';
    const st = await navigator.permissions.query({ name: name });
    return (st && st.state) ? st.state : 'unknown';
  } catch (e) { return 'unknown'; }
}
function showSetupMsg(text, red) {
  const el = $('setupMsg');
  if (!text) { el.hidden = true; el.textContent = ''; el.classList.remove('neutral'); return; }
  el.hidden = false;
  el.textContent = text;
  el.classList.toggle('neutral', !red);
}
function showSetup(extraNote) {
  state = 'setup';
  $('mainBtn').hidden = true;
  hideMsg();
  $('libToggle').hidden = true;
  $('btnSetup').hidden = false;
  $('btnSetup').disabled = false;
  $('setupNote').hidden = false;
  showSetupMsg(extraNote || '', false);
}
function hideSetup() {
  $('btnSetup').hidden = true;
  $('setupNote').hidden = true;
  showSetupMsg('', false);
}
function setupFailureText(err) {
  // Reuse the plain-language permission copy, pointing at SET UP instead of TRY AGAIN.
  return permMessage(err).split('TRY AGAIN').join('SET UP');
}
$('btnSetup').addEventListener('click', async function () {
  const b = $('btnSetup');
  if (b.disabled) return;
  b.disabled = true;
  showSetupMsg('A pop-up will appear — choose “Allow” for the camera and microphone.', false);
  try {
    await ensureStream();
    try { localStorage.setItem('memory-setup-done', 'yes'); } catch (e) {}
    hideSetup();
    state = 'idle';
    setBtn('idle');
  } catch (err) {
    showSetupMsg(setupFailureText(err), true);
  }
  b.disabled = false;
});

/* ---------- Small helpers ---------- */
function fmtClock(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = n => String(n).padStart(2, '0');
  return h > 0 ? h + ':' + p(m) + ':' + p(sec) : p(m) + ':' + p(sec);
}
function fmtMB(b) {
  if (b >= 1e9) return (b / 1e9).toFixed(2) + ' GB';
  if (b >= 1e6) return (b / 1e6).toFixed(1) + ' MB';
  return Math.max(1, Math.round(b / 1024)) + ' KB';
}
function fmtDate(t) {
  try { return new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); }
  catch (e) { return new Date(t).toLocaleString(); }
}
function todayKey() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return p(d.getDate()) + '-' + p(d.getMonth() + 1) + '-' + String(d.getFullYear()).slice(-2);
}
/* True only for a desktop Mac. iPads pretend to be "Macintosh" but report
   touch points, so they are treated as iPads. */
function isMacDesktop() {
  if (!/mac/i.test(navigator.platform || '')) return false;
  return !(navigator.maxTouchPoints > 1);
}

/* ---------- Choose a supported MP4 recording format ---------- */
const CANDIDATE_MIMES = [
  'video/mp4;codecs="avc1.42E01E,mp4a.40.2"',
  'video/mp4;codecs="avc1.4d002a,mp4a.40.2"',
  'video/mp4;codecs="avc1,mp4a.40.2"',
  'video/mp4;codecs=h264',
  'video/mp4;codecs=avc1',
  'video/mp4;codecs="h264,aac"',
  'video/mp4'
];
function pickMime() {
  if (!window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== 'function') return '';
  for (let i = 0; i < CANDIDATE_MIMES.length; i++) {
    try { if (MediaRecorder.isTypeSupported(CANDIDATE_MIMES[i])) return CANDIDATE_MIMES[i]; } catch (e) {}
  }
  return '';
}

/* ---------- Local library (IndexedDB) ---------- */
function openDB() {
  return new Promise(function (resolve, reject) {
    let req;
    try { req = indexedDB.open('memory-recorder', 1); } catch (e) { reject(e); return; }
    req.onupgradeneeded = function () {
      try { req.result.createObjectStore('recordings', { keyPath: 'id' }); } catch (e) {}
    };
    req.onsuccess = function () { resolve(req.result); };
    req.onerror = function () { reject(req.error || new Error('Library unavailable')); };
    req.onblocked = function () { reject(new Error('Library busy')); };
  });
}
function txDone(tx, request) {
  return new Promise(function (resolve, reject) {
    tx.oncomplete = function () { resolve(request ? request.result : undefined); };
    tx.onabort = function () { reject(tx.error || new Error('Library action failed')); };
    tx.onerror = function () { reject(tx.error || new Error('Library action failed')); };
  });
}
function idbAll() { const tx = db.transaction('recordings'); return txDone(tx, tx.objectStore('recordings').getAll()); }
function idbAllKeys() { const tx = db.transaction('recordings'); return txDone(tx, tx.objectStore('recordings').getAllKeys()); }
function idbAdd(rec) { const tx = db.transaction('recordings', 'readwrite'); tx.objectStore('recordings').add(rec); return txDone(tx, null); }
function idbDelete(id) { const tx = db.transaction('recordings', 'readwrite'); tx.objectStore('recordings').delete(id); return txDone(tx, null); }

/* ---------- File naming: memory_DD-MM-YY_N.ext, N from recordings stored that day ---------- */
async function startingNumber(dateKey) {
  try {
    const keys = await idbAllKeys();
    const re = new RegExp('^memory_' + dateKey + '_(\\d+)\\.');
    let max = 0;
    keys.forEach(function (k) {
      const m = re.exec(String(k));
      if (m) { const n = parseInt(m[1], 10); if (n > max) max = n; }
    });
    return max + 1;
  } catch (e) { return 1; }
}

/* ---------- Camera / microphone ---------- */
async function ensureStream() {
  if (stream && stream.active) return stream;
  stream = null;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { name: 'NotSupportedError' };
  const attempts = [
    { video: { facingMode: 'user', width: { ideal: REQUEST_W }, height: { ideal: REQUEST_H }, frameRate: { ideal: REQUEST_FPS } }, audio: { channelCount: { ideal: 1 } } },
    { video: { facingMode: 'user' }, audio: true },
    { video: true, audio: true }
  ];
  let lastErr = null;
  for (let i = 0; i < attempts.length; i++) {
    try {
      stream = await navigator.mediaDevices.getUserMedia(attempts[i]);
      wireAnalyser();
      attachGhost();
      wireTrackWatch();
      return stream;
    } catch (err) {
      lastErr = err;
      const n = err && err.name;
      if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'NotFoundError' ||
          n === 'DevicesNotFoundError' || n === 'NotReadableError' || n === 'TrackStartError') break;
      // OverconstrainedError and unknown errors: try the next, simpler setup
    }
  }
  throw lastErr || { name: 'UnknownError' };
}
function wireAnalyser() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { analyser = null; return; }
    audioCtx = audioCtx || new AC();
    if (audioCtx.state === 'suspended' && audioCtx.resume) { audioCtx.resume().catch(function () {}); }
    const src = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    src.connect(analyser); // analyser only — nothing is played back or recorded twice
    floatBuf = new Float32Array(analyser.fftSize);
    byteBuf = new Uint8Array(analyser.fftSize);
    floatOK = typeof analyser.getFloatTimeDomainData === 'function';
  } catch (e) { analyser = null; }
}
function instantRMS() {
  if (!analyser || !audioCtx || audioCtx.state !== 'running') return -1; // -1 = unknown
  try {
    if (floatOK) {
      analyser.getFloatTimeDomainData(floatBuf);
      let s = 0;
      for (let i = 0; i < floatBuf.length; i++) s += floatBuf[i] * floatBuf[i];
      return Math.sqrt(s / floatBuf.length);
    }
    analyser.getByteTimeDomainData(byteBuf);
    let s = 0;
    for (let i = 0; i < byteBuf.length; i++) { const v = (byteBuf[i] - 128) / 128; s += v * v; }
    return Math.sqrt(s / byteBuf.length);
  } catch (e) { return -1; }
}
function attachGhost() {
  const v = $('ghost');
  try {
    v.srcObject = stream;
    const p = v.play();
    if (p && p.catch) p.catch(function () {});
  } catch (e) {}
}
function wireTrackWatch() {
  try {
    stream.getTracks().forEach(function (t) {
      t.onended = function () {
        if (state === 'recording') stopFlow(); // save what was captured
      };
    });
  } catch (e) {}
}

/* ---------- Recording loop: START -> STOP -> SAVED -> START ---------- */
async function startFlow() {
  if (inFlight || state !== 'idle') return;
  inFlight = true;
  try {
    state = 'starting'; setBtn('starting'); hideMsg();

    try { await ensureStream(); }
    catch (err) { state = 'error'; setBtn('error'); showMsg(permMessage(err)); return; }

    chunks = []; silenceMs = 0; levelSmooth = 0;
    startTime = Date.now();
    chosenMime = pickMime();
    fileExt = 'mp4';

    if (!window.MediaRecorder) {
      state = 'error'; setBtn('error');
      showMsg('This iPad cannot record in this browser. Please update iPadOS and try again.');
      return;
    }
    const opts = { videoBitsPerSecond: REQUEST_VIDEO_KBPS * 1000, audioBitsPerSecond: REQUEST_AUDIO_KBPS * 1000 };
    if (chosenMime) opts.mimeType = chosenMime;
    try { recorder = new MediaRecorder(stream, opts); }
    catch (e) {
      try { recorder = new MediaRecorder(stream); } catch (e2) { recorder = null; }
    }
    if (!recorder) {
      state = 'error'; setBtn('error');
      showMsg('Recording could not start. Please try again.');
      return;
    }
    if (recorder.mimeType) chosenMime = recorder.mimeType;
    if (chosenMime.indexOf('webm') !== -1) fileExt = 'webm';

    recorder.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onerror = function () { if (state === 'recording') stopFlow(); };
    recorder.onstop = finalizeRecording;
    try { recorder.start(1000); } catch (e) {
      state = 'error'; setBtn('error');
      showMsg('Recording could not start. Please try again.');
      return;
    }

    state = 'recording';
    setBtn('recording');
    $('btnTime').textContent = '00:00';
    requestWakeLock();
  } finally {
    inFlight = false;
  }
}
function stopFlow() {
  if (state !== 'recording') return;
  state = 'saving';
  setBtn('saving');
  releaseWakeLock();
  window.setTimeout(function () {
    if (!recorder || recorder.state === 'inactive') { finalizeRecording(); return; }
    try { recorder.stop(); } catch (e) { finalizeRecording(); }
  }, 50);
}
function finalizeRecording() {
  const type = (recorder && recorder.mimeType) || chosenMime || 'video/mp4';
  const blob = new Blob(chunks, { type: type });
  chunks = [];
  if (recorder) { recorder.ondataavailable = null; recorder.onerror = null; recorder.onstop = null; }
  if (!blob.size || blob.size < 2000) {
    state = 'error'; setBtn('error');
    showMsg('The recording came out empty. Please press START and speak a little closer to the iPad.');
    return;
  }
  saveBlob(blob, fileExt);
}
async function saveBlob(blob, ext) {
  const dateKey = todayKey();
  let n = await startingNumber(dateKey);
  for (let tries = 0; tries < 1000; tries++) {
    const filename = 'memory_' + dateKey + '_' + n + '.' + ext;
    const rec = { id: filename, filename: filename, blob: blob, size: blob.size, createdAt: Date.now(), container: chosenMime || blob.type || '' };
    try {
      await idbAdd(rec); // add() never overwrites an existing recording
      pendingSave = null;
      state = 'saved';
      setBtn('saved');
      if (savedTimer) window.clearTimeout(savedTimer);
      savedTimer = window.setTimeout(function () {
        if (state === 'saved') { state = 'idle'; setBtn('idle'); }
      }, 1200);
      return;
    } catch (err) {
      if (err && err.name === 'ConstraintError') { n++; continue; }
      pendingSave = { blob: blob, ext: ext };
      state = 'savefail';
      setBtn('savefail');
      showMsg(saveFailureText(err));
      return;
    }
  }
}
function saveFailureText(err) {
  const n = err && err.name;
  if (n === 'QuotaExceededError' || (err && /quota/i.test(String(err.message || ''))))
    return 'This iPad is short on storage. Open the small "···" button in the bottom corner, upload (CLOUD) or delete an old recording, then try again.';
  return 'Saving did not work. Nothing was lost — please press TRY SAVING AGAIN.';
}

/* ---------- Main button routing ---------- */
$('mainBtn').addEventListener('click', function () {
  if ($('mainBtn').disabled) return;
  if (state === 'recording') stopFlow();
  else if (state === 'idle' || state === 'error') startFlow();
  else if (state === 'savefail') retryFlow();
});
async function retryFlow() {
  if (!pendingSave) { state = 'idle'; setBtn('idle'); hideMsg(); return; }
  state = 'saving'; setBtn('saving'); hideMsg();
  const p = pendingSave;
  await saveBlob(p.blob, p.ext);
}

/* ---------- Loudness watching, timer and silence auto-save ---------- */
window.setInterval(function () {
  if (state !== 'recording') return;
  $('btnTime').textContent = fmtClock(Date.now() - startTime);
  const r = instantRMS();
  if (r >= 0) {
    levelSmooth = Math.max(r, levelSmooth * 0.75);
    if (r >= SPEECH_LEVEL) {
      silenceMs = 0; // speech-level sound returned — restart the quiet clock
    } else {
      silenceMs += TICK_MS;
      if (silenceMs >= SILENCE_STOP_SECONDS * 1000) {
        stopFlow(); // stops and saves by itself, then the loop returns to START
        return;
      }
    }
  }
}, TICK_MS);

/* ---------- Wake lock (keeps the screen on while recording) ---------- */
async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
  } catch (e) { wakeLock = null; }
}
function releaseWakeLock() {
  if (wakeLock) { try { wakeLock.release(); } catch (e) {} wakeLock = null; }
}
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'visible') return;
  if (state === 'recording') {
    requestWakeLock();
    if (recorder && recorder.state === 'inactive') stopFlow(); // interrupted — save what was captured
  }
});
window.addEventListener('pagehide', function () {
  if (state === 'recording' && recorder && recorder.state === 'recording') {
    try { recorder.stop(); } catch (e) {}
  }
});
window.addEventListener('beforeunload', function (e) {
  if (state === 'recording' || state === 'saving' || pendingSave) { e.preventDefault(); e.returnValue = ''; }
});

/* ---------- Plain-language permission message (shown only on failure) ---------- */
function permMessage(err) {
  const n = err && err.name;
  if (n === 'NotAllowedError' || n === 'SecurityError')
    return 'The camera or microphone was not allowed. Look for the "aA" letters in Safari’s address bar, tap them, and allow the camera and microphone for this page. Then press TRY AGAIN.';
  if (n === 'NotFoundError' || n === 'DevicesNotFoundError')
    return 'The camera or microphone could not be found. Make sure nothing else is using the camera, then press TRY AGAIN.';
  if (n === 'NotReadableError' || n === 'TrackStartError')
    return 'The camera or microphone is busy with something else. Close other apps, then press TRY AGAIN.';
  return 'The camera or microphone could not start. Please press TRY AGAIN. If it keeps failing, close Safari fully and open the page again.';
}

/* ---------- Recordings list, export, cloud upload and delete (behind the faint "···") ---------- */
function setLibStatus(text, red) {
  const el = $('libraryStatus');
  if (!text) { el.hidden = true; el.textContent = ''; el.classList.remove('small-red'); return; }
  el.hidden = false; el.textContent = text; el.classList.toggle('small-red', !!red);
}
async function refreshLibrary() {
  const list = $('libraryList');
  if (!db) { list.innerHTML = '<p class="empty">The on-device library is not available in this browser.</p>'; return; }
  let recs = [];
  try { recs = await idbAll(); }
  catch (e) { list.innerHTML = '<p class="empty">The library could not be read.</p>'; return; }
  recs.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
  if (!recs.length) { list.innerHTML = '<p class="empty">No recordings yet.</p>'; return; }
  list.innerHTML = '';
  recs.forEach(function (rec) {
    const item = document.createElement('div'); item.className = 'libitem';
    const name = document.createElement('div'); name.className = 'libname'; name.textContent = rec.filename;
    const meta = document.createElement('div'); meta.className = 'libmeta';
    meta.textContent = fmtMB(rec.size || 0) + ' • recorded ' + fmtDate(rec.createdAt || Date.now());
    const row = document.createElement('div'); row.className = 'libbtns';
    const be = document.createElement('button'); be.className = 'lb-export'; be.textContent = 'EXPORT';
    be.addEventListener('click', function () { exportRecording(rec); });
    const bc = document.createElement('button'); bc.className = 'lb-cloud'; bc.textContent = 'CLOUD';
    bc.addEventListener('click', function () { cloudRecording(rec); });
    const bd = document.createElement('button'); bd.className = 'lb-del'; bd.textContent = 'DELETE';
    bd.addEventListener('click', function () { deleteRecording(rec); });
    row.appendChild(be); row.appendChild(bc); row.appendChild(bd);
    item.appendChild(name); item.appendChild(meta); item.appendChild(row);
    list.appendChild(item);
  });
}
async function deleteRecording(rec) {
  const ok = window.confirm('Delete ' + rec.filename + '? This cannot be undone.');
  if (!ok) return;
  try {
    await idbDelete(rec.id);
    setLibStatus('Deleted ' + rec.filename + '.', false);
  } catch (e) {
    setLibStatus('The recording could not be deleted. Please try again.', true);
  }
  refreshLibrary(); updateStorage();
}
/* Hand the file to a cloud app (Google Drive, OneDrive, Dropbox…) via the native
   share sheet. The page itself makes no network requests — the chosen app uploads
   it, using its own signed-in account. */
async function cloudRecording(rec) {
  setLibStatus('Getting ready — a menu will appear. Choose Google Drive, OneDrive or another cloud app.', false);
  try {
    const file = new File([rec.blob], rec.filename, { type: rec.blob.type || 'video/mp4' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: rec.filename });
        setLibStatus('Handed to the app you chose. Open the Drive / OneDrive app and wait until the upload finishes before closing the iPad.', false);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') { setLibStatus('Upload cancelled. The recording is still kept here.', false); return; }
      }
    }
    if (isMacDesktop()) {
      setLibStatus('On this Mac the share menu is not available here. Press EXPORT to download the file, then upload it by dragging it into drive.google.com or onedrive.com.', true);
      return;
    }
    setLibStatus('This iPad cannot hand files to cloud apps yet (iPadOS 15 or newer needed). Press EXPORT for a local copy, then upload it from the Drive / OneDrive app.', true);
  } catch (err) {
    setLibStatus('Uploading did not work. Please try again. The recording is still kept here.', true);
  }
}
/* Make a local copy. On iPad/iPhone the share sheet is the way into the Files app;
   on a desktop Mac we skip the share sheet and download straight to Downloads. */
async function exportRecording(rec) {
  setLibStatus('Making your copy — watch for a menu or a download notice…', false);
  try {
    const file = new File([rec.blob], rec.filename, { type: rec.blob.type || 'video/mp4' });
    if (!isMacDesktop() && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: rec.filename });
        setLibStatus('If the menu is still open, choose "Save to Files" and pick your Memory folder.', false);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') { setLibStatus('Export cancelled. The recording is still kept here.', false); return; }
      }
    }
    if (window.showSaveFilePicker) {
      try {
        const handle = await window.showSaveFilePicker({ suggestedName: rec.filename });
        const w = await handle.createWritable();
        await w.write(rec.blob);
        await w.close();
        setLibStatus('Saved a copy named ' + rec.filename + ' in the folder you chose.', false);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') { setLibStatus('Export cancelled. The recording is still kept here.', false); return; }
      }
    }
    const url = URL.createObjectURL(rec.blob);
    const a = document.createElement('a');
    a.href = url; a.download = rec.filename;
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 20000);
    setLibStatus('A copy of ' + rec.filename + ' went to the browser’s downloads. Find it in the Files (or Downloads) area.', false);
  } catch (err) {
    setLibStatus('The copy did not work. Please try again. The recording is still kept here.', true);
  }
}
async function updateStorage() {
  const el = $('storageLine');
  let recs = [];
  try { if (db) recs = await idbAll(); } catch (e) {}
  const bytes = recs.reduce(function (s, r) { return s + (r.size || 0); }, 0);
  let text = 'Recordings kept here: ' + recs.length + (recs.length === 1 ? ' file, ' : ' files, ') + fmtMB(bytes) + '.';
  let low = false;
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      if (est && est.quota) {
        const free = Math.max(0, est.quota - (est.usage || 0));
        text += ' Device space available to this page: about ' + fmtMB(free) + '.';
        if (free < 500 * 1024 * 1024 || ((est.usage || 0) / est.quota > 0.9)) low = true;
      }
    }
  } catch (e) {}
  if (low) text += ' STORAGE IS LOW — please CLOUD-upload, export, or delete an old recording.';
  el.textContent = text;
  el.classList.toggle('low', low);
}
$('libToggle').addEventListener('click', function () {
  $('overlay').hidden = false;
  refreshLibrary(); updateStorage();
});
$('btnDone').addEventListener('click', function () {
  $('overlay').hidden = true;
  setLibStatus('', false);
});

/* ---------- Start-up ---------- */
async function init() {
  if (!window.isSecureContext) {
    fatal('This page needs to be opened in Safari with a secure address (one that starts with https://). Ask a helper to open it over your home network — it still uses no internet.');
    return;
  }
  if (!window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    fatal('This device’s software is too old to record here. Please update iPadOS to version 14.3 or newer, then try again.');
    return;
  }
  registerOffline(); // save the page for offline use (works with sw.js in the same folder)
  try { db = await openDB(); } catch (e) { db = null; }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

  /* Decide whether permission is already configured, or a helper SET UP is needed */
  const cam = await permissionState('camera');
  const mic = await permissionState('microphone');
  if (cam === 'denied' || mic === 'denied') {
    showSetup('The iPad is currently set to “Don’t Allow”. Open Settings, find Safari (or this page’s entry if it is on the Home Screen), and set Camera and Microphone to “Allow”, then press SET UP below.');
    return;
  }
  if (cam === 'granted' && mic === 'granted') {
    state = 'idle';
    setBtn('idle');
    return;
  }
  if (cam === 'prompt' || mic === 'prompt') {
    showSetup('');
    return;
  }
  /* Permission state unknown (older iPadOS): fall back on the stored setup flag */
  let done = false;
  try { done = localStorage.getItem('memory-setup-done') === 'yes'; } catch (e) {}
  if (done) {
    state = 'idle';
    setBtn('idle');
  } else {
    showSetup('');
  }
}
init();
</script>
</body>
</html>
