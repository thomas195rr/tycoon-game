// v16: every business has its own second income line, old saves migrate, land can be leased.
// node test/v16.test.js
const TG = require('./load')(); const bots = require('./bots')(TG);
const fs = require('fs');
let pass = 0; const fails = [];
const ok = (c, msg) => { if (c) pass++; else { fails.push(msg); console.log('FAIL: ' + msg); } };

ok(TG.VERSION === 16, 'version is 16');
ok(fs.readFileSync('sw.js', 'utf8').includes('tycoon-app-v16'), 'service worker cache is v16');
const ids = Object.keys(TG.CONFIG.businesses);
ok(ids.length === 18, '18 businesses');
for (const id of ids) {
  const s = TG.CONFIG.v16.biz[id];
  ok(s && s.line && s.choices.length === 4 && s.help && s.primary, id + ' has a second income line with four settings');
  const h = TG.CONFIG.v12.help[id];
  ok(h && h.money && h.money.length > 40 && h.streams && h.streams.length >= 2, id + ' help explains the loop and both income lines');
}

{
  const g = TG.Game.newGame({ seed: 3, scenario: 'rich' }); g.cash = 2e6; TG.G = g;
  const b = bots.startBiz(g, 'cafe', { check: true });
  b.side.lv = 2;
  for (let i = 0; i < 6; i++) { bots.careful(g, b); b.side.lv = 2; TG.Game.nextMonth(g); }
  const got = b.hist.some((h) => (h.lines.Catering || 0) > 0);
  ok(got, 'a cafe on Steady catering shows Catering in the monthly lines');
  const g2 = TG.Game.newGame({ seed: 3, scenario: 'rich' }); g2.cash = 2e6; TG.G = g2;
  const b2 = bots.startBiz(g2, 'cafe', { check: true });
  for (let i = 0; i < 6; i++) { bots.careful(g2, b2); b2.side.lv = 0; TG.Game.nextMonth(g2); }
  ok(!b2.hist.some((h) => (h.lines.Catering || 0) > 0), 'catering off does not book catering revenue');
}

{
  const g = TG.Game.newGame({ seed: 9, scenario: 'rich' }); g.v = 15; g.cash = 1e6; TG.G = g;
  const b = bots.startBiz(g, 'salon', {});
  b.side = null; g.v = 15;
  const g2 = TG.Game.migrate(JSON.parse(JSON.stringify(g)));
  ok(g2.v === 16 && g2.v16notes && g2.v16notes.length >= 2, 'a v15 save gets a v16 note');
  ok(g2.businesses[0].side && g2.businesses[0].side.lv === 2, 'the second line comes on at Steady');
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

{
  const g = TG.Game.newGame({ seed: 6, settings: { crime: true } }); g.cash = 5e6; TG.G = g;
  const b = bots.startBiz(g, 'tech', { check: true });
  ok(b && b.tech, 'tech business started');
  if (b && b.tech) {
    b.tech.phase = 'live'; b.tech.users = 8000; b.side.lv = 2; b.rep = 60;
    for (let i = 0; i < 24; i++) { b.side.lv = 2; b.tech.phase = 'live'; if (b.tech.users < 2000) b.tech.users = 8000; TG.Game.nextMonth(g); }
    const spent = b.hist.some((h) => (h.lines['Enterprise sales'] || 0) < 0);
    const earned = b.hist.some((h) => (h.lines['Enterprise contracts'] || 0) > 0);
    ok(spent && earned, 'enterprise pitches cost money and a landed contract pays its own line');
  }
}

console.log(pass + ' passed, ' + fails.length + ' failed');
if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
