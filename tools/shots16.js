// v16: open every business and confirm the second-income card. Save a few full shots.
// NODE_PATH=/tmp/pptr/node_modules node tools/shots16.js
const path = require('path'); const fs = require('fs');
const puppeteer = require('puppeteer-core');
const OUT = path.join(__dirname);
const ART = '/opt/cursor/artifacts';
const TYPES = ['cafe', 'foodtruck', 'bakery', 'salon', 'carwash', 'lawn', 'auto', 'gym', 'freight', 'brand', 'hotel', 'law', 'clinic', 'construction', 'factory', 'tech', 'franchise', 'farm'];
const SHOTS = ['cafe', 'farm', 'tech', 'factory', 'hotel'];
(async () => {
  fs.mkdirSync(ART, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewport({ width: 390, height: 844 });
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('[data-act="newGame"]');
  await page.click('[data-act="newGame"][data-arg="rich"]');
  await page.waitForFunction(() => window.TG && TG.G && TG.G.businesses);
  const report = [];
  for (const type of TYPES) {
    const info = await page.evaluate((type) => {
      const g = TG.G; g.cash = 80e6; g.settings.crime = true;
      const spec = TG.P.idealFor(type);
      const p = TG.P.gen(g, spec); g.listings.push(p);
      let ac = TG.P.acquire(g, p.id, 'cash');
      if (!ac || ac.ok === false) ac = TG.P.acquire(g, p.id, 'lease');
      if (!ac || ac.ok === false) return { bad: 'acquire ' + (ac && ac.msg) };
      const opts = type === 'farm' ? { ent: 'crops' } : {};
      const started = TG.B.start(g, type, p.id, opts);
      if (!started || !started.biz) return { bad: 'start ' + (started && started.msg) };
      const b = started.biz;
      if (TG.B.quickSetup) TG.B.quickSetup(g, b, true, 'standard');
      TG.V16.ensure(b);
      TG.UI.bizId = b.id; TG.UI.tab.biz = 'overview'; TG.UI.go('bizd');
      document.querySelectorAll('.toast').forEach((t) => t.remove());
      const card = document.querySelector('#sideCard');
      return { name: b.name, text: card ? card.innerText.slice(0, 280) : '', missing: !card };
    }, type);
    if (info.bad || info.missing) { report.push(type + ' FAIL ' + (info.bad || 'no card')); continue; }
    report.push(type + ' OK ' + info.text.replace(/\s+/g, ' ').slice(0, 90));
    if (SHOTS.includes(type)) {
      await page.evaluate(() => { const el = document.querySelector('#sideCard'); if (el) { el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -60); } document.querySelectorAll('.toast').forEach((t) => t.remove()); });
      await new Promise((r) => setTimeout(r, 120));
      const file = path.join(OUT, 'shots16-' + type + '.png');
      await page.screenshot({ path: file });
      fs.copyFileSync(file, path.join(ART, 'shots16-' + type + '.png'));
    }
  }
  console.log(report.join('\n'));
  console.log('ERRORS', errors.slice(0, 5));
  await browser.close();
  if (errors.length || report.some((r) => r.includes('FAIL'))) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
