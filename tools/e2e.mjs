// End-to-end check in headless Chrome: node tools/e2e.mjs [friend|attack|creator|touch|storage]
// A robot (tools/bot.js) plays the whole game through the localhost-only test hooks.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'results'); fs.mkdirSync(OUT, { recursive: true });
const PORT = 8088, URL = `http://localhost:${PORT}/`;
const BOT = fs.readFileSync(path.join(HERE, 'bot.js'), 'utf8');
const only = process.argv[2];
let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${msg}`); if (!ok) failed++; };

const srv = await serve(PORT);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });

async function open(ctxOpts = {}, init) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...ctxOpts });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  if (init) await page.addInitScript(init);
  await page.goto(URL); await page.waitForFunction(() => window.__gg && window.__gg.scene);
  return { ctx, page, errors };
}
async function run(name, botOpts, { speed = 30, shots = [], before, ctxOpts, timeout = 240000 } = {}) {
  console.log(`\n== ${name}`);
  const { ctx, page, errors } = await open(ctxOpts);
  if (before) await before(page);
  await page.evaluate(BOT);
  await page.evaluate(([o, sp]) => { window.installBot(o); window.__gg.dbg.speed = sp; }, [{ ...botOpts, checkpoints: shots }, speed]);
  const t0 = Date.now();
  for (;;) {
    const st = await page.evaluate(() => ({ cp: window.__bot.checkpoint, done: window.__bot.done }));
    if (st.cp) {
      await page.waitForTimeout(80);
      await page.screenshot({ path: path.join(OUT, `${name}-${st.cp.replace(/[^a-z0-9-]/gi, '_')}.png`) });
      await page.evaluate((sp) => { window.__bot.checkpoint = null; window.__gg.dbg.speed = sp; }, speed);
    }
    if (st.done) break;
    if (Date.now() - t0 > timeout) { check(false, `${name}: timed out in scene ${await page.evaluate(() => window.__gg.scene.name + '/' + (window.__gg.scene.st || ''))}`); break; }
    await page.waitForTimeout(40);
  }
  const res = await page.evaluate(() => ({ bot: window.__bot, R: window.__gg.R, rows: window.__gg.breakdown(window.__gg.R, true), best: localStorage.getItem('gg.best'), creator: localStorage.getItem('gg.creator') }));
  check(errors.length === 0, `no page errors ${errors.join(' | ')}`);
  await ctx.close();
  return res;
}
const want = (n) => !only || only === n;

if (want('friend')) {
  const r = await run('friend', { route: 'friend' }, { shots: ['title', 'world', 'menu-sal', 'talk-sal', 'wave-sal-Mop Sweep', 'wave-chef-Chop Chop', 'wave-chef-Pepper Storm', 'menu-captain', 'wave-captain-Curling Shots', 'wave-captain-Bouncing Balls', 'wave-captain-Rapid-Fire Volley', "wave-captain-Keeper's Dive", 'wave-captain-Golden Whirlpool', 'shootout', 'results', 'ending'] });
  console.table(r.bot.hitsByWave); console.table(r.rows.rows); console.log('total', r.rows.total, 'battle time', Math.round(r.R.time));
  check(r.bot.done === 'ending', 'friend route reaches the normal ending');
  check(Object.values(r.R.outcome).every((o) => o === 'friend') && Object.keys(r.R.outcome).length === 3, 'all three befriended');
  check(r.R.goals >= 3, `shootout won (${r.R.goals}/5)`);
  check(Number(r.best) === r.rows.total, 'personal best saved');
  const hit = r.bot.hitsByWave.filter((w) => w.hits > 0);
  check(hit.length === 0, `robot dodged every attack without a hit (${hit.map((w) => w.name).join(', ') || 'all clean'})`);
}
if (want('attack')) {
  const r = await run('attack', { route: 'attack', dieOnce: 'sal', failShootout: true }, {
    shots: ['aim-sal', 'dead', 'wave-sal-Bubble Trouble', "wave-chef-Soup's On", 'results', 'secret'],
    before: (page) => page.evaluate(() => { window.__gg.CONFIG.CREATOR_SCORE = 100; }),
  });
  console.table(r.bot.hitsByWave); console.table(r.rows.rows); console.log('total', r.rows.total);
  check(r.bot.events.some((e) => e === 'died:sal'), 'lost the first fight');
  check(r.R.retries === 2, `retries counted: fight + shootout (${r.R.retries})`);
  check(Object.values(r.R.outcome).every((o) => o === 'beat'), 'all three beaten');
  check(r.bot.done === 'secret', 'beating the target score gives the secret ending');
}
if (only === 'human') {
  // not a pass/fail check: a slow, slightly careless robot, to see how hard each attack is for a person
  for (const lag of [10, 16]) {
    const r = await run('human-lag' + lag, { route: 'friend', lag }, {});
    console.log(`lag ${lag}: hits per attack`, r.bot.hitsByWave.map((w) => `${w.name}${w.level ? '+' : ''}:${w.hits}`).join('  '), '| retries', r.R.retries, '| total', r.rows.total, '| deaths', r.bot.events.length);
  }
}
if (want('creator')) {
  console.log('\n== creator');
  const { ctx, page, errors } = await open();
  for (const k of 'jacob') await page.keyboard.press(k);
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(OUT, 'creator-title.png') });
  await page.keyboard.press('z'); await page.waitForTimeout(300);
  check(await page.evaluate(() => window.__gg.R.creator === true), 'typing JACOB on the title turns creator mode on');
  check(errors.length === 0, `no page errors ${errors.join(' | ')}`); await ctx.close();
}
if (want('touch')) {
  console.log('\n== touch');
  for (const [label, vp] of [['landscape', { width: 1024, height: 768 }], ['portrait', { width: 768, height: 1024 }]]) {
    const { ctx, page, errors } = await open({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    check(await page.evaluate(() => document.body.classList.contains('touch') && getComputedStyle(document.getElementById('pad')).display !== 'none'), `${label}: touch controls shown`);
    const fits = await page.evaluate(() => {
      const c = document.getElementById('game').getBoundingClientRect(), p = document.getElementById('pad').getBoundingClientRect(), b = document.getElementById('buttons').getBoundingClientRect();
      const over = (a, d) => !(a.right <= d.left || a.left >= d.right || a.bottom <= d.top || a.top >= d.bottom);
      return { w: c.width, inView: c.right <= innerWidth + 1 && c.bottom <= innerHeight + 1, overlap: over(c, p) || over(c, b), scroll: document.documentElement.scrollWidth > innerWidth };
    });
    check(fits.inView && !fits.overlap && !fits.scroll, `${label}: picture ${Math.round(fits.w)}px wide, in view, not under the controls`);
    const c = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.touchscreen.tap(c.x, c.y); await page.waitForTimeout(300);
    check(await page.evaluate(() => window.__gg.scene.name !== 'title'), `${label}: tapping the picture starts the game`);
    await page.evaluate(() => { window.__gg.dbg.speed = 8; }); await page.waitForTimeout(900);
    const a = await page.evaluate(() => { const r = document.getElementById('btnA').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    for (let i = 0; i < 12 && await page.evaluate(() => window.__gg.dlg.active || window.__gg.scene.name !== 'world'); i++) { await page.touchscreen.tap(a.x, a.y); await page.waitForTimeout(120); }
    check(await page.evaluate(() => window.__gg.scene.name === 'world' && !window.__gg.dlg.active), `${label}: A button gets through the dialogue`);
    await page.evaluate(() => { window.__gg.dbg.speed = 1; });
    const x0 = await page.evaluate(() => window.__gg.scene.px);
    await page.evaluate(() => {
      const pad = document.getElementById('pad'), r = pad.getBoundingClientRect();
      const ev = (t, dx) => pad.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', clientX: r.left + r.width / 2 + dx, clientY: r.top + r.height / 2, bubbles: true }));
      ev('pointerdown', 10); ev('pointermove', 60);
    });
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(OUT, `touch-${label}.png`) });
    const x1 = await page.evaluate(() => window.__gg.scene.px);
    await page.evaluate(() => { document.getElementById('pad').dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true })); });
    await page.waitForTimeout(200);
    const x2 = await page.evaluate(() => window.__gg.scene.px); await page.waitForTimeout(200);
    const x3 = await page.evaluate(() => window.__gg.scene.px);
    check(x1 > x0 + 15, `${label}: stick walks the hero (${Math.round(x0)} -> ${Math.round(x1)})`);
    check(x3 === x2, `${label}: letting go stops him`);
    await page.tap('#mute');
    check(await page.evaluate(() => document.getElementById('mute').textContent === 'SOUND: OFF'), `${label}: sound button mutes`);
    check(errors.length === 0, `${label}: no page errors ${errors.join(' | ')}`);
    await ctx.close();
  }
}
if (want('storage')) {
  console.log('\n== storage blocked');
  const { ctx, page, errors } = await open({}, () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
  await page.waitForTimeout(400);
  await page.keyboard.press('m'); await page.keyboard.press('z'); await page.waitForTimeout(400);
  check(await page.evaluate(() => window.__gg.scene.name !== 'title'), 'game starts with storage blocked');
  check(errors.length === 0, `no page errors ${errors.join(' | ')}`); await ctx.close();
}
await browser.close(); srv.close();
console.log(failed ? `\n${failed} check(s) FAILED` : '\nall checks passed');
process.exit(failed ? 1 : 0);
