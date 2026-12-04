// Does each second income line actually earn, and is "push" a free shortcut?
//   node tools/stream-check-v16.js [seeds=20] [months=48]
const TG = require('../test/load')(); const bots = require('../test/bots')(TG);
const fs = require('fs'); const path = require('path');
const SEEDS = Number(process.argv[2] || 20), MONTHS = Number(process.argv[3] || 48);
const pct = (x) => (Number.isFinite(x) ? (x * 100).toFixed(1) + '%' : '–');
const med = (a) => { if (!a.length) return NaN; const b = a.slice().sort((x, y) => x - y); return b[Math.floor((b.length - 1) / 2)]; };
const lines = [];
lines.push('v16 stream check: ' + SEEDS + ' seeds x ' + MONTHS + ' months. Off / Steady / Push on the second line. Same careful habits otherwise.');
lines.push('business          off cagr   steady    push    steady side $   push beats steady?');
const units = Object.keys(TG.CONFIG.businesses).filter((t) => t !== 'farm').concat(['farm:crops', 'farm:orchard', 'farm:cows']);
let fail = 0;
for (const unit of units) {
  const [type, ent] = unit.split(':');
  const tier = TG.CONFIG.businesses[type].tier;
  const CAP = { small: 250000, between: 600000, corp: 5000000 }[tier];
  const spec = TG.CONFIG.v16.biz[type];
  const run = (mode, s) => {
    const g = TG.Game.newGame({ seed: 4000 + s * 97 + unit.length * 13 + mode.length }); TG.G = g;
    g.cash = CAP; g.lastNW = TG.F.netWorth(g); const nw0 = g.cash;
    if (ent === 'orchard') g.listings.push(TG.P.gen(g, { kind: 'hillside', loc: 'rural' }));
    if (ent === 'cows') g.listings.push(TG.P.gen(g, { kind: 'ranch' }));
    const b = bots.startBiz(g, type, Object.assign({ check: true }, ent ? { ent } : {}));
    if (!b) return null;
    let side = 0;
    for (let i = 0; i < MONTHS; i++) {
      if (!g.businesses.includes(b)) { bots.resolveSmart(g); TG.Game.nextMonth(g); continue; }
      bots.careful(g, b);
      if (b.side) b.side.lv = mode === 'off' ? 0 : mode === 'push' ? 3 : (type === 'tech' && b.tech && b.tech.phase !== 'live' ? 0 : 2);
      TG.Game.nextMonth(g);
      if (g.businesses.includes(b)) {
        const h = b.hist[b.hist.length - 1];
        side += (h.lines[spec.line] || 0) + (h.lines['U-pick visits'] || 0);
      }
    }
    const nw1 = g.lastNW;
    return { cagr: nw1 > 0 && nw0 > 0 ? Math.pow(nw1 / nw0, 12 / MONTHS) - 1 : -1, side };
  };
  const modes = {};
  for (const mode of ['off', 'steady', 'push']) {
    const rows = [];
    for (let s = 1; s <= SEEDS; s++) { const r = run(mode, s); if (r) rows.push(r); }
    modes[mode] = { cagr: med(rows.map((r) => r.cagr)), side: med(rows.map((r) => r.side)), n: rows.length };
  }
  const beat = modes.push.cagr > modes.steady.cagr + 0.08;
  if (!(modes.steady.side > 500) && type !== 'tech') { fail++; console.log('WEAK', unit, modes.steady.side); }
  const name = unit.padEnd(16);
  const row = `${name} ${pct(modes.off.cagr).padStart(8)}  ${pct(modes.steady.cagr).padStart(8)}  ${pct(modes.push.cagr).padStart(8)}   ${Math.round(modes.steady.side).toLocaleString().padStart(12)}   ${beat ? 'YES' : 'no'}`;
  lines.push(row); console.log(row);
}
lines.push(fail ? fail + ' businesses had almost no second-line money on Steady.' : 'Every Steady run showed real money on the second line (tech may wait for launch).');
fs.writeFileSync(path.join(__dirname, 'stream-check-v16.txt'), lines.join('\n') + '\n');
console.log('wrote tools/stream-check-v16.txt');
if (fail) process.exit(1);
