// Lenny and the Golden Glove: scenes and the main loop.
import { Input, bindTouch } from './input.js';
import { Sound } from './audio.js';
import { SPR, buildSprites } from './sprites.js';
import { makeWave, stepWave, stepBullet, bulletHits, bulletX, HEART_R } from './patterns.js';
import { STORY, ENEMIES } from './story.js';
import {
  W, H, canvas, ctx, txt, txtO, wrap, rectf, panel, spr, clamp, fmtTime, dlg, say, updDlg, drawDlg,
  PTS, newRun, comboMult, breakdown, loadBest, saveBest, saveCreator, loadCreator, CONFIG,
} from './core.js';

let R = newRun();          // the current run
let scene = null;          // what is on screen
let T = 0;                 // seconds since the page opened
const go = (s) => { scene = s; };
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
const dbg = { speed: 1 };

// =====================================================================================
// Backdrop: night sky, sea, the ship's deck. Shared by the overworld, shootout and endings.
// =====================================================================================
const WORLD_W = 1000;
const snow = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % W, y: (i * 53) % H, s: 8 + (i % 5) * 5, w: i * 1.7 }));
function drawSky(cam, o = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, 112);
  g.addColorStop(0, o.top || '#070b24'); g.addColorStop(1, o.bot || '#1b2a5c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 112);
  for (let i = 0; i < 44; i++) {
    const x = (((i * 73) % 331) - cam * 0.04 + 662) % 331, y = (i * 37) % 92;
    if ((Math.sin(T * 2 + i * 1.3) + 1) / 2 > 0.25) rectf(x, y, 1, 1, i % 7 === 0 ? '#ffd23e' : '#dfe6ff');
  }
  const mx = 248 - cam * 0.02;
  ctx.fillStyle = '#fff1cf'; ctx.beginPath(); ctx.arc(mx, 24, 10, 0, 7); ctx.fill();
  ctx.fillStyle = o.top || '#070b24'; ctx.beginPath(); ctx.arc(mx + 5, 21, 9, 0, 7); ctx.fill();
  // the island, getting closer
  const ix = 372 - cam * 0.2;
  ctx.fillStyle = '#0c1433'; ctx.beginPath(); ctx.moveTo(ix - 46, 97); ctx.lineTo(ix - 26, 78); ctx.lineTo(ix - 12, 84); ctx.lineTo(ix + 2, 62); ctx.lineTo(ix + 16, 80); ctx.lineTo(ix + 30, 74); ctx.lineTo(ix + 50, 97); ctx.fill();
  if (Math.floor(T * 2) % 2) rectf(ix + 1, 59, 2, 2, '#ffd23e'); else rectf(ix, 58, 4, 4, '#ffd23e');
  // sea
  rectf(0, 96, W, 26, o.sea || '#16306e');
  for (let i = 0; i < 16; i++) { const x = ((i * 47 - cam * 0.5 + Math.sin(T + i) * 4) % 340 + 340) % 340 - 10; rectf(x, 99 + (i % 4) * 5, 9, 1, '#3f67b8'); }
}
function drawDeck(cam) {
  // back rail
  rectf(0, 104, W, 3, '#5a3718');
  for (let x = -((cam) % 24); x < W; x += 24) rectf(x, 104, 3, 18, '#5a3718');
  // planks
  rectf(0, 120, W, 98, '#8a5a2b');
  for (let y = 120; y < 218; y += 14) {
    rectf(0, y, W, 1, '#5a3718');
    const off = ((y / 14) % 2) * 30;
    for (let x = -((cam + off) % 60); x < W; x += 60) rectf(x, y, 1, 14, '#6e4520');
  }
  rectf(0, 218, W, 22, '#3d2512'); rectf(0, 218, W, 2, '#5a3718');
}
function drawMast(sx) {
  rectf(sx - 3, 0, 6, 126, '#5a3718'); rectf(sx - 1, 0, 2, 126, '#7a4e26');
  rectf(sx - 36, 10, 72, 44, '#fff1cf'); rectf(sx - 36, 50, 72, 4, '#d9c79a'); rectf(sx - 38, 8, 76, 3, '#5a3718');
  for (let i = 0; i < 3; i++) rectf(sx - 30 + i * 24, 14, 1, 36, '#eadfbb');
}
function drawLights(cam) {
  const cols = ['#e04848', '#3fae5a', '#ffd23e', '#3b7dd8', '#f29ac0'];
  for (let wx = 20; wx < WORLD_W; wx += 13) {
    const sx = wx - cam; if (sx < -4 || sx > W + 4) continue;
    const y = 66 + Math.sin(wx / 54) * 7;
    const i = Math.floor(wx / 13), on = (Math.floor(T * 3) + i) % 3 !== 0;
    rectf(sx, y - 2, 1, 2, '#22243a'); rectf(sx - 1, y, 3, 3, on ? cols[i % 5] : '#3a3d55');
  }
}
function drawSnow() {
  for (const p of snow) {
    const y = (p.y + T * p.s) % H, x = (p.x + Math.sin(T + p.w) * 6 + W) % W;
    rectf(x, y, p.s > 20 ? 2 : 1, p.s > 20 ? 2 : 1, '#ffffff');
  }
}
const PROPS = {
  rope(sx, y) { ctx.fillStyle = '#b89455'; ctx.beginPath(); ctx.ellipse(sx, y, 11, 5, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#e9cf96'; ctx.beginPath(); ctx.ellipse(sx, y - 2, 9, 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.ellipse(sx, y - 2, 4, 2, 0, 0, 7); ctx.fill(); },
  snowman(sx, y) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx, y - 9, 9, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(sx, y - 22, 6, 0, 7); ctx.fill();
    rectf(sx - 7, y - 29, 14, 2, '#1a1423'); rectf(sx - 4, y - 34, 8, 6, '#1a1423'); rectf(sx - 2, y - 24, 1, 1, '#1a1423'); rectf(sx + 2, y - 24, 1, 1, '#1a1423');
    rectf(sx, y - 22, 4, 1, '#f08a2e'); rectf(sx + 8, y - 14, 5, 1, '#5a3718'); rectf(sx + 12, y - 16, 1, 3, '#f08a2e');
  },
  barrels(sx, y) { for (const [dx, dy] of [[-9, 0], [8, 0], [0, -15]]) { rectf(sx + dx - 7, y + dy - 15, 14, 15, '#8a5a2b'); rectf(sx + dx - 7, y + dy - 12, 14, 2, '#5c6475'); rectf(sx + dx - 7, y + dy - 5, 14, 2, '#5c6475'); rectf(sx + dx - 7, y + dy - 15, 14, 1, '#5a3718'); } rectf(sx - 3, y - 33, 6, 4, '#f08a2e'); },
  tree(sx, y) {
    rectf(sx - 2, y - 6, 4, 6, '#5a3718');
    for (let i = 0; i < 4; i++) { const w = 26 - i * 6; ctx.fillStyle = i % 2 ? '#3fae5a' : '#1f6e3a'; ctx.beginPath(); ctx.moveTo(sx - w / 2, y - 6 - i * 9); ctx.lineTo(sx + w / 2, y - 6 - i * 9); ctx.lineTo(sx, y - 20 - i * 9); ctx.fill(); }
    const cols = ['#e04848', '#ffd23e', '#3b7dd8', '#f29ac0'];
    for (let i = 0; i < 9; i++) { const on = (Math.floor(T * 4) + i) % 3; rectf(sx - 8 + ((i * 7) % 17), y - 10 - ((i * 5) % 30), 2, 2, on ? cols[i % 4] : '#fff'); }
    rectf(sx - 1, y - 51, 3, 3, '#ffd23e'); rectf(sx - 2, y - 50, 5, 1, '#ffd23e');
  },
  goal(sx, y) {
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(sx - 36 + i * 9 + 0.5, y - 44); ctx.lineTo(sx - 36 + i * 9 + 0.5, y); ctx.stroke(); }
    for (let j = 0; j <= 5; j++) { ctx.beginPath(); ctx.moveTo(sx - 36, y - 44 + j * 9 + 0.5); ctx.lineTo(sx + 36, y - 44 + j * 9 + 0.5); ctx.stroke(); }
    rectf(sx - 38, y - 46, 3, 46, '#fff'); rectf(sx + 35, y - 46, 3, 46, '#fff'); rectf(sx - 38, y - 46, 76, 3, '#fff');
  },
  wheel(sx, y) { ctx.strokeStyle = '#5a3718'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, y - 16, 9, 0, 7); ctx.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + T * 0.3; ctx.beginPath(); ctx.moveTo(sx - Math.cos(a) * 12, y - 16 - Math.sin(a) * 12); ctx.lineTo(sx + Math.cos(a) * 12, y - 16 + Math.sin(a) * 12); ctx.stroke(); } rectf(sx - 2, y - 8, 4, 8, '#5a3718'); },
};
// stand a character on the deck with its feet at (sx, y)
function stand(img, sx, y, scale = 1) { spr(img, sx - (img.width * scale) / 2, y - img.height * scale, scale); }
function heartIcon(x, y) { spr(SPR.heart, x, y, 1); }

