// v16 leftovers that still matter in v17: land lease, cache moved on, slider gone.
// node test/v16.test.js
const TG = require('./load')(); const bots = require('./bots')(TG);
const fs = require('fs');
let pass = 0; const fails = [];
const ok = (c, msg) => { if (c) pass++; else { fails.push(msg); console.log('FAIL: ' + msg); } };

ok(TG.VERSION === 17, 'version is 17');
ok(fs.readFileSync('sw.js', 'utf8').includes('tycoon-app-v17'), 'service worker cache is v17');
ok(TG.V16 && TG.V16.preview(null, { type: 'cafe' }) == null, 'the v16 second-line preview is off');

{
  const g = TG.Game.newGame({ seed: 3, scenario: 'rich' }); g.cash = 2e6; TG.G = g;
  const b = bots.startBiz(g, 'cafe', { check: true });
  for (let i = 0; i < 4; i++) { bots.careful(g, b); TG.Game.nextMonth(g); }
  ok(!b.hist.some((h) => (h.lines.Catering || 0) > 0), 'the old catering slider no longer books catering revenue');
}

{
  const g = TG.Game.newGame({ seed: 4 }); TG.G = g;
  const L = TG.RE.gen(g, 'land', { distressed: false }); g.re.listings = [L];
  g.cash = L.price * 1.2 + 100000;
  const r = TG.RE.buy(g, L.id, false, 360);
  ok(r && r.ok !== false && r.h && r.h.kind === 'land', 'can buy bare land' + (r && r.msg ? ' (' + r.msg + ')' : ''));
  const prev = TG.V16.setLease(g, r.h.id, 2);
  ok(prev.ok && prev.ask > 0 && prev.occ > 0.5 && prev.occ < 0.95, 'market ground rent shows the ask and the odds');
  let earned = 0;
  for (let i = 0; i < 8; i++) {
    r.h.ground = { rent: Math.round(prev.ask), since: g.month };
    TG.Game.nextMonth(g);
    earned += (g.lastReport && g.lastReport.inc && g.lastReport.inc['Ground rent']) || 0;
  }
  ok(earned > 0, 'ground rent is its own line in the money (' + Math.round(earned) + ')');
}

console.log(pass + ' passed, ' + fails.length + ' failed');
if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
