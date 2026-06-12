/* =========================================================
   Twister – digitales Rad
   Reines Vanilla-JS. Sprachausgabe über die Web Speech API.
   ========================================================= */

"use strict";

/* ---------- Spieldaten ---------- */
const COLORS = [
  { key: "gruen", name: "Grün", css: "#7fb069" },
  { key: "gelb", name: "Gelb", css: "#e9c46a" },
  { key: "rot", name: "Rot", css: "#e07a5f" },
  { key: "blau", name: "Blau", css: "#6d9dc5" },
];

const PARTS = [
  { key: "lh", name: "Linke Hand", lines: ["Linke", "Hand"] },
  { key: "rh", name: "Rechte Hand", lines: ["Rechte", "Hand"] },
  { key: "lf", name: "Linker Fuß", lines: ["Linker", "Fuß"] },
  { key: "rf", name: "Rechter Fuß", lines: ["Rechter", "Fuß"] },
];

/* Geometrie des Rads (viewBox 0 0 100 100, Zentrum 50/50) */
const CENTER = 50;
const R_INNER = 14; // Innenloch (Nabe)
const R_RING = 34; // Grenze Farbring / Körperteil-Band
const R_OUTER = 48; // Außenkante
const SECTORS = 16; // 4 Körperteile × 4 Farben
const SECTOR_DEG = 360 / SECTORS; // 22,5°

/* ---------- DOM ---------- */
const wheel = document.getElementById("wheel");
const pointer = document.getElementById("pointer");
const spinBtn = document.getElementById("spinBtn");
const resultBody = document.getElementById("resultBody");
const resultColor = document.getElementById("resultColor");
const resultBox = document.querySelector(".result");

const playBtn = document.getElementById("playBtn");
const playIcon = document.getElementById("playIcon");
const playLabel = document.getElementById("playLabel");
const intervalEl = document.getElementById("interval");
const intervalOut = document.getElementById("intervalOut");
const muteBtn = document.getElementById("muteBtn");
const muteIcon = document.getElementById("muteIcon");
const muteLabel = document.getElementById("muteLabel");
const testBtn = document.getElementById("testBtn");

const timerBox = document.getElementById("timerBox");
const countdownEl = document.getElementById("countdown");
const progressBar = document.getElementById("progressBar");
const voiceNote = document.getElementById("voiceNote");

/* ---------- Hilfsfunktionen ---------- */
function polar(angleDeg, r) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [CENTER + r * Math.cos(rad), CENTER + r * Math.sin(rad)];
}
function fmt(n) {
  return n.toFixed(3);
}
function randInt(n) {
  return Math.floor(Math.random() * n);
}
const SVG_NS = "http://www.w3.org/2000/svg";

/* ---------- Rad zeichnen ---------- */
function buildWheel() {
  const frag = document.createDocumentFragment();

  // 1) Körperteil-Band (heller Ring als Grundfläche)
  const band = document.createElementNS(SVG_NS, "circle");
  band.setAttribute("cx", CENTER);
  band.setAttribute("cy", CENTER);
  band.setAttribute("r", R_OUTER);
  band.setAttribute("fill", "#f1ede7");
  frag.appendChild(band);

  // 2) 16 Farbsektoren (Annulus R_INNER..R_RING)
  for (let i = 0; i < SECTORS; i++) {
    const color = COLORS[i % 4];
    const a0 = i * SECTOR_DEG;
    const a1 = a0 + SECTOR_DEG;
    const [x1, y1] = polar(a0, R_RING);
    const [x2, y2] = polar(a1, R_RING);
    const [x3, y3] = polar(a1, R_INNER);
    const [x4, y4] = polar(a0, R_INNER);
    const d =
      `M ${fmt(x1)} ${fmt(y1)} ` +
      `A ${R_RING} ${R_RING} 0 0 1 ${fmt(x2)} ${fmt(y2)} ` +
      `L ${fmt(x3)} ${fmt(y3)} ` +
      `A ${R_INNER} ${R_INNER} 0 0 0 ${fmt(x4)} ${fmt(y4)} Z`;
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("fill", color.css);
    path.setAttribute("stroke", "#ffffff");
    path.setAttribute("stroke-width", "0.7");
    path.setAttribute("stroke-linejoin", "round");
    frag.appendChild(path);
  }

  // 3) Innenloch wieder weiß füllen
  const hole = document.createElementNS(SVG_NS, "circle");
  hole.setAttribute("cx", CENTER);
  hole.setAttribute("cy", CENTER);
  hole.setAttribute("r", R_INNER);
  hole.setAttribute("fill", "#ffffff");
  frag.appendChild(hole);

  // 4) Trennlinien des Körperteil-Bandes (alle 90°) + innere Trennkreislinie
  const sep = document.createElementNS(SVG_NS, "circle");
  sep.setAttribute("cx", CENTER);
  sep.setAttribute("cy", CENTER);
  sep.setAttribute("r", R_RING);
  sep.setAttribute("fill", "none");
  sep.setAttribute("stroke", "#e7e3dc");
  sep.setAttribute("stroke-width", "0.6");
  frag.appendChild(sep);

  for (let q = 0; q < 4; q++) {
    const ang = q * 90;
    const [xa, ya] = polar(ang, R_RING);
    const [xb, yb] = polar(ang, R_OUTER);
    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", fmt(xa));
    line.setAttribute("y1", fmt(ya));
    line.setAttribute("x2", fmt(xb));
    line.setAttribute("y2", fmt(yb));
    line.setAttribute("stroke", "#e7e3dc");
    line.setAttribute("stroke-width", "0.6");
    frag.appendChild(line);
  }

  // 5) Körperteil-Beschriftung mittig pro Quadrant
  for (let p = 0; p < 4; p++) {
    const midAngle = p * 90 + 45;
    const [tx, ty] = polar(midAngle, (R_RING + R_OUTER) / 2);
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", fmt(tx));
    text.setAttribute("y", fmt(ty));
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "middle");
    text.setAttribute("font-size", "3.7");
    text.setAttribute("class", "part-label");
    const lines = PARTS[p].lines;
    lines.forEach((ln, idx) => {
      const tspan = document.createElementNS(SVG_NS, "tspan");
      tspan.setAttribute("x", fmt(tx));
      tspan.setAttribute("dy", idx === 0 ? "-1.6" : "4");
      tspan.textContent = ln;
      text.appendChild(tspan);
    });
    frag.appendChild(text);
  }

  wheel.appendChild(frag);
}