function hud() {
  const { total } = breakdown(R);
  txtO(`SCORE ${String(total).padStart(5, '0')}`, 6, 5, '#fff');
  if (R.combo > 0) txtO(`COMBO x${comboMult(R.combo).toFixed(2)}`, 160, 5, '#ffd23e', 'center');
  txtO(fmtTime(R.time), 314, 5, '#c9d0dc', 'right');
}

// =====================================================================================
// Title
// =====================================================================================
function Title() {
  const S = { name: 'title', creatorMsg: 0 };
  Sound.music('title');
  S.update = (dt) => {
    S.creatorMsg -= dt;
    if (CONFIG.CREATOR_MODE && Input.typed.join('').endsWith('jacob')) { Input.typed.length = 0; S.creator = !S.creator; S.creatorMsg = 2; Sound.sfx('perfect'); }
    if (Input.hit('ok')) { Sound.sfx('ok'); R = newRun(); R.creator = !!S.creator; go(Intro()); }
  };
  S.draw = () => {
    drawSky(T * 6 % 400); drawDeck(T * 20); drawSnow();
    txtO(`A CHRISTMAS ADVENTURE FOR ${CONFIG.HERO.toUpperCase()}`, 160, 10, '#f29ac0', 'center');
    txtO(`${CONFIG.HERO_SHORT.toUpperCase()} AND THE`, 160, 30, '#fff', 'center', 16);
    txtO('GOLDEN GLOVE', 160, 52, '#ffd23e', 'center', 24);
    const bob = Math.round(Math.sin(T * 3) * 2);
    stand(SPR.hero.down[Math.floor(T * 4) % 4], 132, 150, 3);
    spr(SPR.tangle, 168, 108 + bob, 2);
    spr(SPR.gloveGold, 204, 100 - bob, 2);
    if (Math.floor(T * 2) % 2) txtO(Input.touchSeen ? 'TAP TO START' : 'PRESS Z OR TAP TO START', 160, 160, '#fff', 'center');
    const best = loadBest();
    txtO(`YOUR BEST: ${best || '-'}`, 160, 180, '#3fae5a', 'center');
    txtO(`${CONFIG.FROM.toUpperCase()}'S HIGH SCORE: ${CONFIG.CREATOR_SCORE ?? '???'}`, 160, 194, '#ffd23e', 'center');
    txtO(Input.touchSeen ? 'STICK: MOVE   A: OK   B: SLOW/BACK' : 'ARROWS: MOVE  Z: OK  X: SLOW  M: MUTE', 160, 224, '#c9d0dc', 'center');
    if (S.creator) txtO('CREATOR MODE', 160, 208, '#e04848', 'center');
  };
  return S;
}

function Intro() {
  const S = { name: 'intro', t: 0 };
  Sound.music('ship');
  const lines = ['Christmas Eve.', '', 'Somewhere on the', 'Snowflake Sea...'];
  S.update = (dt) => { S.t += dt; if (S.t > 4.2 || (S.t > 0.4 && Input.hit('ok'))) go(World()); };
  S.draw = () => { rectf(0, 0, W, H, '#000'); drawSnow(); lines.forEach((l, i) => { const n = Math.floor(S.t * 18) - i * 10; if (n > 0) txt(l.slice(0, n), 160, 92 + i * 14, '#fff', 'center'); }); };
  return S;
}

// =====================================================================================
// Overworld: walk along the deck
// =====================================================================================
const GATES = [
  { id: 'tangle', x: 150 }, { id: 'sal', x: 345 }, { id: 'chef', x: 565 }, { id: 'captain', x: 835 },
];
const NPC_AT = { sal: [386, 164], chef: [606, 164], captain: [878, 166] };
const LOOKS = [{ id: 'snowman', x: 252, y: 134 }, { id: 'barrels', x: 470, y: 136 }, { id: 'tree', x: 722, y: 138 }, { id: 'wheel', x: 795, y: 132 }];

