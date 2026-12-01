// Loads the published page once and checks it boots: node tools/live-check.mjs
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('https://biccyanzac-pixel.github.io/golden-glove/'); await p.waitForTimeout(2500);
const hooks = await p.evaluate(() => typeof window.__gg);
const drawn = await p.evaluate(() => { const c = document.getElementById('game'); const d = c.getContext('2d').getImageData(480, 180, 200, 40).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 180) n++; return n; });
await p.screenshot({ path: 'tools/results/live.png' });
console.log('errors:', errs.length ? errs : 'none', '| test hooks on live page:', hooks, '| title pixels drawn:', drawn);
await b.close();