/* ---------- Sprachausgabe ---------- */
const speech = {
  supported: "speechSynthesis" in window,
  voice: null,
  unlocked: false,
  muted: false,
};

function pickGermanVoice() {
  if (!speech.supported) return;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return;
  // Bevorzuge de-DE, dann irgendeine de-Stimme
  speech.voice =
    voices.find((v) => /^de[-_]DE/i.test(v.lang)) ||
    voices.find((v) => /^de/i.test(v.lang)) ||
    null;
  updateVoiceNote();
}

function updateVoiceNote() {
  if (!speech.supported) {
    voiceNote.textContent =
      "Hinweis: Dieser Browser unterstützt keine Sprachausgabe.";
    return;
  }
  if (speech.muted) {
    voiceNote.textContent = "Stimme ist stumm.";
  } else if (!speech.unlocked) {
    voiceNote.textContent =
      "Tipp: einmal „Stimme testen“ drücken. (iPhone: Lautlos-Schalter aus, Lautstärke auf)";
  } else if (speech.voice) {
    voiceNote.textContent = "Stimme: " + speech.voice.name;
  } else {
    voiceNote.textContent =
      "Keine deutsche Stimme gefunden – es wird die Standardstimme genutzt.";
  }
}

// Safari/iOS gibt Sprachausgabe nur frei, wenn speak() das erste Mal direkt
// aus einer Nutzergeste heraus läuft. Deshalb sprechen wir die Ansage sofort
// beim Drehstart (siehe spin()) und nicht erst, wenn das Rad steht.
function speak(text) {
  if (!speech.supported || speech.muted) return;
  try {
    const synth = window.speechSynthesis;
    // evtl. pausierten Zustand (Chrome/iOS) aufheben
    synth.resume();
    if (synth.speaking || synth.pending) synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE";
    u.rate = 0.96;
    u.pitch = 1.0;
    if (speech.voice) u.voice = speech.voice;
    u.onstart = () => {
      speech.unlocked = true;
      updateVoiceNote();
    };
    synth.speak(u);
  } catch (e) {
    /* ignorieren */
  }
}

if (speech.supported) {
  pickGermanVoice();
  window.speechSynthesis.onvoiceschanged = pickGermanVoice;
}

/* ---------- Drehen ---------- */
let pointerRotation = 0; // akkumulierter Winkel (Grad)
let spinning = false;

function revealAndSpeak(part, color) {
  resultBody.textContent = part.name;
  resultColor.innerHTML = "";
  const sw = document.createElement("span");
  sw.className = "swatch";
  sw.style.background = color.css;
  const label = document.createElement("span");
  label.textContent = "auf " + color.name;
  resultColor.appendChild(sw);
  resultColor.appendChild(label);

  // Pop-Animation neu auslösen
  resultBox.classList.remove("pop");
  void resultBox.offsetWidth;
  resultBox.classList.add("pop");

  speak(part.name + " auf " + color.name);
}

