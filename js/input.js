// Keyboard + touch input. One shared state, read by the game every step.
const down = new Set();      // actions held right now
const pressed = new Set();   // actions that went down since the last step
const stick = { x: 0, y: 0 }; // touch pad, -1..1
const typed = [];            // raw keys, for the title-screen secret

const KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  a: 'left', d: 'right', w: 'up', s: 'down',
  z: 'ok', Enter: 'ok', ' ': 'ok',
  x: 'back', Shift: 'back', Escape: 'back',
  m: 'mute',
};

function press(a) { if (!down.has(a)) pressed.add(a); down.add(a); listeners.forEach((f) => f(a)); }
function release(a) { down.delete(a); }
const listeners = [];

export const Input = {
  held: (a) => down.has(a),
  hit: (a) => pressed.has(a),
  endStep() { pressed.clear(); },
  onPress(f) { listeners.push(f); },
  typed,
  // movement vector, length <= 1
  move() {
    let x = (down.has('right') ? 1 : 0) - (down.has('left') ? 1 : 0);
    let y = (down.has('down') ? 1 : 0) - (down.has('up') ? 1 : 0);
    if (x || y) { const l = Math.hypot(x, y); return { x: x / l, y: y / l }; }
    return { x: stick.x, y: stick.y };
  },
  // for tests and the touch layer
  press, release, stick,
  touchSeen: false,
};

addEventListener('keydown', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (!e.repeat) { typed.push(k); if (typed.length > 12) typed.shift(); }
  const a = KEYS[k];
  if (a) { e.preventDefault(); if (!e.repeat) press(a); }
});
addEventListener('keyup', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const a = KEYS[k]; if (a) release(a);
});
addEventListener('blur', () => { down.clear(); stick.x = stick.y = 0; });

// ---- touch pad: an 8-way stick with a dead zone, plus menu taps in each direction ----
export function bindTouch({ pad, knob, btnA, btnB, canvas }) {
  let padId = null; let lastDir = '';
  const setStick = (e) => {
    const r = pad.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    knob.style.transform = `translate(${x * 32}%, ${y * 32}%)`;
    if (l < 0.22) { stick.x = stick.y = 0; lastDir = ''; return; }
    // full speed outside the dead zone, so small thumbs still move fast
    const n = Math.hypot(x, y); const m = Math.min(1, (n - 0.1) / 0.4);
    stick.x = (x / n) * m; stick.y = (y / n) * m;
    // also fire a one-off direction press, so menus work with the pad
    const dir = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
    if (dir !== lastDir) { lastDir = dir; pressed.add(dir); }
  };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); Input.touchSeen = true; padId = e.pointerId; try { pad.setPointerCapture(padId); } catch { /* fine without capture */ } setStick(e); });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padId) setStick(e); });
  const end = (e) => { if (e.pointerId !== padId) return; padId = null; stick.x = stick.y = 0; lastDir = ''; knob.style.transform = ''; };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);

  const btn = (el, a) => {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); Input.touchSeen = true; el.classList.add('on'); press(a); });
    const up = () => { el.classList.remove('on'); release(a); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  };
  btn(btnA, 'ok'); btn(btnB, 'back');
  // tapping the picture is the same as OK (handy for dialogue)
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') Input.touchSeen = true; press('ok'); setTimeout(() => release('ok'), 60); });
  for (const el of [pad, btnA, btnB, canvas]) el.addEventListener('contextmenu', (e) => e.preventDefault());
}
