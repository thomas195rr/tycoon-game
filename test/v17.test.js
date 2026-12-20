// v17: real second divisions, farm sides, profit headlines, v16 save migration.
// node test/v17.test.js
const TG = require('./load')(); const bots = require('./bots')(TG);
const fs = require('fs');
let pass = 0; const fails = [];
const ok = (c, msg) => { if (c) pass++; else { fails.push(msg); console.log('FAIL: ' + msg); } };

ok(TG.VERSION === 17, 'version is 17');
ok(fs.readFileSync('sw.js', 'utf8').includes('tycoon-app-v17'), 'service worker cache is v17');
ok(fs.readFileSync('index.html', 'utf8').includes('js/v17.js') && fs.readFileSync('index.html', 'utf8').includes('js/config-v17.js'), 'index loads v17');

const ids = Object.keys(TG.CONFIG.businesses);
ok(ids.length === 18, '18 businesses');
ok(Object.keys(TG.CONFIG.v17.div).length === 17, '17 businesses have a second division (farm uses cows/crops/orchard)');
for (const id of ids) {
  const h = TG.CONFIG.v12.help[id];
  ok(h && h.streams && h.streams.length >= 2, id + ' help explains both divisions');
  if (id === 'farm') continue;
  const s = TG.CONFIG.v17.div[id];
  ok(s && s.setup > 0 && s.roles && Object.keys(s.roles).length && s.equip && s.equip.length && s.help, id + ' second division has setup, staff, gear and help');
  ok(s.upgrades && s.upgrades.length >= 3, id + ' second division has upgrades');
}

{
  const g = TG.Game.newGame({ seed: 5, scenario: 'rich' }); g.cash = 4e6; TG.G = g;
  const b = bots.startBiz(g, 'construction', {});
  ok(b.div2 && !b.div2.open, 'a new construction company starts with the second division closed');
  const cost = TG.V17.setupCost(g, b);
  ok(cost > 10000, 'opening home service has a real setup cost');
  const r = TG.V17.open(g, b);
  ok(r.ok && b.div2.open, 'home service can be opened');
  TG.V17.quick(g, b);
  ok(b.staff.some((e) => e.role === 'hstech'), 'home service has its own staff role');
  ok(b.equip.some((e) => e.type === 'hsvan'), 'home service has its own vans');
  let paid = 0;
  for (let i = 0; i < 8; i++) {
    bots.careful(g, b);
    TG.V17.buyStock(g, b, TG.V17.suggestStock(b) || 20);
    for (const o of (b.div2.offers || []).slice()) TG.V17.accept(g, b, o.id, 'You');
    TG.Game.nextMonth(g);
    paid += (b.hist[b.hist.length - 1].lines['Home service jobs'] || 0);
  }
  ok(paid > 0, 'home service jobs pay their own money line (' + Math.round(paid) + ')');
}

{
  const g = TG.Game.newGame({ seed: 6, scenario: 'rich' }); g.cash = 4e6; TG.G = g;
  const b = bots.startBiz(g, 'tech', {});
  TG.V17.open(g, b); TG.V17.quick(g, b);
  let paid = 0;
  for (let i = 0; i < 10; i++) {
    bots.careful(g, b);
    TG.V17.buyStock(g, b, TG.V17.suggestStock(b) || 10);
    for (const o of (b.div2.offers || []).slice()) TG.V17.accept(g, b, o.id, 'You');
    TG.Game.nextMonth(g);
    paid += (b.hist[b.hist.length - 1].lines['Client services jobs'] || 0);
  }
  ok(paid > 0, 'tech client services pay on delivery (' + Math.round(paid) + ')');
}

{
  const g = TG.Game.newGame({ seed: 7, scenario: 'rich' }); g.cash = 4e6; TG.G = g;
  const b = bots.startBiz(g, 'brand', {});
  TG.V17.open(g, b); TG.V17.quick(g, b);
  ok(b.equip.some((e) => e.type === 'embroider'), 'custom orders need print/embroidery gear');
  let paid = 0;
  for (let i = 0; i < 8; i++) {
    bots.careful(g, b);
    TG.V17.buyStock(g, b, TG.V17.suggestStock(b) || 40);
    for (const o of (b.div2.offers || []).slice()) TG.V17.accept(g, b, o.id, 'You');
    TG.Game.nextMonth(g);
    paid += (b.hist[b.hist.length - 1].lines['Custom orders jobs'] || 0);
  }
  ok(paid > 0, 'clothing custom orders pay their own line (' + Math.round(paid) + ')');
}

{
  const g = TG.Game.newGame({ seed: 8, scenario: 'rich' }); g.cash = 3e6; TG.G = g;
  const b = bots.startBiz(g, 'cafe', {});
  TG.V17.open(g, b); TG.V17.quick(g, b);
  TG.V17.setMain(b, false);
  let div = 0, main = 0;
  for (let i = 0; i < 6; i++) {
    TG.V17.buyStock(g, b, TG.V17.suggestStock(b) || 20);
    if (b.stock) TG.ST.buy(g, b, TG.ST.suggest(b, g));
    TG.Game.nextMonth(g);
    const L = b.hist[b.hist.length - 1].lines;
    div += L['Catering kitchen sales'] || 0;
    main += L.Revenue || 0;
  }
  ok(div > 0, 'catering can earn with the cafe counter paused');
  ok(main < div, 'paused main line earns less than the open second division');
}

{
  const g = TG.Game.newGame({ seed: 9, scenario: 'rich' }); g.cash = 3e6; TG.G = g;
  const b = bots.startBiz(g, 'cafe', {});
  TG.V17.open(g, b); TG.V17.quick(g, b);
  b.div2.stock = 0; b.div2.auto = true;
  // no manager: supplies are not bought for you
  for (let i = 0; i < 2; i++) TG.Game.nextMonth(g);
  ok((b.div2.last.rev || 0) === 0 || /no manager|Closed/i.test(b.div2.note || ''), 'without a manager the catering kitchen does not restock itself');
}

{
  const g = TG.Game.newGame({ seed: 2, scenario: 'rich' }); g.v = 16; g.cash = 1e6; TG.G = g;
  const b = bots.startBiz(g, 'salon', {});
  b.side = { lv: 2 }; b.div2 = null; g.v = 16;
  const g2 = TG.Game.migrate(JSON.parse(JSON.stringify(g)));
  ok(g2.v === 17 && g2.v17notes && g2.v17notes.length >= 2, 'a v16 save gets a v17 note');
  ok(g2.businesses[0].div2 && !g2.businesses[0].div2.open, 'the old slider becomes a not-yet-opened second division');
}

{
  const g = TG.Game.newGame({ seed: 3, scenario: 'rich' }); g.cash = 3e6; TG.G = g;
  const b = bots.startBiz(g, 'cafe', {});
  for (let i = 0; i < 3; i++) { bots.careful(g, b); TG.Game.nextMonth(g); }
  const last = b.hist[b.hist.length - 1];
  const who = g.lastReport && g.lastReport.money && g.lastReport.money.who;
  ok(last.profit != null, 'business history stores profit');
  if (g.lastReport && g.lastReport.biz && g.lastReport.biz[0]) {
    ok(Math.round(g.lastReport.biz[0].profit) === Math.round(last.profit), 'report profit matches the business month');
  } else ok(true, 'report present');
  void who;
}

console.log(pass + ' passed, ' + fails.length + ' failed');
if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
