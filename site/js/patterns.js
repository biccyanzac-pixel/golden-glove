// Bullets and attack patterns. Everything is driven by a seeded random number generator, so the same turn of the
// same fight always throws the same pattern: the player can learn it, and a retry is never unluckier than the first go.
//
// Fairness rules every pattern follows:
//  - anything fast shows a blinking marker where it will come in (b.delay) before it moves or hurts
//  - beams show their lane before they strike, and always leave a lane free that can be reached in time
//  - nothing spawns on top of the heart

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export const HEART_R = 2.6;

export function bulletX(b) { return b.wob ? b.x + b.wob.a * Math.sin(b.wob.f * b.age + b.wob.p) : b.x; }

// Move one bullet on by dt. Uses only what is stored on the bullet, so a copy can be stepped ahead (the test bot does).
export function stepBullet(b, dt, box) {
  if (b.delay > 0) { b.delay -= dt; if (b.delay > 0) return; }
  b.age += dt;
  b.vx += (b.ax || 0) * dt; b.vy += (b.ay || 0) * dt;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (b.bounce) {
    const r = b.r;
    if (b.x < box.x + r) { b.x = box.x + r; b.vx = Math.abs(b.vx); }
    if (b.x > box.x + box.w - r) { b.x = box.x + box.w - r; b.vx = -Math.abs(b.vx); }
    if (b.y > box.y + box.h - r) { b.y = box.y + box.h - r; b.vy = -b.bounceV; }
  }
  if (b.life !== undefined) { b.life -= dt; if (b.life <= 0) b.dead = true; }
  const m = 46;
  if (b.age > 0.4 && (b.x < box.x - m || b.x > box.x + box.w + m || b.y < box.y - m || b.y > box.y + box.h + m)) b.dead = true;
}

export function bulletHits(b, hx, hy) {
  if (b.delay > 0 || b.dead) return false;
  if (b.kind === 'r') return hx > b.x - HEART_R + 1 && hx < b.x + b.w + HEART_R - 1 && hy > b.y - HEART_R + 1 && hy < b.y + b.h + HEART_R - 1;
  const dx = bulletX(b) - hx, dy = b.y - hy, rr = b.r * 0.82 + HEART_R;
  return dx * dx + dy * dy < rr * rr;
}

function circ(w, o) { const b = { kind: 'c', x: 0, y: 0, vx: 0, vy: 0, r: 4, age: 0, delay: 0, look: 'dot', ...o }; w.bullets.push(b); return b; }
function rect(w, o) { const b = { kind: 'r', x: 0, y: 0, w: 8, h: 8, vx: 0, vy: 0, age: 0, delay: 0, look: 'bar', ...o }; w.bullets.push(b); return b; }
// run fn at start, start+iv, ... ; nothing new in the last `quiet` seconds, so a wave ends cleanly
function every(w, id, iv, fn, start = 0.5, quiet = 0.9) {
  const k = '_' + id; if (w[k] === undefined) { w[k] = start; w[k + 'n'] = 0; }
  while (w.t >= w[k] && w[k] < w.dur - quiet) { fn(w[k + 'n']++); w[k] += iv; }
}
const aim = (fx, fy, tx, ty, sp, off = 0) => { const a = Math.atan2(ty - fy, tx - fx) + off; return { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp }; };
const sc = (w, per = 0.14) => 1 + per * w.level;