function World(state) {
  const S = state || { name: 'world', px: 40, py: 168, dir: 'right', walk: 0, tangle: false, tx: 0, ty: 0, done: {}, started: false, hintT: 6 };
  Sound.music('ship');
  const camOf = () => clamp(S.px - 150, 0, WORLD_W - W);
  const nextGate = () => GATES.find((g) => !S.done[g.id]);
  function trigger(g) {
    S.done[g.id] = 'pending';
    if (g.id === 'tangle') { say(STORY.tangle, () => { S.done.tangle = 'joined'; S.tangle = true; S.tx = S.px - 16; S.ty = S.py; Sound.sfx('friend'); }); return; }
    const E = ENEMIES[g.id];
    Sound.sfx('no');
    S.alert = 0.7; S.alertId = g.id;
    S.after = () => go(Battle(g.id, (kind) => {
      S.done[g.id] = kind; S.px += 6;
      if (g.id === 'captain') { go(Results()); return; }
      go(World(S));
    }));
    void E;
  }
  S.update = (dt) => {
    if (!S.started) { S.started = true; say(STORY.wake); }
    if (dlg.active) { updDlg(dt); return; }
    if (S.alert > 0) { S.alert -= dt; if (S.alert <= 0) { const f = S.after; S.after = null; f(); } return; }
    S.hintT -= dt;
    const mv = Input.move(), sp = 74;
    if (mv.x || mv.y) {
      S.px = clamp(S.px + mv.x * sp * dt, 16, WORLD_W - 60); S.py = clamp(S.py + mv.y * sp * dt, 132, 210);
      S.dir = Math.abs(mv.x) >= Math.abs(mv.y) ? (mv.x > 0 ? 'right' : 'left') : (mv.y > 0 ? 'down' : 'up');
      const before = Math.floor(S.walk * 7); S.walk += dt; if (Math.floor(S.walk * 7) !== before && Math.floor(S.walk * 7) % 2 === 0) Sound.sfx('step');
    } else S.walk = 0;
    if (S.tangle) { const dx = S.px - 15 * (S.dir === 'left' ? -1 : 1) - S.tx, dy = S.py - 2 - S.ty; S.tx += dx * Math.min(1, dt * 5); S.ty += dy * Math.min(1, dt * 5); }
    const g = nextGate();
    if (g && S.px >= g.x) { S.px = g.x; trigger(g); return; }
    if (Input.hit('ok')) { const l = LOOKS.find((o) => Math.abs(o.x - S.px) < 20 && S.py < 156); if (l) say(STORY.look[l.id]); }
  };
  S.draw = () => {
    const cam = camOf();
    drawSky(cam); drawLights(cam);
    for (const mx of [300, 650]) drawMast(mx - cam);
    drawDeck(cam);
    if (!S.tangle) PROPS.rope(176 - cam, 150);
    PROPS.snowman(252 - cam, 134); PROPS.barrels(470 - cam, 134); PROPS.tree(722 - cam, 136); PROPS.wheel(795 - cam, 130); PROPS.goal(930 - cam, 140);
    // everyone on deck, sorted by how far "down" they are
    const list = [];
    for (const [id, [x, y]] of Object.entries(NPC_AT)) {
      const st = S.done[id], moved = st === 'friend' || st === 'beat';
      list.push({ y: moved ? 134 : y, f: () => {
        const yy = moved ? 134 : y, xx = moved ? x + 22 : x, img = SPR[ENEMIES[id].sprite];
        stand(img, xx - cam, yy + (st === 'friend' ? Math.round(Math.abs(Math.sin(T * 4 + x)) * -2) : 0));
        if (st === 'friend') heartIcon(xx - cam - 4, yy - img.height - 11 + Math.round(Math.sin(T * 3)));
        if (st === 'beat') txtO('zZ', xx - cam - 6, yy - img.height - 10, '#c9d0dc');
        if (S.alert > 0 && S.alertId === id) txtO('!', xx - cam - 3, yy - img.height - 12, '#e04848');
      } });
    }
    if (S.tangle) list.push({ y: S.ty, f: () => spr(SPR.tangle, S.tx - cam - 6, S.ty - 16 + Math.round(Math.sin(T * 5) * 2)) });
    else if (S.done.tangle === 'pending') list.push({ y: 150, f: () => spr(SPR.tangle, 170 - cam, 134 + Math.round(Math.sin(T * 5) * 2)) });
    list.push({ y: S.py, f: () => { const fr = S.walk ? 1 + Math.floor(S.walk * 7) % 4 : 0; stand(SPR.hero[S.dir][fr % 4], S.px - cam, S.py); } });
    list.sort((a, b) => a.y - b.y).forEach((e) => e.f());
    drawSnow();
    if (S.done.tangle === 'joined') hud();
    const near = !dlg.active && LOOKS.find((o) => Math.abs(o.x - S.px) < 20 && S.py < 156);
    if (near) txtO(Input.touchSeen ? 'A: LOOK' : 'Z: LOOK', near.x - cam, near.y - 62, '#ffd23e', 'center');
    if (S.hintT > 0 && !dlg.active) txtO(Input.touchSeen ? 'USE THE STICK TO WALK RIGHT' : 'ARROW KEYS: WALK RIGHT  >', 160, 226, '#fff', 'center');
    drawDlg(12, 170, 296, 64, T);
  };
  return S;
}

// =====================================================================================
// Battle
// =====================================================================================
const MENU = ['ATTACK', 'TALK', 'ITEM', 'BEFRIEND'];
const MENU_BOX = { x: 16, y: 92, w: 288, h: 96 };

function drawBullet(b, box) {
  const x = bulletX(b), y = b.y;
  if (b.kind === 'r') {
    if (b.beam) {
      if (b.delay > 0) {
        const blink = Math.floor(T * 10) % 2;
        rectf(b.x, b.y, b.w, b.h, blink ? 'rgba(224,72,72,.42)' : 'rgba(224,72,72,.22)');
        txt('!', b.x + b.w / 2, b.y + b.h / 2 - 4, '#ff8a8a', 'center');
      } else {
        rectf(b.x, b.y, b.w, b.h, '#fff');
        if (b.look === 'glove') { for (let yy = b.y + 4; yy < b.y + b.h - 20; yy += 26) spr(SPR.glove, b.x + b.w / 2 - 6, yy, 1); } else rectf(b.x + 2, b.y + 2, b.w - 4, b.h - 4, '#c9d0dc');
      }
    } else {
      rectf(b.x, b.y, b.w, b.h, '#c9d0dc');
      for (let yy = b.y; yy < b.y + b.h; yy += 4) rectf(b.x, yy, b.w, 2, '#7fb2ff');
      rectf(b.x + 3, b.y, 2, b.h, '#fff');
    }
    return;
  }
  if (b.delay > 0) {
    if (b.mark && Math.floor(T * 12) % 2) {
      const mx = clamp(x, box.x + 5, box.x + box.w - 5), my = clamp(y, box.y + 5, box.y + box.h - 5);
      ctx.fillStyle = '#ff5a5a'; ctx.beginPath(); ctx.moveTo(mx - 4, my - 4); ctx.lineTo(mx + 4, my - 4); ctx.lineTo(mx + 4, my + 4); ctx.lineTo(mx - 4, my + 4); ctx.fill();
      txt('!', mx + 1, my - 4, '#fff', 'center');
    }
    return;
  }
  const r = b.r;
  switch (b.look) {
    case 'bubble': ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r - 0.5, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(159,216,255,.25)'; ctx.fill(); rectf(x - r / 2, y - r / 2, 2, 2, '#fff'); break;
    case 'drop': ctx.fillStyle = '#6fb6ff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x, y - r * 2.4); ctx.lineTo(x + r, y); ctx.fill(); rectf(x - 1, y - 1, 1, 1, '#fff'); break;
    case 'bone': { ctx.save(); ctx.translate(x, y); ctx.rotate(b.age * 9); ctx.fillStyle = '#fff'; ctx.fillRect(-5, -1, 10, 2); ctx.fillRect(-6, -3, 2, 6); ctx.fillRect(4, -3, 2, 6); ctx.restore(); break; }
    case 'pepper': ctx.fillStyle = '#f08a2e'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); rectf(x - 1, y - 1, 2, 2, '#ffd23e'); break;
    case 'meatball': ctx.fillStyle = '#b5683a'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); rectf(x - 2, y - 2, 2, 2, '#e9a36b'); break;
    case 'ball': case 'gold': {
      if (b.small) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); rectf(x - 1, y - 1, 2, 2, '#1a1423'); break; }
      const img = b.look === 'gold' ? SPR.ballGold : SPR.ball, s = (r * 2) / 8;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.round(b.age * 8) * Math.PI / 4 * Math.sign(b.vx || 1)); ctx.drawImage(img, -r, -r, 8 * s, 8 * s); ctx.restore(); break;
    }
    default: ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
}

