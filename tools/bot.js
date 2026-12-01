// A robot player, injected into the page by the e2e test. It plays through the local test hooks (window.__gg).
// opts: { route: 'friend' | 'attack', dodge: true|false, dieOnce: 'sal'|'chef'|'captain'|null, missPens: n, checkpoints: [names] }
window.installBot = function installBot(opts) {
  const g = window.__gg, I = g.Input;
  const log = (window.__bot = { hitsByWave: [], events: [], done: null, checkpoint: null, seen: {} });
  let toRelease = [], tick = 0, died = false, firstShoot = null;
  const tap = (a) => { I.press(a); toRelease.push(a); };
  const hold = (dirs) => { for (const d of ['left', 'right', 'up', 'down']) { if (dirs.includes(d)) I.press(d); else I.release(d); } };
  const cp = (name) => { if (!log.checkpoint && opts.checkpoints && opts.checkpoints.includes(name) && !log.seen[name]) { log.seen[name] = 1; log.checkpoint = name; g.dbg.speed = 0; } };

  const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707]];
  const NAMES = [[], ['right'], ['left'], ['down'], ['up'], ['right', 'down'], ['left', 'down'], ['right', 'up'], ['left', 'up']];
  function dodge(B) {
    const w = B.wave, box = w.box, N = 46, dt = 1 / 60, SP = 86;
    // step copies of every bullet ahead, remembering where each will be
    const sim = w.bullets.map((b) => ({ ...b, wob: b.wob ? { ...b.wob } : undefined }));
    const frames = [];
    for (let s = 0; s < N; s++) {
      for (const b of sim) if (!b.dead) g.stepBullet(b, dt, box);
      frames.push(sim.filter((b) => !b.dead && !(b.delay > 0)).map((b) => (b.kind === 'r'
        ? { r: 1, x: b.x, y: b.y, w: b.w, h: b.h }
        : { r: 0, x: b.wob ? b.x + b.wob.a * Math.sin(b.wob.f * b.age + b.wob.p) : b.x, y: b.y, rad: b.r })));
    }
    const cx = box.x + box.w / 2, cy = box.y + box.h * 0.6;
    let best = null;
    for (let d = 0; d < DIRS.length; d++) for (const len of d === 0 ? [N] : [6, 14, 26, N]) {
      let x = B.hx, y = B.hy, firstHit = N + 1, clear = 99;
      for (let s = 0; s < N && firstHit > N; s++) {
        if (s < len) { x = Math.max(box.x + 5, Math.min(box.x + box.w - 5, x + DIRS[d][0] * SP * dt)); y = Math.max(box.y + 5, Math.min(box.y + box.h - 5, y + DIRS[d][1] * SP * dt)); }
        for (const b of frames[s]) {
          let dist;
          if (b.r) { const dx = Math.max(b.x - x, 0, x - (b.x + b.w)), dy = Math.max(b.y - y, 0, y - (b.y + b.h)); dist = Math.hypot(dx, dy) - g.HEART_R; }
          else dist = Math.hypot(b.x - x, b.y - y) - b.rad * 0.82 - g.HEART_R;
          if (dist < 1.2) { firstHit = s; break; }
          if (dist < clear) clear = dist;
        }
      }
      const score = firstHit * 1000 + Math.min(clear, 14) * 12 - Math.hypot(x - cx, y - cy) * 0.5 - (d === 0 ? 0 : 1);
      if (!best || score > best.score) best = { score, d };
    }
    hold(NAMES[best.d]);
  }

  g.onStep = () => {
    tick++;
    for (const a of toRelease) I.release(a); toRelease = [];
    const s = g.scene; if (!s) return;
    if (g.dlg.active) { hold([]); if (tick % 2 === 0) tap('ok'); return; }
    switch (s.name) {
      case 'title': cp('title'); if (tick % 4 === 0) tap('ok'); break;
      case 'intro': if (tick % 4 === 0) tap('ok'); break;
      case 'world': cp('world'); hold(['right']); break;
      case 'battle': {
        const E = g.ENEMIES[s.id];
        if (s.st !== 'wave') hold([]);
        if (s.st === 'menu') {
          cp('menu-' + s.id);
          const want = opts.route === 'friend' ? (s.friend >= 100 ? 3 : 1) : 0;
          if (tick % 3 === 0) { if (s.sel !== want) tap('right'); else tap('ok'); }
        } else if (s.st === 'talk') {
          cp('talk-' + s.id);
          const want = E.moods[s.turn % E.moods.length].right;
          if (tick % 3 === 0) { if (s.tsel !== want) tap('down'); else tap('ok'); }
        } else if (s.st === 'aim') {
          cp('aim-' + s.id);
          if (Math.abs(s.aim.p - 0.5) < 0.03) tap('ok');
        } else if (s.st === 'wave') {
          if (s.wave.t > s.wave.dur * 0.55) cp('wave-' + s.id + '-' + s.wave.name);
          const suicide = opts.dieOnce === s.id && !died;
          if (suicide || opts.dodge === false) hold([]); else if (!opts.lag || (tick % opts.lag === 0 && Math.random() > 0.2)) dodge(s);
          if (s.wave.t + 1 / 60 >= s.wave.dur) log.hitsByWave.push({ id: s.id, turn: s.turn, name: s.wave.name, level: s.wave.level, hits: s.wave.hits });
        } else if (s.st === 'dead') {
          cp('dead'); died = true; log.events.push('died:' + s.id);
          if (tick % 5 === 0) tap('ok');
        }
        break;
      }
      case 'shootout': {
        cp('shootout');
        if (s.st !== 'aim') break;
        const a = s.aimAt();
        if (opts.failShootout && !firstShoot) firstShoot = s;
        if (s === firstShoot) { if (Math.abs(a.x - s.kx) < 8 && s.t > 0.3) tap('ok'); break; }
        const ds = s.diveSpeed();
        const kAt = ds ? null : s.keeperAt(s.t + s.fly);
        const gapNow = Math.abs(a.x - s.kx);
        const ok = ds ? gapNow > s.reach + ds * s.fly + 6 : Math.abs(a.x - kAt) > s.reach + 8;
        if (ok && s.t > 0.3) tap('ok');
        break;
      }
      case 'results': if (s.shown > 9) cp('results'); if (s.shown > 9 && (s.__n = (s.__n || 0) + 1) > 20 && tick % 6 === 0) { log.total = s.total; log.secret = s.secret; tap('ok'); } break;
      case 'ending': case 'secret':
        if (s.t > 3) cp(s.name);
        if (s.t > 4.5 && !log.done) { log.done = s.name; g.dbg.speed = 0; }
        break;
      default: break;
    }
  };
};
