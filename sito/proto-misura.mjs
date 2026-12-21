import { chromium } from '@playwright/test';
import { preview } from 'astro';
import { readdirSync } from 'node:fs';
const S = process.argv[2];
const srv = await preview({ root: '.', server: { port: 4390 }, logLevel: 'error' });
const b = await chromium.launch();
const temi = readdirSync('dist/temi');
const out = {};
await Promise.all([320, 360, 390].map(async (w) => {
  const p = await b.newPage({ viewport: { width: w, height: 844 }, deviceScaleFactor: w === 390 ? 2 : 1 });
  for (const v of ['A', 'B', 'C']) for (const t of temi) {
    await p.goto(`http://localhost:4390/temi/${t}/?variant=${v}`); await p.waitForTimeout(60);
    const r = await p.evaluate(() => ({ h: document.querySelector('.proto-mappa').offsetHeight, over: document.documentElement.scrollWidth - innerWidth }));
    (out[`${v} ${w}`] ??= []).push(r.h); if (r.over > 0) console.log('SCORRE', v, w, t, r.over);
    if (w === 390 && t === 'sanita') await p.locator('.proto-mappa').screenshot({ path: `${S}/proto-${v}.png` });
  }
}));
for (const [k, h] of Object.entries(out)) console.log(k, 'min', Math.min(...h), 'max', Math.max(...h), 'media', Math.round(h.reduce((a, c) => a + c) / h.length));
await b.close(); await srv.stop();