function Battle(id, onEnd) {
  const E = ENEMIES[id], img = SPR[E.sprite], boss = id === 'captain';
  const B = { name: 'battle', id, st: 'intro', turn: 0, ehp: E.hp, ehpShow: E.hp, friend: 0, friendShow: 0, sel: 0, tsel: 0, eshake: 0, shake: 0, inv: 0, wave: null, aim: null, pop: null, tries: 0, hx: 160, hy: 150, box: { ...MENU_BOX }, snap: JSON.stringify(R), timer: 0, hintT: 0 };
  const mood = () => E.moods[B.turn % E.moods.length];
  function begin(first) {
    R.maxHp = 100 + Math.min(45, 15 * B.tries); R.hp = R.maxHp;
    Object.assign(B, { st: 'intro', turn: 0, ehp: E.hp, friend: 0, sel: 0, wave: null, inv: 0 });
    Sound.music(E.music);
    say(first ? E.intro : [`TANGLE: Don't give up, ${CONFIG.HERO_SHORT}! I tied an extra knot round your heart: +15 HP!`], () => { B.st = 'menu'; });
  }
  begin(true);

  function startWave() { B.wave = makeWave(id, B.turn); B.hx = B.wave.heart.x; B.hy = B.wave.heart.y; B.st = 'wave'; B.inv = 0; B.hintT = 3.2; }
  function finish(kind) {
    B.st = 'won';
    if (boss) { Sound.sfx('whistle'); say(kind === 'friend' ? E.friendToShootout : E.beatToShootout, () => go(Shootout(kind, onEnd))); return; }
    R.outcome[id] = kind; Sound.stop(); Sound.sfx(kind === 'friend' ? 'friend' : 'win');
    say(kind === 'friend' ? E.friend : E.beat, () => onEnd(kind));
  }
  function choose() {
    Sound.sfx('ok');
    if (B.sel === 0) { B.st = 'aim'; B.aim = { p: 0, dir: 1 }; }
    else if (B.sel === 1) { B.st = 'talk'; B.tsel = 0; }
    else if (B.sel === 2) {
      if (R.pies > 0) { R.pies--; R.hp = Math.min(R.maxHp, R.hp + 40); Sound.sfx('heal'); say([`* You ate a mince pie. Yum! +40 HP. (${R.pies} left)`], startWave); }
      else { Sound.sfx('no'); say([`* No mince pies left!`]); }
    } else if (B.friend >= 100) finish('friend');
    else { Sound.sfx('no'); say([`* ${E.name} isn't ready to be friends yet. TALK first, and read the clue!`]); }
  }
  function strike(acc) {
    const dmg = Math.round(E.atk * (0.35 + 0.65 * acc)), perfect = acc > 0.88;
    B.ehp = Math.max(0, B.ehp - dmg); B.eshake = 0.45; B.pop = { l1: perfect ? 'PERFECT!' : acc > 0.5 ? 'GOOD HIT' : 'WEAK HIT', l2: `-${dmg}`, col: perfect ? '#ffd23e' : '#fff' };
    if (perfect) { R.perfects++; Sound.sfx('perfect'); } Sound.sfx('slash');
    B.st = 'aimed'; B.timer = 0.9;
  }
  function talk() {
    const right = B.tsel === mood().right, gain = right ? E.gain : Math.ceil(E.gain / 3);
    B.friend = Math.min(100, B.friend + gain);
    Sound.sfx(right ? 'friend' : 'no');
    const lines = [right ? E.replies[B.tsel] : E.wrong, `* Friendship +${gain}%${right ? '!' : '. (Read the clue next time!)'}`];
    if (B.friend >= 100) { lines.push(`TANGLE: ${E.name === 'SAL' ? 'She' : 'He'} likes you! Choose BEFRIEND now!`); B.sel = 3; say(lines, () => { B.turn++; B.st = 'menu'; }); }
    else say(lines, startWave);
  }
  function hit() {
    R.hp -= E.dmg; B.wave.hits++; R.combo = 0; B.inv = 1.2; B.shake = 0.3; Sound.sfx('hurt');
    if (R.hp <= 0) { R.hp = 0; B.st = 'dead'; B.timer = 0; Sound.stop(); Sound.sfx('down'); }
  }
  function endWave() {
    const w = B.wave; w.bullets = []; R.waves++;
    if (w.hits === 0) {
      const mult = comboMult(R.combo), bonus = Math.round(PTS.noHit * mult);
      R.noHit += bonus; R.noHitCount++; R.combo++; R.bestCombo = Math.max(R.bestCombo, R.combo);
      B.pop = { l1: 'NO HIT!', l2: `+${PTS.wave + bonus}  (x${mult.toFixed(2)})`, col: '#ffd23e' }; Sound.sfx('combo', Math.min(6, R.combo));
    } else { B.pop = { l1: 'SURVIVED', l2: `+${PTS.wave}`, col: '#fff' }; Sound.sfx('clear'); }
    B.st = 'tally'; B.timer = 1.15;
  }
  function retry() {
    const time = R.time, retries = R.retries + 1, creator = R.creator;
    for (const k of Object.keys(R)) delete R[k];
    Object.assign(R, JSON.parse(B.snap), { time, retries, creator });
    B.tries++; begin(false);
  }

  B.update = (dt) => {
    B.ehpShow += (B.ehp - B.ehpShow) * Math.min(1, dt * 8); B.friendShow += (B.friend - B.friendShow) * Math.min(1, dt * 8);
    B.eshake = Math.max(0, B.eshake - dt); B.shake = Math.max(0, B.shake - dt);
    const tg = (B.st === 'wave' || B.st === 'tally') ? B.wave.box : MENU_BOX, k = Math.min(1, dt * 14);
    for (const f of ['x', 'y', 'w', 'h']) B.box[f] += (tg[f] - B.box[f]) * k;
    if (dlg.active) { updDlg(dt); return; }
    switch (B.st) {
      case 'menu':
        R.time += dt;
        if (Input.hit('left')) { B.sel = (B.sel + 3) % 4; Sound.sfx('move'); }
        if (Input.hit('right')) { B.sel = (B.sel + 1) % 4; Sound.sfx('move'); }
        if (Input.hit('ok')) choose();
        break;
      case 'talk':
        R.time += dt;
        if (Input.hit('up')) { B.tsel = (B.tsel + 2) % 3; Sound.sfx('move'); }
        if (Input.hit('down')) { B.tsel = (B.tsel + 1) % 3; Sound.sfx('move'); }
        if (Input.hit('back')) { B.st = 'menu'; Sound.sfx('move'); } else if (Input.hit('ok')) talk();
        break;
      case 'aim': {
        R.time += dt; const a = B.aim;
        a.p += a.dir * dt / (boss ? 0.62 : 0.8);
        if (a.p >= 1) { a.p = 1; a.dir = -1; }
        if (Input.hit('ok')) strike(1 - Math.abs(a.p - 0.5) * 2);
        else if (a.p <= 0 && a.dir < 0) strike(0);
        break;
      }
      case 'aimed':
        B.timer -= dt;
        if (B.timer <= 0) { B.pop = null; if (B.ehp <= 0) finish('beat'); else say([E.hurt[B.turn % E.hurt.length]], startWave); }
        break;
      case 'wave': {
        R.time += dt; B.hintT -= dt; const w = B.wave, mv = Input.move(), sp = Input.held('back') ? 40 : 86;
        B.hx = clamp(B.hx + mv.x * sp * dt, w.box.x + 5, w.box.x + w.box.w - 5); B.hy = clamp(B.hy + mv.y * sp * dt, w.box.y + 5, w.box.y + w.box.h - 5);
        w.heart.x = B.hx; w.heart.y = B.hy;
        stepWave(w, dt);
        if (B.inv > 0) B.inv -= dt;
        else if (w.bullets.some((b) => bulletHits(b, B.hx, B.hy))) hit();
        if (B.st === 'wave' && w.t >= w.dur) endWave();
        break;
      }
      case 'tally': B.timer -= dt; if (B.timer <= 0) { B.pop = null; B.turn++; B.st = 'menu'; } break;
      case 'dead': B.timer += dt; if (B.timer > 1 && Input.hit('ok')) { Sound.sfx('ok'); retry(); } break;
      default: break;
    }
  };

  B.draw = () => {
    rectf(0, 0, W, H, '#05060f');
    for (let i = 0; i < 30; i++) rectf((i * 89) % W, (i * 41) % 90, 1, 1, (Math.sin(T * 2 + i) > 0) ? '#2b3566' : '#151a38');
    ctx.save();
    if (B.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * 6), Math.round((Math.random() - 0.5) * 6));
    hud();
    // enemy
    const sc = 3, ex = 160 - (img.width * sc) / 2 + (B.eshake > 0 ? Math.round(Math.sin(T * 70) * 4) : 0), ey = 88 - img.height * sc + Math.round(Math.sin(T * 2.2) * 1.5);
    const gone = B.st === 'won' && !boss && R.outcome[id] === 'beat';
    spr(img, ex, ey, sc, gone ? 0.35 : 1);
    if (B.friend >= 100) for (let i = 0; i < 3; i++) heartIcon(118 + i * 38, 24 + Math.round(Math.sin(T * 3 + i * 2) * 5) - (T * 14 + i * 9) % 14);
    txt(E.name, 12, 22, '#fff');
    txt('HP', 12, 35, '#c9d0dc'); rectf(32, 35, 62, 7, '#3a1420'); rectf(32, 35, 62 * clamp(B.ehpShow / E.hp, 0, 1), 7, '#e04848');
    heartIcon(13, 46); rectf(32, 47, 62, 7, '#33203a'); rectf(32, 47, 62 * clamp(B.friendShow / 100, 0, 1), 7, B.friend >= 100 ? '#ffd23e' : '#f29ac0');
    spr(SPR.tangle, 258, 44 + Math.round(Math.sin(T * 4) * 2), 2);
    // the box
    const bx = B.box;
    panel(bx.x - 3, bx.y - 3, bx.w + 6, bx.h + 6);
    if (dlg.active) drawDlg(MENU_BOX.x - 3, MENU_BOX.y - 3, MENU_BOX.w + 6, MENU_BOX.h + 6, T);
    else if (B.st === 'menu') {
      const m = mood(); let y = MENU_BOX.y + 8;
      const text = B.friend >= 100 ? `* ${E.name} is smiling at you. BEFRIEND is ready!` : `* ${m.text}`;
      for (const l of wrap(text, 33)) { txt(l, MENU_BOX.x + 8, y, '#fff'); y += 11; }
      if (B.friend < 100) { y += 6; txt('TANGLE:', MENU_BOX.x + 8, y, '#e9cf96'); y += 11; for (const l of wrap(m.hint, 33)) { txt(l, MENU_BOX.x + 8, y, '#e9cf96'); y += 11; } }
    } else if (B.st === 'talk') {
      txt('WHAT WILL YOU DO?', MENU_BOX.x + 8, MENU_BOX.y + 8, '#c9d0dc');
      E.topics.forEach((tp, i) => { const y = MENU_BOX.y + 28 + i * 16; if (i === B.tsel) heartIcon(MENU_BOX.x + 10, y - 1); txt(tp, MENU_BOX.x + 26, y, i === B.tsel ? '#ffd23e' : '#fff'); });
      txt(Input.touchSeen ? 'B: BACK' : 'X: BACK', MENU_BOX.x + MENU_BOX.w - 8, MENU_BOX.y + MENU_BOX.h - 14, '#5c6475', 'right');
    } else if (B.st === 'aim' || B.st === 'aimed') {
      const x0 = 44, w = 232, y = 128;
      txt(Input.touchSeen ? 'TAP A IN THE MIDDLE!' : 'PRESS Z IN THE MIDDLE!', 160, 104, '#c9d0dc', 'center');
      rectf(x0, y, w, 18, '#22243a'); rectf(x0 + w * 0.25, y, w * 0.5, 18, '#27498f'); rectf(x0 + w * 0.44, y, w * 0.12, 18, '#ffd23e');
      if (B.aim) rectf(x0 + w * B.aim.p - 2, y - 5, 4, 28, '#fff');
    } else if (B.wave && (B.st === 'wave' || B.st === 'dead')) {
      const w = B.wave;
      ctx.save(); ctx.beginPath(); ctx.rect(bx.x, bx.y, bx.w, bx.h); ctx.clip();
      if (w.emitter) { ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(w.emitter.x, w.emitter.y, 6 + Math.sin(T * 10), 0, 7); ctx.fill(); ctx.fillStyle = '#1a1423'; ctx.beginPath(); ctx.arc(w.emitter.x, w.emitter.y, 3, 0, 7); ctx.fill(); }
      for (const b of w.bullets) drawBullet(b, w.box);
      ctx.restore();
      if (B.st === 'wave' && !(B.inv > 0 && Math.floor(T * 14) % 2)) spr(SPR.heart, B.hx - 4.5, B.hy - 4.5);
      if (B.st === 'wave' && Input.held('back')) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(B.hx, B.hy, HEART_R, 0, 7); ctx.stroke(); }
      if (B.st === 'wave' && w.t < 1.6) txtO(w.name.toUpperCase() + (w.level ? ' +' : ''), 160, bx.y - 13, '#ffd23e', 'center');
      // time left
      rectf(bx.x, bx.y + bx.h + 4, bx.w, 2, '#22243a'); rectf(bx.x, bx.y + bx.h + 4, bx.w * clamp(1 - w.t / w.dur, 0, 1), 2, '#3fae5a');
    }
    if (B.pop && !dlg.active) { txtO(B.pop.l1, 160, 126, B.pop.col, 'center', 16); txtO(B.pop.l2, 160, 150, '#fff', 'center'); }
    if (B.st === 'wave' && B.hintT > 0 && B.turn < (ENEMIES[id].moods.length + 3) && E.hints[B.wave.name]) {
      if (B.wave.t >= 1.6) txtO(E.hints[B.wave.name], 160, B.box.y - 13, '#e9cf96', 'center');
    }
    // hero line
    txt(CONFIG.HERO_SHORT.toUpperCase(), 14, 195, '#fff');
    txt('HP', 70, 195, '#c9d0dc'); rectf(90, 195, 70, 7, '#3a1420'); rectf(90, 195, 70 * clamp(R.hp / R.maxHp, 0, 1), 7, R.hp / R.maxHp > 0.3 ? '#ffd23e' : '#e04848');
    txt(`${Math.ceil(R.hp)}/${R.maxHp}`, 166, 195, '#fff');
    spr(SPR.pie, 262, 194); txt(`x${R.pies}`, 276, 195, '#fff');
    // menu
    MENU.forEach((m, i) => {
      const x = 12 + i * 75, on = B.st === 'menu' && !dlg.active && B.sel === i, ready = i === 3 && B.friend >= 100;
      const col = on ? '#ffd23e' : ready ? '#f29ac0' : (B.st === 'menu' ? '#f08a2e' : '#5c3a1c');
      panel(x, 208, 71, 24, col);
      txt(m, x + 36, 216, col, 'center');
    });
    ctx.restore();
    if (B.st === 'dead') {
      rectf(0, 0, W, H, `rgba(5,6,15,${Math.min(0.86, B.timer)})`);
      spr(SPR.heartHit, 151, 70, 2, 1);
      txtO('OH NO!', 160, 104, '#e04848', 'center', 16);
      txtO(`TANGLE: You can do it, ${CONFIG.HERO_SHORT}!`, 160, 134, '#e9cf96', 'center');
      if (B.timer > 1) { txtO(Input.touchSeen ? 'TAP A TO TRY THIS FIGHT AGAIN' : 'PRESS Z TO TRY THIS FIGHT AGAIN', 160, 162, '#fff', 'center'); txtO(`(-${PTS.retry} POINTS, +15 HP)`, 160, 176, '#c9d0dc', 'center'); }
    }
  };
  return B;
}

