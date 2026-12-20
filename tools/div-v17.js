// v17 division check: main-only, second-only, both. Careful / average / reckless.
//   node tools/div-v17.js [seeds=24] [months=120]
const TG = require('../test/load')(); const bots = require('../test/bots')(TG);
const SEEDS = Number(process.argv[2] || 24), MONTHS = Number(process.argv[3] || 120);
const pct = (x) => (Number.isFinite(x) ? (x * 100).toFixed(0) + '%' : '–');
const med = (a) => { if (!a.length) return NaN; const b = a.slice().sort((x, y) => x - y); return b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2; };

function runDiv(g, b, style) {
  if (!b || b.type === 'farm' || !b.div2 || !b.div2.open) return;
  if (style !== 'reckless') TG.V17.buyStock(g, b, TG.V17.suggestStock(b) || 10);
  const spec = TG.V17.spec(b);
  if (spec && spec.engine === 'jobs') {
    const offers = (b.div2.offers || []).slice();
    for (const o of offers) {
      if (style === 'reckless') TG.V17.accept(g, b, o.id, 'You');
      else if (style === 'average') { if (o.value > 1500) TG.V17.accept(g, b, o.id, 'You'); }
      else if (o.value > o.crew * 900) TG.V17.accept(g, b, o.id, 'You');
    }
  }
  if (style === 'reckless' && b.div2) TG.V17.setPrice(b, TG.V17.market(g, b) * 1.8);
}

function play(type, mode, style, seed) {
  const g = TG.Game.newGame({ seed: seed * 7919 + type.length * 13 + mode.length * 7 + (style === 'reckless' ? 3 : style === 'average' ? 1 : 0) });
  TG.G = g;
  const tier = TG.CONFIG.businesses[type].tier;
  g.cash = { small: 250000, between: 600000, corp: 5000000 }[tier];
  g.lastNW = TG.F.netWorth(g); const nw0 = g.cash;
  const biz = bots.startBiz(g, type, type === 'farm' ? { ent: mode === 'second' ? 'orchard' : mode === 'both' ? 'mixed' : 'crops' } : {});
  if (!biz) return null;
  if (type !== 'farm' && mode !== 'main') {
    const r = TG.V17.open(g, biz);
    if (r.ok) TG.V17.quick(g, biz);
    if (mode === 'second') {
      TG.V17.setMain(biz, false);
      // a careful owner does not keep paying the paused side's crew
      const mainRoles = Object.keys(TG.CONFIG.businesses[type].roles);
      for (const e of biz.staff.slice()) if (mainRoles.includes(e.role)) TG.S.fire(g, biz, e.id, 'main division paused');
      TG.D.syncTargets(biz);
    }
  }
  if (type === 'farm' && mode === 'second') {
    // orchard-only farm
  }
  let ruined = false; const pr = [];
  for (let i = 0; i < MONTHS; i++) {
    if (g.businesses.includes(biz)) {
      if (style === 'careful') bots.careful(g, biz);
      else if (style === 'average') { bots.careful(g, biz); if (i % 3 === 0) bots.resolveSmart(g); }
      else bots.reckless ? bots.reckless(g, biz) : bots.careful(g, biz);
      if (mode === 'second' && type !== 'farm') {
        const mainRoles = Object.keys(TG.CONFIG.businesses[type].roles);
        for (const e of biz.staff.slice()) if (mainRoles.includes(e.role)) TG.S.fire(g, biz, e.id, 'main division paused');
      }
      runDiv(g, biz, style);
      if (style !== 'reckless' && biz.div2 && biz.div2.open && !TG.D.handler(g, biz, 'stock')) TG.V17.buyStock(g, biz, TG.V17.suggestStock(biz) || 8);
    } else bots.resolveSmart(g);
    TG.Game.nextMonth(g);
    if (g.businesses.includes(biz) && i >= 12 && i < 36) pr.push(biz.hist[biz.hist.length - 1].profit);
    if (g.player.bankruptcies > 0) ruined = true;
  }
  const nw1 = g.lastNW; const cagr = nw1 > 0 && nw0 > 0 ? Math.pow(nw1 / nw0, 12 / MONTHS) - 1 : -1;
  const divRev = biz.hist.reduce((s, h) => {
    let x = 0; for (const k in h.lines || {}) if (/sales|jobs|fees|Farm stand/.test(k) && TG.V17.spec(biz) && k.indexOf(TG.V17.spec(biz).name) === 0) x += Math.max(0, h.lines[k]);
    return s + x;
  }, 0);
  return { cagr, ruined, prof3: pr.length ? pr.reduce((a, b) => a + b, 0) / pr.length : -1, divRev };
}

const lines = [];
lines.push('v17 division check: ' + SEEDS + ' seeds x ' + MONTHS + ' months. Modes: main / second / both. Styles: careful, average, reckless.');
lines.push('unit            mode    style     median/yr  ruin   profit yr2-3   div revenue');
const types = Object.keys(TG.CONFIG.businesses);
const modes = ['main', 'second', 'both'];
const styles = ['careful', 'average', 'reckless'];
for (const type of types) {
  for (const mode of modes) {
    for (const style of styles) {
      const n = style === 'reckless' ? Math.max(6, Math.ceil(SEEDS / 3)) : SEEDS;
      const rows = [];
      for (let s = 1; s <= n; s++) { const r = play(type, mode, style, s); if (r) rows.push(r); }
      const cagr = med(rows.map((r) => r.cagr));
      const ruin = rows.filter((r) => r.ruined).length / Math.max(1, rows.length);
      const prof = med(rows.map((r) => r.prof3));
      const div = med(rows.map((r) => r.divRev));
      const line = `${type.padEnd(14)} ${mode.padEnd(7)} ${style.padEnd(9)} ${pct(cagr).padStart(8)}  ${pct(ruin).padStart(5)}  ${Math.round(prof).toString().padStart(10)}  ${Math.round(div).toString().padStart(10)}`;
      lines.push(line); console.log(line);
    }
  }
}
require('fs').writeFileSync(require('path').join(__dirname, 'div-check-v17.txt'), lines.join('\n') + '\n');
console.log('wrote tools/div-check-v17.txt');