// ---------------- Sal: bubbles, mop, bucket ----------------
const bubbles = {
  name: 'Bubble Trouble', dur: 8, box: [120, 90],
  update(w) {
    const { box: B, rnd } = w;
    every(w, 'b', 0.33 / sc(w, 0.25), () => circ(w, {
      x: B.x + 8 + rnd() * (B.w - 16), y: B.y + B.h + 8, vy: -(34 + rnd() * 20) * sc(w), r: 5, look: 'bubble',
      wob: { a: 7 + rnd() * 7, f: 2 + rnd() * 1.5, p: rnd() * 6.28 },
    }));
    every(w, 'big', 1.7, () => circ(w, { x: B.x + 14 + rnd() * (B.w - 28), y: B.y + B.h + 12, vy: -30 * sc(w), r: 9, look: 'bubble', wob: { a: 5, f: 1.4, p: rnd() * 6.28 } }), 1.6);
  },
};
const mopSweep = {
  name: 'Mop Sweep', dur: 8.5, box: [130, 80],
  update(w) {
    const { box: B, rnd } = w; const gap = 27, sp = 64 * sc(w), dir = w.seed % 2 ? 1 : -1;
    every(w, 'm', 1.2 / sc(w, 0.1), () => {
      const gy = B.y + 6 + rnd() * (B.h - gap - 12);
      const x = dir > 0 ? B.x - 10 : B.x + B.w + 2;
      rect(w, { x, y: B.y, w: 8, h: gy - B.y, vx: dir * sp, look: 'mop' });
      rect(w, { x, y: gy + gap, w: 8, h: B.y + B.h - gy - gap, vx: dir * sp, look: 'mop' });
    }, 0.6, 2.2);
    if (w.level > 0) every(w, 'b', 0.9, () => circ(w, { x: B.x + 8 + rnd() * (B.w - 16), y: B.y + B.h + 8, vy: -40, r: 4, look: 'bubble' }), 1);
  },
};
const bucket = {
  name: 'Bucket Splash', dur: 8, box: [110, 90],
  update(w) {
    const { box: B, rnd, heart } = w;
    every(w, 'col', 0.85 / sc(w, 0.12), () => {
      const x = Math.max(B.x + 5, Math.min(B.x + B.w - 5, heart.x));
      for (let i = 0; i < 4; i++) circ(w, { x, y: B.y - 6, vy: 150 * sc(w, 0.08), r: 3.5, delay: 0.55 + i * 0.07, mark: i === 0, look: 'drop' });
    }, 0.7);
    every(w, 'drz', 0.3 / sc(w, 0.2), () => circ(w, { x: B.x + 4 + rnd() * (B.w - 8), y: B.y - 5, vy: 62 + rnd() * 22, r: 3, look: 'drop' }));
  },
};