// =====================================================================================
// Penalty shootout
// =====================================================================================
function Shootout(kind, onEnd) {
  const S = { name: 'shootout', shot: 0, goals: 0, marks: [], st: 'ready', t: 0, timer: 1.2, kx: 160, ball: null, msg: '', clock: 0 };
  Sound.music('shootout');
  const GOAL = { x0: 62, x1: 258, top: 44, y: 124 };
  const keeperPath = (i, t) => 160 + 68 * Math.sin((1.5 + 0.32 * i) * t + i * 1.9) + 20 * Math.sin((4.1 + 0.5 * i) * t);
  const aimAt = (i, t) => ({ x: 160 + 86 * Math.sin((2.2 + 0.45 * i) * t + 1 + i), y: 84 + 26 * Math.sin((3.1 + 0.4 * i) * t) });
  const diveSpeed = (i) => (i < 2 ? 0 : 60 + 25 * i);
  const FLY = 0.42, CLOCK = 8;
  S.reach = 21;
  S.keeperAt = (t) => keeperPath(S.shot, t);
  S.aimAt = () => aimAt(S.shot, S.t); S.diveSpeed = () => diveSpeed(S.shot); S.fly = FLY;
  function done() {
    if (S.goals >= 3) {
      R.goals = S.goals; R.outcome.captain = kind; Sound.stop(); Sound.sfx('win');
      say(ENEMIES.captain[kind], () => onEnd(kind));
    } else {
      R.retries++; Sound.sfx('down');
      say([`CLEATBEARD: Har har! Only ${S.goals}! Nobody beats these gloves!`, `TANGLE: Again, ${CONFIG.HERO_SHORT}! Wait until the target is FAR from him, then shoot.`], () => go(Shootout(kind, onEnd)));
    }
  }
  S.update = (dt) => {
    if (dlg.active) { updDlg(dt); return; }
    if (S.st === 'ready') { S.timer -= dt; S.kx += (160 - S.kx) * Math.min(1, dt * 6); if (S.timer <= 0) { S.st = 'aim'; S.t = 0; S.clock = CLOCK; Sound.sfx('whistle'); } return; }
    if (S.st === 'aim') {
      R.time += dt; S.t += dt; S.clock -= dt; S.kx = keeperPath(S.shot, S.t);
      if (Input.hit('ok') && S.t > 0.25) { const a = aimAt(S.shot, S.t); S.ball = { tx: a.x, ty: a.y, p: 0 }; S.st = 'fly'; Sound.sfx('kick'); }
      else if (S.clock <= 0) { S.msg = 'TOO SLOW!'; S.marks.push(0); S.st = 'result'; S.timer = 1.3; Sound.sfx('no'); }
      return;
    }
    if (S.st === 'fly') {
      R.time += dt; const b = S.ball; b.p += dt / FLY;
      const ds = diveSpeed(S.shot);
      if (ds) S.kx += clamp(b.tx - S.kx, -ds * dt, ds * dt); else { S.t += dt; S.kx = keeperPath(S.shot, S.t); }
      if (b.p >= 1) {
        b.p = 1; const saved = Math.abs(S.kx - b.tx) < S.reach;
        if (saved) { S.msg = 'SAVED!'; S.marks.push(0); Sound.sfx('save'); } else { S.msg = 'GOAL!'; S.goals++; S.marks.push(1); Sound.sfx('goal'); }
        S.st = 'result'; S.timer = 1.4;
      }
      return;
    }
    if (S.st === 'result') {
      S.timer -= dt;
      if (S.timer <= 0) { S.shot++; S.ball = null; S.msg = ''; if (S.shot >= 5) { S.st = 'done'; done(); } else { S.st = 'ready'; S.timer = 0.7; } }
    }
  };
  S.draw = () => {
    drawSky(680); drawLights(680);
    rectf(0, 120, W, 120, '#2f8f4a'); for (let i = 0; i < 6; i++) rectf(0, 120 + i * 20, W, 10, '#2a8343');
    rectf(40, 124, 240, 2, '#fff'); rectf(40, 124, 2, 70, '#fff'); rectf(278, 124, 2, 70, '#fff'); rectf(40, 192, 240, 2, '#fff');
    // goal
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1;
    for (let x = GOAL.x0; x <= GOAL.x1; x += 14) { ctx.beginPath(); ctx.moveTo(x + 0.5, GOAL.top); ctx.lineTo(x + 0.5, GOAL.y); ctx.stroke(); }
    for (let y = GOAL.top; y <= GOAL.y; y += 10) { ctx.beginPath(); ctx.moveTo(GOAL.x0, y + 0.5); ctx.lineTo(GOAL.x1, y + 0.5); ctx.stroke(); }
    rectf(GOAL.x0 - 4, GOAL.top - 4, 4, 84, '#fff'); rectf(GOAL.x1, GOAL.top - 4, 4, 84, '#fff'); rectf(GOAL.x0 - 4, GOAL.top - 4, GOAL.x1 - GOAL.x0 + 8, 4, '#fff');
    const jump = S.st === 'result' && S.msg === 'SAVED!' ? -8 : 0;
    stand(SPR.captain, S.kx, 128 + jump, 2);
    if (S.st === 'aim') {
      const a = aimAt(S.shot, S.t);
      ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(a.x, a.y, 7, 0, 7); ctx.stroke();
      rectf(a.x - 11, a.y - 1, 22, 2, '#ffd23e'); rectf(a.x - 1, a.y - 11, 2, 22, '#ffd23e');
      rectf(110, 232, 100 * clamp(S.clock / CLOCK, 0, 1), 3, '#3fae5a');
    }
    // ball
    let bx = 160, by = 208, bs = 2;
    if (S.ball) { const p = S.ball.p; bx = 160 + (S.ball.tx - 160) * p; by = 208 + (S.ball.ty - 208) * p - Math.sin(p * Math.PI) * 14; bs = 2 - p * 0.9; }
    ctx.drawImage(SPR.ball, Math.round(bx - 4 * bs), Math.round(by - 4 * bs), 8 * bs, 8 * bs);
    stand(SPR.hero.up[0], 146, 232, 1); spr(SPR.tangle, 176, 214 + Math.round(Math.sin(T * 5) * 2));
    drawSnow(); hud();
    txtO('PENALTY SHOOTOUT', 160, 18, '#ffd23e', 'center');
    for (let i = 0; i < 5; i++) { const m = S.marks[i]; ctx.fillStyle = m === 1 ? '#3fae5a' : m === 0 ? '#e04848' : '#22243a'; ctx.beginPath(); ctx.arc(128 + i * 16, 34, 4, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); }
    if (S.st === 'aim' && !dlg.active) txtO(Input.touchSeen ? 'TAP A TO SHOOT!' : 'PRESS Z TO SHOOT!', 160, 196, '#fff', 'center');
    if (S.msg) txtO(S.msg, 160, 140, S.msg === 'GOAL!' ? '#ffd23e' : '#e04848', 'center', 24);
    drawDlg(12, 170, 296, 64, T);
  };
  return S;
}

