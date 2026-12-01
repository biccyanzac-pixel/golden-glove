// All sound is made here with Web Audio: a tiny chiptune sequencer plus sound effects. No audio files.
let ac = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
let muted = false;
try { muted = localStorage.getItem('gg.muted') === '1'; } catch { /* storage may be blocked */ }

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function freq(name) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name); if (!m) return 0;
  const n = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (n - 69) / 12);
}
const seq = (s) => s.replace(/\|/g, ' ').trim().split(/\s+/);
// repeat a one-bar figure over a list of chord roots: fig uses 1 (root), 5 (fifth), 8 (octave), 3 (third, minor if root is lowercase)
function figure(roots, fig) {
  const out = [];
  for (const r of roots.trim().split(/\s+/)) {
    const m = /^([A-Ga-g])([#b]?)(\d)$/.exec(r); const minor = m[1] === m[1].toLowerCase();
    const base = NOTE[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
    for (const t of fig.trim().split(/\s+/)) {
      if (t === '.' || t === '-') { out.push(t); continue; }
      const semi = { 1: 0, 3: minor ? 3 : 4, 5: 7, 8: 12 }[t];
      out.push('#' + (base + semi));
    }
  }
  return out;
}
const tokFreq = (t) => (t[0] === '#' ? 440 * Math.pow(2, (Number(t.slice(1)) - 69) / 12) : freq(t));

// ---- the tunes (all original). 8 steps per bar. ----
const THEME = seq(`
  E5 G5 C6 - B5 G5 E5 - | D5 G5 B5 - A5 G5 D5 - | C5 E5 A5 - G5 E5 C5 - | A4 C5 F5 - E5 C5 D5 -
  E5 G5 C6 - B5 G5 E5 - | D5 G5 B5 - D6 - B5 - | C6 A5 F5 A5 B5 G5 D5 G5 | C6 - - - . . G5 .`);
const TRACKS = {
  title: {
    bpm: 96, ch: [
      { wave: 'square', vol: 0.11, notes: THEME },
      { wave: 'triangle', vol: 0.2, notes: figure('C3 G2 a2 F2 C3 G2 F2 C3', '1 . 5 . 8 . 5 .') },
      { wave: 'square', vol: 0.045, notes: figure('C4 G3 a3 F3 C4 G3 F3 C4', '1 3 5 3 1 3 5 3') },
    ],
  },
  ship: {
    bpm: 132, ch: [
      { wave: 'square', vol: 0.1, notes: seq(`
        A4 D5 D5 E5 F5 - D5 - | E5 C5 C5 E5 G5 - E5 - | F5 D5 Bb4 D5 F5 - G5 F5 | E5 - C#5 - A4 - - .
        A4 D5 D5 E5 F5 - A5 - | G5 E5 C5 E5 G5 - E5 - | F5 D5 Bb4 D5 E5 C#5 A4 C#5 | D5 - - . D5 . . .`) },
      { wave: 'triangle', vol: 0.22, notes: figure('d3 C3 Bb2 A2 d3 C3 Bb2 d3', '1 . 5 . 1 . 5 5') },
      { wave: 'square', vol: 0.04, notes: figure('d4 C4 Bb3 A3 d4 C4 Bb3 d4', '. 3 5 . . 3 5 .') },
    ],
    drums: 'k . h . s . h h',
  },
  battle: {
    bpm: 164, ch: [
      { wave: 'square', vol: 0.1, notes: seq(`
        A4 C5 E5 A5 G5 E5 C5 E5 | F5 - E5 F5 A5 - F5 C5 | E5 - G5 E5 C5 - E5 G5 | D5 - B4 D5 G5 - F5 E5
        A5 - A5 G5 E5 - C5 E5 | F5 A5 C6 A5 F5 - E5 F5 | E5 G#5 B5 G#5 E5 D5 C5 B4 | A4 - . A4 A4 - . .`) },
      { wave: 'triangle', vol: 0.24, notes: figure('a2 F2 C3 G2 a2 F2 E2 a2', '1 8 1 8 1 8 1 8') },
      { wave: 'square', vol: 0.045, notes: figure('a3 F3 C4 G3 a3 F3 E3 a3', '1 3 5 3 1 3 5 3') },
    ],
    drums: 'k h s h k k s h',
  },
  boss: {
    bpm: 178, ch: [
      { wave: 'sawtooth', vol: 0.075, notes: seq(`
        E5 - B4 E5 G5 - F#5 E5 | E5 - C5 E5 G5 - A5 G5 | F#5 - D5 F#5 A5 - G5 F#5 | F#5 D#5 B4 D#5 F#5 - B5 -
        B5 - G5 B5 E6 - D6 B5 | C6 - G5 C6 E6 - D6 C6 | D6 A5 F#5 A5 D6 - C6 A5 | B5 - A5 - F#5 D#5 B4 D#5`) },
      { wave: 'triangle', vol: 0.26, notes: figure('e2 C2 D2 B1 e2 C2 D2 B1', '1 1 8 1 1 8 1 8') },
      { wave: 'square', vol: 0.045, notes: figure('e3 C4 D4 B3 e3 C4 D4 B3', '1 5 8 5 3 5 8 5') },
    ],
    drums: 'k h s h k k s s',
  },
  shootout: {
    bpm: 120, ch: [
      { wave: 'square', vol: 0.08, notes: seq(`
        E5 . . . B4 . . . | E5 . . G5 . . F#5 . | E5 . . . B4 . . . | D5 . . F#5 . . E5 .`) },
      { wave: 'triangle', vol: 0.26, notes: figure('e2 e2 e2 D2', '1 . 1 . 1 . 1 5') },
    ],
    drums: 'k . . . s . . k',
  },
  merry: {
    bpm: 108, ch: [
      { wave: 'triangle', vol: 0.2, notes: seq(`
        G5 - E5 G5 C6 - G5 - | A5 - F5 A5 C6 - A5 - | G5 E5 C5 E5 G5 - E5 - | D5 - G5 - B5 - D6 -
        E6 - D6 C6 G5 - E5 - | F5 A5 C6 A5 F5 - A5 - | G5 B5 D6 B5 G5 F5 D5 B4 | C5 - E5 G5 C6 - - .`) },
      { wave: 'triangle', vol: 0.2, notes: figure('C3 F2 C3 G2 C3 F2 G2 C3', '1 . 5 . 8 . 5 .') },
      { wave: 'square', vol: 0.04, notes: figure('C4 F3 C4 G3 C4 F3 G3 C4', '1 3 5 8 5 3 5 3') },
    ],
    drums: 'j . j j j . j j',
  },
  party: {
    bpm: 188, ch: [
      { wave: 'square', vol: 0.1, notes: [...seq('C5 C5 C5 E5 G5 - C6 - | E6 - D6 C6 G5 - C6 -'), ...THEME, ...THEME] },
      { wave: 'triangle', vol: 0.25, notes: figure('C3 C3 C3 G2 a2 F2 C3 G2 F2 C3 C3 G2 a2 F2 C3 G2 F2 C3', '1 8 5 8 1 8 5 8') },
      { wave: 'square', vol: 0.05, notes: figure('C4 C4 C4 G3 a3 F3 C4 G3 F3 C4 C4 G3 a3 F3 C4 G3 F3 C4', '1 3 5 8 5 3 5 8') },
    ],
    drums: 'k h s h k k s j',
  },
};

function ensure() {
  if (ac) return true;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
  try {
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = 0.55; musicBus.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ac = null; return false; }
  return true;
}

function tone(bus, f, t, dur, wave = 'square', vol = 0.1, slide = 0) {
  if (!f) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = wave; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.setValueAtTime(vol * 0.7, t + Math.max(0.01, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(bus, t, dur, vol = 0.1, hp = 0, lp = 0) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = s;
  if (hp) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; node.connect(f); node = f; }
  if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; node.connect(f); node = f; }
  node.connect(g); g.connect(bus); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
function drum(kind, t) {
  if (kind === 'k') { tone(musicBus, 140, t, 0.12, 'sine', 0.5, 40); }
  else if (kind === 's') { noise(musicBus, t, 0.12, 0.22, 1200); tone(musicBus, 220, t, 0.06, 'triangle', 0.12, 120); }
  else if (kind === 'h') { noise(musicBus, t, 0.035, 0.09, 7000); }
  else if (kind === 'j') { noise(musicBus, t, 0.07, 0.1, 6000); tone(musicBus, 3200, t, 0.05, 'square', 0.012); } // sleigh bell
}

// ---- sequencer ----
let cur = null, timer = null;
function schedule() {
  if (!cur || !ac) return;
  const tr = cur.tr, stepDur = 60 / tr.bpm / 2;
  while (cur.next < ac.currentTime + 0.15) {
    const i = cur.step, t = Math.max(cur.next, ac.currentTime + 0.01);
    for (const c of tr.ch) {
      const n = c.notes[i % c.notes.length];
      if (n === '.' || n === '-') continue;
      let len = 1; while (len < 8 && c.notes[(i + len) % c.notes.length] === '-') len++;
      tone(musicBus, tokFreq(n), t, stepDur * len * 0.92, c.wave, c.vol);
    }
    if (tr.drums) { const d = cur.drums[i % cur.drums.length]; if (d !== '.') drum(d, t); }
    cur.step++; cur.next += stepDur;
  }
}

export const Sound = {
  get muted() { return muted; },
  setMuted(m) {
    muted = m; if (master) master.gain.value = m ? 0 : 1;
    try { localStorage.setItem('gg.muted', m ? '1' : '0'); } catch { /* ignore */ }
  },
  // call from a key press or tap: browsers only allow sound after one
  unlock() { if (ensure() && ac.state === 'suspended') ac.resume().catch(() => {}); if (ac && Sound.want && (!cur || cur.name !== Sound.want)) Sound.music(Sound.want); },
  want: null,
  current: () => (cur ? cur.name : null),
  music(name) {
    Sound.want = name;
    if (!ac) return;
    if (cur && cur.name === name) return;
    Sound.stop(); Sound.want = name;
    const tr = TRACKS[name]; if (!tr) return;
    cur = { name, tr, step: 0, next: ac.currentTime + 0.06, drums: tr.drums ? seq(tr.drums) : null };
    timer = setInterval(schedule, 30); schedule();
  },
  stop() { Sound.want = null; cur = null; if (timer) clearInterval(timer); timer = null; },
  sfx(name, arg = 0) {
    if (!ac || muted) return;
    const t = ac.currentTime + 0.005, b = sfxBus;
    switch (name) {
      case 'blip': tone(b, 300 + arg, t, 0.04, 'square', 0.05); break;
      case 'move': tone(b, 520, t, 0.04, 'square', 0.07); break;
      case 'ok': tone(b, 660, t, 0.05, 'square', 0.09); tone(b, 990, t + 0.05, 0.08, 'square', 0.09); break;
      case 'no': tone(b, 160, t, 0.12, 'square', 0.09); break;
      case 'hurt': tone(b, 320, t, 0.2, 'sawtooth', 0.16, 70); noise(b, t, 0.12, 0.15, 0, 1800); break;
      case 'slash': noise(b, t, 0.14, 0.2, 2500); tone(b, 900, t, 0.12, 'sawtooth', 0.08, 200); break;
      case 'perfect': [784, 988, 1175, 1568].forEach((f, i) => tone(b, f, t + i * 0.05, 0.1, 'square', 0.09)); break;
      case 'heal': [523, 659, 784, 1047].forEach((f, i) => tone(b, f, t + i * 0.07, 0.12, 'triangle', 0.16)); break;
      case 'friend': [659, 784, 988, 1319].forEach((f, i) => tone(b, f, t + i * 0.08, 0.16, 'triangle', 0.16)); break;
      case 'clear': tone(b, 880, t, 0.07, 'square', 0.08); tone(b, 1320, t + 0.07, 0.12, 'square', 0.08); break;
      case 'combo': tone(b, 700 + arg * 120, t, 0.06, 'square', 0.08); tone(b, 1050 + arg * 180, t + 0.06, 0.12, 'square', 0.08); break;
      case 'warn': tone(b, 1400, t, 0.05, 'square', 0.035); break;
      case 'kick': tone(b, 180, t, 0.1, 'sine', 0.4, 50); noise(b, t, 0.05, 0.12, 0, 900); break;
      case 'save': tone(b, 130, t, 0.25, 'square', 0.14, 60); noise(b, t, 0.18, 0.14, 0, 700); break;
      case 'goal': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(b, f, t + i * 0.06, 0.14, 'square', 0.1)); noise(b, t, 0.7, 0.07, 800, 4000); break;
      case 'whistle': tone(b, 2100, t, 0.25, 'sine', 0.14); tone(b, 2350, t, 0.25, 'sine', 0.08); break;
      case 'down': [440, 392, 330, 262, 196].forEach((f, i) => tone(b, f, t + i * 0.13, 0.2, 'triangle', 0.18)); break;
      case 'win': [523, 523, 523, 659, 784, 1047].forEach((f, i) => tone(b, f, t + i * 0.1, 0.16, 'square', 0.1)); break;
      case 'boom': noise(b, t, 0.5, 0.22, 0, 1500); tone(b, 900, t, 0.4, 'sine', 0.06, 200); break;
      case 'step': noise(b, t, 0.03, 0.03, 0, 600); break;
      default: break;
    }
  },
};