function spin() {
  if (spinning) return;
  spinning = true;
  spinBtn.disabled = true;

  const partIdx = randInt(4);
  const colorIdx = randInt(4);
  const part = PARTS[partIdx];
  const color = COLORS[colorIdx];

  // Sofort ansagen + anzeigen. Bei manuellem Dreh / Timer-Start passiert das
  // innerhalb der Nutzergeste -> Sprachausgabe läuft auch in Safari/iOS.
  revealAndSpeak(part, color);

  // Sektor-Index und Ziel-Mittelwinkel
  const sectorIndex = partIdx * 4 + colorIdx;
  const mid = sectorIndex * SECTOR_DEG + SECTOR_DEG / 2;
  const jitter = (Math.random() * 2 - 1) * (SECTOR_DEG / 2 - 3); // sicher im Sektor

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const minSpins = reduceMotion ? 1 : 4;
  const target = mid + jitter;

  // Nächste absolute Rotation, immer vorwärts
  const base = pointerRotation - (pointerRotation % 360);
  let final = base + minSpins * 360 + target;
  while (final < pointerRotation + minSpins * 360) final += 360;
  pointerRotation = final;

  const dur = reduceMotion ? 0.4 : 4;
  pointer.style.setProperty("--spin-dur", dur + "s");
  pointer.classList.add("spinning");
  // im nächsten Frame setzen, damit die Transition greift
  requestAnimationFrame(() => {
    pointer.style.transform = "rotate(" + final + "deg)";
  });

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    pointer.removeEventListener("transitionend", finish);
    spinning = false;
    spinBtn.disabled = false;
  };
  pointer.addEventListener("transitionend", finish);
  // Fallback, falls transitionend ausbleibt
  setTimeout(finish, dur * 1000 + 250);
}

/* ---------- Timer ---------- */
const timer = {
  running: false,
  durationMs: 20000,
  cycleStart: 0,
  remainingOnPause: 0,
  rafId: null,
};

function setIntervalSeconds(sec) {
  timer.durationMs = sec * 1000;
  intervalOut.textContent = sec + " s";
}

function updateTimerUI(remainingMs) {
  const secs = Math.max(0, Math.ceil(remainingMs / 1000));
  countdownEl.textContent = secs;
  const ratio = Math.max(0, Math.min(1, remainingMs / timer.durationMs));
  progressBar.style.transform = "scaleX(" + ratio + ")";
}

function tick() {
  if (!timer.running) return;
  const now = Date.now();
  let remaining = timer.durationMs - (now - timer.cycleStart);
  if (remaining <= 0) {
    spin();
    // neuen Zyklus starten (Überlauf berücksichtigen)
    timer.cycleStart = now;
    remaining = timer.durationMs;
  }
  updateTimerUI(remaining);
  timer.rafId = requestAnimationFrame(tick);
}

function startTimer() {
  timer.running = true;
  timerBox.hidden = false;
  playBtn.classList.add("running");
  playIcon.textContent = "⏸";
  playLabel.textContent = "Pause";
  requestWakeLock();

  // sofortiger erster Dreh + Zyklusstart
  timer.cycleStart = Date.now();
  spin();
  updateTimerUI(timer.durationMs);
  timer.rafId = requestAnimationFrame(tick);
}

function pauseTimer() {
  timer.running = false;
  if (timer.rafId) cancelAnimationFrame(timer.rafId);
  playBtn.classList.remove("running");
  playIcon.textContent = "▶";
  playLabel.textContent = "Timer starten";
  releaseWakeLock();
}

function toggleTimer() {
  if (timer.running) pauseTimer();
  else startTimer();
}

/* ---------- Wake Lock (Bildschirm anlassen) ---------- */
let wakeLock = null;
async function requestWakeLock() {
  if (!("wakeLock" in navigator)) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
  } catch (e) {
    /* ignorieren */
  }
}
function releaseWakeLock() {
  if (wakeLock) {
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && timer.running) requestWakeLock();
});

/* ---------- Stummschaltung ---------- */
function toggleMute() {
  speech.muted = !speech.muted;
  muteBtn.setAttribute("aria-pressed", String(speech.muted));
  muteBtn.classList.toggle("muted", speech.muted);
  muteIcon.textContent = speech.muted ? "🔇" : "🔊";
  muteLabel.textContent = speech.muted ? "Stimme aus" : "Stimme an";
  if (speech.muted && speech.supported) window.speechSynthesis.cancel();
  updateVoiceNote();
}

/* ---------- Events ---------- */
spinBtn.addEventListener("click", spin);
playBtn.addEventListener("click", toggleTimer);
muteBtn.addEventListener("click", toggleMute);

// „Stimme testen“: spricht direkt aus der Geste (schaltet Safari/iOS frei).
testBtn.addEventListener("click", () => {
  if (!speech.supported) {
    voiceNote.textContent =
      "Dieser Browser unterstützt keine Sprachausgabe.";
    return;
  }
  if (speech.muted) toggleMute(); // bei Test automatisch entstummen
  pickGermanVoice();
  speak("Linke Hand auf Rot");
});

intervalEl.addEventListener("input", () => {
  setIntervalSeconds(Number(intervalEl.value));
  if (timer.running) {
    // Zyklus mit neuem Intervall neu starten
    timer.cycleStart = Date.now();
    updateTimerUI(timer.durationMs);
  }
});

/* ---------- Init ---------- */
buildWheel();
setIntervalSeconds(Number(intervalEl.value));
updateVoiceNote();

/* ---------- Service Worker ---------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