// =====================================================================================
// Results, then one of two endings
// =====================================================================================
function Results() {
  const { rows, total } = breakdown(R, true);
  const S = { name: 'results', t: 0, total, shown: 0 };
  const prevBest = loadBest();
  S.newBest = total > prevBest; saveBest(total);
  if (R.creator) saveCreator(total);
  const target = CONFIG.CREATOR_SCORE;
  S.secret = target != null && total > target;
  Sound.music('title');
  S.update = (dt) => {
    S.t += dt;
    const n = Math.min(rows.length + 1, Math.floor(S.t / 0.38));
    if (n > S.shown) { S.shown = n; Sound.sfx(n > rows.length ? 'perfect' : 'move'); }
    if (Input.hit('ok')) { if (S.shown <= rows.length) S.t = 99; else { Sound.sfx('ok'); go(S.secret ? SecretEnding(total) : Ending(total)); } }
  };
  S.draw = () => {
    rectf(0, 0, W, H, '#070b24'); drawSnow();
    txtO('VOYAGE COMPLETE!', 160, 8, '#ffd23e', 'center', 16);
    rows.forEach((r, i) => {
      if (i >= S.shown) return; const y = 34 + i * 14;
      txt(r[0], 10, y, '#fff'); txt(r[1], 156, y, '#8b93a8'); txt(String(r[2]), 310, y, r[2] < 0 ? '#e04848' : '#3fae5a', 'right');
    });
    if (S.shown > rows.length) {
      const y = 38 + rows.length * 14;
      rectf(10, y - 5, 300, 1, '#5c6475');
      txt('TOTAL', 10, y + 2, '#fff', 'left', 16); txt(String(total), 310, y + 2, '#ffd23e', 'right', 16);
      txtO(S.newBest ? 'NEW PERSONAL BEST!' : `YOUR BEST: ${Math.max(prevBest, total)}`, 160, y + 24, S.newBest ? '#f29ac0' : '#c9d0dc', 'center');
      if (R.creator) txtO(`CREATOR SCORE: ${total}`, 160, y + 36, '#e04848', 'center');
      else if (target != null) txtO(`${CONFIG.FROM.toUpperCase()}'S HIGH SCORE: ${target}`, 160, y + 36, '#ffd23e', 'center');
      if (Math.floor(T * 2) % 2) txtO(Input.touchSeen ? 'TAP A' : 'PRESS Z', 160, 229, '#fff', 'center');
    }
  };
  return S;
}

