// v17 screenshots: division switcher, construction/tech/clothing second divisions, profit headlines.
const path = require('path'); const fs = require('fs');
const puppeteer = require('puppeteer-core');
const ART = '/opt/cursor/artifacts';
(async () => {
  fs.mkdirSync(ART, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewport({ width: 390, height: 844 });
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'));
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await page.reload();
  await page.waitForSelector('[data-act="newGame"]');
  await page.click('[data-act="newGame"][data-arg="rich"]');
  await page.waitForFunction(() => window.TG && TG.G);

  async function openBiz(type) {
    return page.evaluate((type) => {
      const g = TG.G; g.cash = 80e6;
      const p = TG.P.gen(g, TG.P.idealFor(type)); g.listings.push(p);
      let ac = TG.P.acquire(g, p.id, 'cash');
      if (!ac || ac.ok === false) ac = TG.P.acquire(g, p.id, 'lease');
      const started = TG.B.start(g, type, p.id, type === 'farm' ? { ent: 'mixed' } : {});
      const b = started.biz; TG.B.quickSetup(g, b, true, 'standard');
      if (type !== 'farm') { TG.V17.open(g, b); TG.V17.quick(g, b); b.div2.view = 'div2'; }
      for (let i = 0; i < 4; i++) {
        if (b.div2 && b.div2.open) {
          TG.V17.buyStock(g, b, TG.V17.suggestStock(b) || 20);
          if (TG.V17.spec(b) && TG.V17.spec(b).engine === 'jobs') for (const o of (b.div2.offers || []).slice()) TG.V17.accept(g, b, o.id, 'You');
        }
        TG.Game.nextMonth(g);
      }
      TG.UI.bizId = b.id; TG.UI.tab.biz = 'overview'; TG.UI.go('bizd');
      document.querySelectorAll('.toast,.modal').forEach((t) => t.remove());
      return { name: b.name, profit: b.hist.length ? b.hist[b.hist.length - 1].profit : null, view: b.div2 && b.div2.view, switcher: !!document.querySelector('#divSwitch') };
    }, type);
  }

  const shots = [
    ['construction', 'construction_home_service.png'],
    ['tech', 'tech_client_services.png'],
    ['brand', 'clothing_custom_orders.png'],
    ['cafe', 'cafe_catering_kitchen.png'],
    ['farm', 'farm_division_switcher.png'],
  ];
  for (const [type, file] of shots) {
    const info = await openBiz(type);
    await page.screenshot({ path: path.join(ART, file), fullPage: false });
    console.log(type, info);
  }

  await page.evaluate(() => { TG.UI.go('home'); document.querySelectorAll('.toast,.modal').forEach((t) => t.remove()); });
  await page.screenshot({ path: path.join(ART, 'home_profit_headlines.png'), fullPage: false });

  await page.evaluate(() => {
    const b = TG.G.businesses[0]; TG.UI.bizId = b.id; TG.UI.tab.biz = 'overview';
    if (b.div2) b.div2.view = 'main';
    TG.UI.go('bizd');
    document.querySelectorAll('.toast,.modal').forEach((t) => t.remove());
  });
  await page.screenshot({ path: path.join(ART, 'business_profit_headline.png'), fullPage: false });

  await browser.close();
  if (errors.length) { console.error(errors); process.exit(1); }
  console.log('shots saved');
})().catch((e) => { console.error(e); process.exit(1); });