// ---------------- Chef Brine: bones, pepper, knives, soup ----------------
const bones = {
  name: 'Fish Bone Fling', dur: 9, box: [120, 90],
  update(w) {
    const { box: B, heart } = w;
    every(w, 'b', 0.5 / sc(w, 0.15), (n) => {
      const fx = n % 2 ? B.x + B.w + 4 : B.x - 4, fy = B.y - 4, sp = 90 * sc(w, 0.1);
      const fan = n % 3 === 2 ? [-0.32, 0, 0.32] : [0];
      fan.forEach((off, i) => circ(w, { x: fx, y: fy, ...aim(fx, fy, heart.x, heart.y, sp, off), r: 4, delay: 0.3, mark: i === 0, look: 'bone' }));
    });
  },
};
const pepper = {
  name: 'Pepper Storm', dur: 9, box: [130, 96],
  update(w) {
    const { box: B, rnd } = w;
    every(w, 'r', 1.15 / sc(w, 0.12), (n) => {
      const ox = B.x + B.w * [0.5, 0.12, 0.88][n % 3], oy = B.y - 6, N = 20;
      const gapAt = Math.PI / 2 + (rnd() - 0.5) * 1.5;   // somewhere below the pot
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2 + n * 0.13; let d = Math.abs(a % (Math.PI * 2) - gapAt); if (d > Math.PI) d = Math.PI * 2 - d;
        if (d < 0.36) continue;
        circ(w, { x: ox, y: oy, vx: Math.cos(a) * 46 * sc(w, 0.1), vy: Math.sin(a) * 46 * sc(w, 0.1), r: 3, look: 'pepper' });
      }
    }, 0.4);
  },
};
function lanes(w, vertical, nLanes, strike, warn, look) {
  const { box: B, rnd } = w;
  const key = vertical ? '_safeV' : '_safeH';
  let safe = Math.floor(rnd() * nLanes);
  if (w[key] !== undefined) { safe = Math.max(0, Math.min(nLanes - 1, w[key] + (Math.floor(rnd() * 3) - 1))); }
  w[key] = safe;
  const others = []; for (let i = 0; i < nLanes; i++) if (i !== safe) others.push(i);
  while (others.length > strike) others.splice(Math.floor(rnd() * others.length), 1);
  for (const i of others) {
    if (vertical) { const lw = B.w / nLanes; rect(w, { x: B.x + i * lw + 2, y: B.y, w: lw - 4, h: B.h, delay: warn, life: 0.22, look, beam: true }); }
    else { const lh = B.h / nLanes; rect(w, { x: B.x, y: B.y + i * lh + 2, w: B.w, h: lh - 4, delay: warn, life: 0.22, look, beam: true }); }
  }
}
const chop = {
  name: 'Chop Chop', dur: 9, box: [120, 96],
  update(w) {
    every(w, 'c', 0.95 / sc(w, 0.08), (n) => {
      const vertical = n % 2 === 1;
      lanes(w, vertical, vertical ? 5 : 4, vertical ? (w.level ? 4 : 3) : (w.level ? 3 : 2), 0.62, 'knife');
    }, 0.5, 1.1);
  },
};
const soup = {
  name: "Soup's On", dur: 9, box: [130, 90],
  update(w) {
    const { box: B, rnd } = w;
    every(w, 's', 0.36 / sc(w, 0.15), (n) => {
      const left = n % 2 === 0;
      circ(w, { x: left ? B.x - 4 : B.x + B.w + 4, y: B.y + B.h * (0.35 + rnd() * 0.5), vx: (left ? 1 : -1) * (55 + rnd() * 40), vy: -(80 + rnd() * 60), ay: 210, r: 4.5, look: 'meatball' });
    });
  },
};
const bonesAndChop = {
  name: 'Kitchen Nightmare', dur: 9.5, box: [120, 96],
  update(w) {
    const { box: B, heart } = w;
    every(w, 'c', 1.5, () => lanes(w, false, 4, 2, 0.7, 'knife'), 0.6, 1.2);
    every(w, 'b', 0.8, (n) => { const fx = n % 2 ? B.x + B.w + 4 : B.x - 4, fy = B.y - 4; circ(w, { x: fx, y: fy, ...aim(fx, fy, heart.x, heart.y, 84), r: 4, delay: 0.3, mark: true, look: 'bone' }); }, 1);
  },
};