// everyone together on deck, for the endings
function crewLine(bounce, at, y = 152) {
  for (const [id, x] of Object.entries(at)) {
    const friend = R.outcome[id] !== 'beat', img = SPR[ENEMIES[id].sprite];
    const j = bounce && friend ? Math.round(Math.abs(Math.sin(T * bounce + x)) * -7) : 0;
    stand(img, x, y + j, 2);
    if (friend && !bounce) heartIcon(x - 4, y - img.height * 2 - 11 + Math.round(Math.sin(T * 3 + x)));
  }
}
function messageBox(text, y0) {
  const lines = wrap(text, 35), h = lines.length * 11 + 14;
  const y = Math.min(y0, H - h - 14);
  panel(12, y, 296, h, '#ffd23e', 'rgba(5,6,20,.92)');
  lines.forEach((l, i) => txt(l, 160, y + 8 + i * 11, '#fff', 'center'));
  return y + h;
}

function Ending(total) {
  const S = { name: 'ending', t: 0, total };
  Sound.music('merry');
  say(STORY.ending);
  const title = `MERRY CHRISTMAS,`, name = `${CONFIG.HERO.toUpperCase()}!`;
  S.update = (dt) => {
    if (dlg.active) { updDlg(dt); return; }
    S.t += dt;
    if (S.t > 2.5 && Input.hit('ok')) { Sound.sfx('ok'); go(Title()); }
  };
  S.draw = () => {
    const cam = 560;
    drawSky(cam); drawLights(cam); drawDeck(cam);
    PROPS.tree(184, 140); crewLine(0, { sal: 40, chef: 88, captain: 272 });
    stand(SPR.hero.down[0], 140, 156, 2); spr(SPR.gloveGold, 140 - 12, 156 - 40 - 24 + Math.round(Math.sin(T * 3) * 2), 2);
    spr(SPR.tangle, 206, 128 + Math.round(Math.sin(T * 5) * 2), 2);
    drawSnow();
    if (dlg.active) { drawDlg(12, 170, 296, 64, T); return; }
    const cols = ['#e04848', '#3fae5a'];
    const drawRainbow = (s, y) => { const x0 = 160 - s.length * 8; [...s].forEach((ch, i) => txtO(ch, x0 + i * 16, y + Math.round(Math.sin(T * 4 + i * 0.6) * 2), ch === ' ' ? '#fff' : cols[i % 2], 'left', 16)); };
    drawRainbow(title, 10); drawRainbow(name, 32);
    txtO(`FROM ${CONFIG.FROM.toUpperCase()}`, 160, 56, '#ffd23e', 'center');
    messageBox(CONFIG.MESSAGE, 170);
    const target = CONFIG.CREATOR_SCORE;
    if (S.t > 2.5) {
      txtO(target != null ? `SCORE ${total}. BEAT ${target} FOR A SECRET ENDING!` : `YOUR SCORE: ${total}`, 160, 72, '#fff', 'center');
      if (Math.floor(T * 2) % 2) txtO(Input.touchSeen ? 'TAP A TO PLAY AGAIN' : 'PRESS Z TO PLAY AGAIN', 160, 229, '#c9d0dc', 'center');
    }
  };
  return S;
}

