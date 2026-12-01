// Shared bits: the canvas, drawing helpers, the dialogue box, and the run's score.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { Sound } from './audio.js';

export const W = 320, H = 240, SCALE = 3;
export const canvas = document.getElementById('game');
canvas.width = W * SCALE; canvas.height = H * SCALE;
export const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const FONT = '"Press Start 2P", "Courier New", monospace';
export function txt(s, x, y, col = '#fff', align = 'left', size = 8) {
  ctx.font = `${size}px ${FONT}`; ctx.textBaseline = 'top'; ctx.textAlign = align;
  ctx.fillStyle = col; ctx.fillText(s, Math.round(x), Math.round(y));
}
// text with a dark outline, for writing over pictures
export function txtO(s, x, y, col = '#fff', align = 'left', size = 8) {
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) txt(s, x + dx, y + dy, '#0b0b18', align, size);
  txt(s, x, y, col, align, size);
}
export function wrap(s, max) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      if (!line) line = word;
      else if ((line + ' ' + word).length <= max) line += ' ' + word;
      else { out.push(line); line = word; }
      while (line.length > max) { out.push(line.slice(0, max)); line = line.slice(max); }
    }
    out.push(line);
  }
  return out;
}
export function rectf(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
export function panel(x, y, w, h, border = '#fff', fill = '#000') { rectf(x, y, w, h, border); rectf(x + 2, y + 2, w - 4, h - 4, fill); }
export function spr(img, x, y, scale = 1, alpha = 1) {
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.drawImage(img, Math.round(x), Math.round(y), img.width * scale, img.height * scale);
  if (alpha !== 1) ctx.globalAlpha = 1;
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ---------------- dialogue ----------------
const WHO = {
  LENNY: '#f8d84a', TANGLE: '#e9cf96', SAL: '#2fc0b5', 'CHEF BRINE': '#ffffff', CLEATBEARD: '#f08a2e', '???': '#c9d0dc',
};
export const dlg = { q: [], i: 0, n: 0, then: null, active: false, blip: 0 };
export function say(lines, then) {
  dlg.q = lines.map((l) => {
    const m = /^([A-Z? ]{2,12}): (.*)$/s.exec(l);
    return m ? { who: m[1], text: m[2] } : { who: '', text: l };
  });
  dlg.i = 0; dlg.n = 0; dlg.then = then || null; dlg.active = dlg.q.length > 0;
  if (!dlg.active && then) then();
}
export function updDlg(dt) {
  const L = dlg.q[dlg.i]; if (!L) return;
  if (dlg.n < L.text.length) {
    const before = Math.floor(dlg.n);
    dlg.n += dt * 48;
    if (Math.floor(dlg.n) > before && Math.floor(dlg.n) % 3 === 0 && L.text[Math.floor(dlg.n)] !== ' ') {
      Sound.sfx('blip', { LENNY: 220, TANGLE: 420, SAL: 300, 'CHEF BRINE': 60, CLEATBEARD: -60 }[L.who] ?? 160);
    }
    if (Input.hit('ok') || Input.hit('back')) dlg.n = L.text.length;
  } else if (Input.hit('ok') || Input.hit('back')) {
    dlg.i++; dlg.n = 0;
    if (dlg.i >= dlg.q.length) { dlg.active = false; const t = dlg.then; dlg.then = null; if (t) t(); }
  }
}
export function drawDlg(x = 12, y = 170, w = 296, h = 62, t = 0) {
  const L = dlg.q[dlg.i]; if (!dlg.active || !L) return;
  panel(x, y, w, h);
  let ty = y + 9;
  if (L.who) { txt(L.who, x + 10, ty, WHO[L.who] || '#fff'); ty += 12; }
  const lines = wrap(L.text, Math.floor((w - 20) / 8));
  let left = Math.floor(dlg.n);
  for (const line of lines) {
    if (left <= 0) break;
    txt(line.slice(0, left), x + 10, ty, '#fff'); left -= line.length + 1; ty += 11;
  }
  if (dlg.n >= L.text.length && Math.floor(t * 3) % 2 === 0) { for (let k = 0; k < 4; k++) rectf(x + w - 17 + k, y + h - 12 + k, 7 - k * 2, 1, '#f8d84a'); }
}

// ---------------- the run and its score ----------------
export const PTS = { wave: 100, noHit: 200, perfect: 50, friend: 1500, beat: 500, bossFriend: 3000, bossBeat: 1000, goal: 300, shootout5: 1000, pie: 150, retry: 400, timeMax: 4000, timePerSec: 10 };
export function newRun() {
  return { waves: 0, noHit: 0, noHitCount: 0, perfects: 0, outcome: {}, goals: 0, pies: 3, retries: 0, time: 0, combo: 0, bestCombo: 0, hp: 100, maxHp: 100, creator: false };
}
export const comboMult = (combo) => Math.min(3, 1 + 0.25 * combo);
export function breakdown(r, final = false) {
  const rows = [];
  rows.push(['ATTACKS SURVIVED', `${r.waves}x${PTS.wave}`, r.waves * PTS.wave]);
  rows.push(['NO-HIT BONUSES', `x${r.noHitCount}`, r.noHit]);
  rows.push(['PERFECT STRIKES', `${r.perfects}x${PTS.perfect}`, r.perfects * PTS.perfect]);
  let fr = 0, nf = 0, bt = 0, nb = 0;
  for (const [id, o] of Object.entries(r.outcome)) {
    const boss = id === 'captain';
    if (o === 'friend') { nf++; fr += boss ? PTS.bossFriend : PTS.friend; } else { nb++; bt += boss ? PTS.bossBeat : PTS.beat; }
  }
  rows.push(['FRIENDS MADE', `${nf}`, fr]);
  rows.push(['ENEMIES BEATEN', `${nb}`, bt]);
  rows.push(['PENALTY GOALS', `${r.goals}/5`, r.goals * PTS.goal + (r.goals === 5 ? PTS.shootout5 : 0)]);
  if (final) {
    rows.push(['MINCE PIES LEFT', `${r.pies}x${PTS.pie}`, r.pies * PTS.pie]);
    rows.push(['TIME BONUS', fmtTime(r.time), Math.max(0, Math.round(PTS.timeMax - PTS.timePerSec * r.time))]);
  }
  rows.push(['RETRIES', `${r.retries}`, r.retries ? -r.retries * PTS.retry : 0]);
  const total = Math.max(0, rows.reduce((a, x) => a + x[2], 0));
  return { rows, total };
}

export function loadBest() { try { const v = Number(localStorage.getItem('gg.best')); return Number.isFinite(v) && v > 0 ? v : 0; } catch { return 0; } }
export function saveBest(v) { try { if (v > loadBest()) { localStorage.setItem('gg.best', String(v)); return true; } } catch { /* storage may be blocked */ } return false; }
export function saveCreator(v) { try { localStorage.setItem('gg.creator', String(v)); } catch { /* ignore */ } }
export function loadCreator() { try { return Number(localStorage.getItem('gg.creator')) || 0; } catch { return 0; } }
export { CONFIG };