// ---------------- Captain Cleatbeard: footballs ----------------
function curler(w, n) {
  const { box: B, rnd } = w;
  const left = n % 2 === 0, y = B.y + 8 + rnd() * (B.h - 16), top = y < B.y + B.h / 2;
  circ(w, { x: left ? B.x - 6 : B.x + B.w + 6, y, vx: (left ? 1 : -1) * 80 * sc(w, 0.1), vy: (top ? -1 : 1) * 14, ay: (top ? 1 : -1) * (55 + rnd() * 45), r: 5, delay: 0.38, mark: true, look: 'ball' });
}
function bouncer(w) {
  const { box: B, rnd } = w;
  const x = B.x + 10 + rnd() * (B.w - 20);
  // constant bounce height: it comes back up to just under the top edge every time
  circ(w, { x, y: B.y - 6, vx: (rnd() < 0.5 ? -1 : 1) * (28 + rnd() * 34), vy: 30, ay: 250, r: 5, bounce: true, bounceV: Math.sqrt(2 * 250 * (B.h - 14)), life: 4.6, delay: 0.3, mark: true, look: 'ball' });
}
const curlers = {
  name: 'Curling Shots', dur: 10, box: [130, 96],
  update(w) { every(w, 'c', 0.52 / sc(w, 0.15), (n) => curler(w, n)); },
};
const bouncers = {
  name: 'Bouncing Balls', dur: 10, box: [130, 96],
  update(w) { every(w, 'b', 0.72 / sc(w, 0.12), () => bouncer(w), 0.5, 2.4); },
};
const volley = {
  name: 'Rapid-Fire Volley', dur: 10, box: [124, 96],
  update(w) {
    const { box: B, heart } = w;
    every(w, 'v', 1.02 / sc(w, 0.1), (n) => {
      const fx = B.x + B.w * [0.5, 0.1, 0.9, 0.5, 0.9, 0.1][n % 6], fy = B.y - 6;
      for (let i = -2; i <= 2; i++) circ(w, { x: fx, y: fy, ...aim(fx, fy, heart.x, heart.y, 118 * sc(w, 0.08), i * 0.3), r: 4.5, delay: 0.42, mark: i === 0, look: 'ball' });
    });
  },
};
const curlAndBounce = {
  name: 'Corner Kick Chaos', dur: 10, box: [134, 98],
  update(w) {
    every(w, 'c', 0.85 / sc(w), (n) => curler(w, n));
    every(w, 'b', 1.5 / sc(w), () => bouncer(w), 0.9, 3);
  },
};
const dive = {
  name: "Keeper's Dive", dur: 10, box: [125, 96],
  update(w) {
    const { box: B, heart } = w;
    every(w, 'g', 1.05 / sc(w, 0.08), () => lanes(w, true, 5, 3, 0.62, 'glove'), 0.5, 1.1);
    every(w, 'a', 0.78 / sc(w), (n) => { const fx = n % 2 ? B.x + B.w + 5 : B.x - 5, fy = B.y + 10 + ((n * 37) % (B.h - 20)); circ(w, { x: fx, y: fy, ...aim(fx, fy, heart.x, heart.y, 88), r: 4.5, delay: 0.4, mark: true, look: 'ball' }); }, 0.9);
  },
};
const spiral = {
  name: 'Golden Whirlpool', dur: 11, box: [144, 98],
  update(w) {
    const { box: B, heart } = w; const cx = B.x + B.w / 2, cy = B.y + B.h / 2 - 8;
    const flipAt = 5.2, dirn = w.t < flipAt ? 1 : -1;
    w.emitter = { x: cx, y: cy };
    if (w.t > flipAt - 0.5 && w.t < flipAt + 0.3) { if (w._sp !== undefined) w._sp = flipAt + 0.3; return; }
    every(w, 'sp', 0.085, (n) => {
      const th = (w._th = (w._th ?? 0.6) + 0.2 * dirn * sc(w, 0.06));
      for (let k = 0; k < 3; k++) { const a = th + k * Math.PI * 2 / 3; circ(w, { x: cx, y: cy, vx: Math.cos(a) * 54, vy: Math.sin(a) * 54, r: 3.2, look: 'ball', small: true }); }
      void n;
    }, 0.7, 0.8);
    every(w, 'gold', 1.7, () => { const fx = heart.x < cx ? B.x + B.w + 5 : B.x - 5, fy = B.y + 6; circ(w, { x: fx, y: fy, ...aim(fx, fy, heart.x, heart.y, 96), r: 5, delay: 0.5, mark: true, look: 'gold' }); }, 2.2);
  },
};

export const ATTACKS = {
  sal: [bubbles, mopSweep, bucket],
  chef: [bones, pepper, chop, soup, bonesAndChop],
  captain: [curlers, bouncers, volley, curlAndBounce, dive, spiral],
};

export function makeWave(enemyId, turn, attempt = 0) {
  const list = ATTACKS[enemyId], p = list[turn % list.length], level = Math.floor(turn / list.length);
  const seed = (enemyId.charCodeAt(0) * 131 + turn * 7919 + 17) >>> 0;
  void attempt;
  const [bw, bh] = p.box;
  const box = { x: Math.round(160 - bw / 2), y: Math.round(140 - bh / 2), w: bw, h: bh };
  return { p, name: p.name, dur: p.dur, t: 0, level, seed, rnd: rng(seed), box, bullets: [], heart: { x: 160, y: box.y + box.h * 0.72 }, hits: 0 };
}
export function stepWave(w, dt) {
  w.t += dt;
  w.p.update(w, dt);
  for (const b of w.bullets) stepBullet(b, dt, w.box);
  if (w.bullets.some((b) => b.dead)) w.bullets = w.bullets.filter((b) => !b.dead);
}