function SecretEnding(total) {
  const S = { name: 'secret', t: 0, total, fw: [], next: 0, conf: Array.from({ length: 60 }, (_, i) => ({ x: (i * 61) % W, y: (i * 37) % H, s: 30 + (i % 7) * 9, c: i })) };
  const F = CONFIG.FROM, N = CONFIG.HERO.toUpperCase();
  Sound.music('party');
  say([
    `CLEATBEARD: Hold on. HOLD ON. Somebody check the scoreboard!`,
    `TANGLE: ${total} points?! That's more than ${F}'s high score!`,
    `CLEATBEARD: Nobody has EVER beaten ${F}. Not once!`,
    `CLEATBEARD: Crew! Light the fireworks! Fetch the GOLD TROPHY! Tonight we have a new captain!`,
    `* SECRET ENDING unlocked!`,
  ]);
  const COLS = ['#e04848', '#ffd23e', '#3fae5a', '#3b7dd8', '#f29ac0', '#2fc0b5', '#f08a2e'];
  S.update = (dt) => {
    S.next -= dt;
    if (S.next <= 0) {
      S.next = 0.35 + Math.random() * 0.5; const x = 30 + Math.random() * 260, y = 14 + Math.random() * 60, c = COLS[Math.floor(Math.random() * COLS.length)];
      for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283, v = 26 + Math.random() * 22; S.fw.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c }); }
      if (!dlg.active) Sound.sfx('boom');
    }
    for (const p of S.fw) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 30 * dt; p.l -= dt * 0.9; }
    S.fw = S.fw.filter((p) => p.l > 0);
    if (dlg.active) { updDlg(dt); return; }
    S.t += dt;
    if (S.t > 4 && Input.hit('ok')) { Sound.sfx('ok'); go(Title()); }
  };
  S.draw = () => {
    const cam = 560;
    drawSky(cam, { top: '#2a0f4a', bot: '#c2477a', sea: '#3b2a7a' });
    for (const p of S.fw) rectf(p.x, p.y, 2, 2, p.l > 0.3 || Math.floor(T * 20) % 2 ? p.c : '#fff');
    drawLights(cam); drawDeck(cam);
    // bunting
    for (let i = 0; i < 20; i++) { const x = i * 17 - 4, y = 84 + Math.sin(i / 3) * 5; ctx.fillStyle = COLS[i % 7]; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y); ctx.lineTo(x + 6, y + 10); ctx.fill(); }
    crewLine(7, { sal: 60, chef: 218, captain: 274 });
    // trophy on a barrel, with his name on it
    const tx = 160, ty = 136;
    rectf(tx - 24, ty - 8, 48, 26, '#5a3718'); rectf(tx - 24, ty - 4, 48, 3, '#5c6475'); rectf(tx - 24, ty + 10, 48, 3, '#5c6475');
    spr(SPR.trophy, tx - 28, ty - 8 - 48 + Math.round(Math.sin(T * 3) * 1.5), 4);
    rectf(tx - 31, ty - 1, 62, 12, '#ffd23e'); rectf(tx - 30, ty, 60, 10, '#1a1423'); txt(N.slice(0, 7), tx, ty + 1, '#ffd23e', 'center');
    for (let i = 0; i < 4; i++) { const a = T * 2 + i * 1.57; rectf(tx + Math.cos(a) * 36, ty - 34 + Math.sin(a) * 22, 2, 2, '#fff'); }
    // the new captain, in the captain's hat
    const hj = Math.round(Math.abs(Math.sin(T * 7)) * -6);
    stand(SPR.hero.down[0], 106, 156 + hj, 2); rectf(106 - 15, 156 + hj - 46, 30, 5, '#ffd23e'); rectf(106 - 10, 156 + hj - 53, 20, 8, '#8f1f2c');
    spr(SPR.tangle, 4, 128 + Math.round(Math.abs(Math.sin(T * 7 + 1)) * -8), 2); spr(SPR.heartGold, 11, 114 + Math.round(Math.sin(T * 5) * 2));
    for (const c of S.conf) { const y = (c.y + T * c.s) % H, x = (c.x + Math.sin(T * 2 + c.c) * 10 + W) % W; rectf(x, y, 2, 3, COLS[c.c % 7]); }
    if (dlg.active) { drawDlg(12, 170, 296, 64, T); return; }
    const head = `CAPTAIN ${N}!`, x0 = 160 - head.length * 8;
    [...head].forEach((ch, i) => txtO(ch, x0 + i * 16, 8 + Math.round(Math.sin(T * 6 + i * 0.7) * 3), COLS[(i + Math.floor(T * 6)) % 7], 'left', 16));
    txtO(`YOU BEAT ${F.toUpperCase()}'S HIGH SCORE!`, 160, 32, '#fff', 'center');
    txtO(`${total}  >  ${CONFIG.CREATOR_SCORE}`, 160, 46, '#ffd23e', 'center');
    txtO(`MERRY CHRISTMAS FROM ${F.toUpperCase()}`, 160, 60, '#f29ac0', 'center');
    if (S.t > 1.2) messageBox(CONFIG.SECRET_MESSAGE, 170);
    if (S.t > 4 && Math.floor(T * 2) % 2) txtO(Input.touchSeen ? 'TAP A TO PLAY AGAIN' : 'PRESS Z TO PLAY AGAIN', 160, 230, '#fff', 'center');
  };
  return S;
}

// =====================================================================================
// Page: layout, sound button, main loop
// =====================================================================================
const body = document.body, muteBtn = document.getElementById('mute');
function layout() {
  const touch = body.classList.contains('touch'), vw = innerWidth, vh = innerHeight;
  let w;
  if (!touch) w = Math.min(vw, vh * 4 / 3);
  else if (vw > vh) w = Math.min(vw - 2 * clamp(vw * 0.17, 120, 190), vh * 4 / 3);
  else w = Math.min(vw, (vh - 230) * 4 / 3);
  w = Math.max(160, Math.floor(w));
  canvas.style.width = w + 'px'; canvas.style.height = Math.floor(w * 3 / 4) + 'px';
  body.classList.toggle('portrait', vh >= vw);
}
function setTouch() { if (!body.classList.contains('touch')) { body.classList.add('touch'); Input.touchSeen = true; layout(); } }
if (matchMedia('(pointer: coarse)').matches) setTouch();
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') setTouch(); Sound.unlock(); }, true);
addEventListener('keydown', () => Sound.unlock(), true);
addEventListener('resize', layout); addEventListener('orientationchange', layout);
bindTouch({ pad: document.getElementById('pad'), knob: document.getElementById('knob'), btnA: document.getElementById('btnA'), btnB: document.getElementById('btnB'), canvas });
const showMute = () => { muteBtn.textContent = Sound.muted ? 'SOUND: OFF' : 'SOUND: ON'; muteBtn.setAttribute('aria-pressed', String(!Sound.muted)); };
const toggleMute = () => { Sound.setMuted(!Sound.muted); showMute(); };
muteBtn.addEventListener('click', (e) => { toggleMute(); e.currentTarget.blur(); });
showMute(); layout();

const DT = 1 / 60; let last = performance.now(), acc = 0;
function step(dt) {
  T += dt;
  if (Input.hit('mute')) toggleMute();
  if (LOCAL && window.__gg.onStep) window.__gg.onStep(dt);
  scene.update(dt);
  Input.endStep();
}
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000) * dbg.speed; last = now;
  let n = 0; while (acc >= DT && n < 240 && dbg.speed > 0) { step(DT); acc -= DT; n++; }
  if (n >= 240 || dbg.speed <= 0) acc = 0;
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  scene.draw();
  requestAnimationFrame(frame);
}
async function boot() {
  buildSprites();
  try { await Promise.race([document.fonts.load('8px "Press Start 2P"'), new Promise((r) => setTimeout(r, 2500))]); } catch { /* fall back to a system font */ }
  go(Title());
  requestAnimationFrame(frame);
}
// Test hooks: only when served from this computer, never on the published page.
if (LOCAL) window.__gg = { dbg, Input, CONFIG, dlg, ENEMIES, breakdown, stepBullet, bulletHits, HEART_R, get scene() { return scene; }, get R() { return R; }, loadCreator, onStep: null };
boot();
