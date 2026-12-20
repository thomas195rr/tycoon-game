/* v17: real second divisions. The v16 Steady/Push/Off slider is gone.
   Each business can open a second side with its own setup, staff, gear, stock, price and money lines.
   Nothing on that side runs by itself without a manager (or you). */
(function () {
  const TG = globalThis.TG;
  if (TG.V17 && TG.V17._ready) return;
  const C = TG.CONFIG, U = TG.U, R = TG.R, F = TG.F;
  const V = TG.V17 = { _ready: true };

  // ---- balance: orchard, freight, cafe ----
  const orch = C.businesses.farm.farm.enterprises.orchard;
  orch.yield = 6.6;
  orch.frostSens = 1.1;
  orch.seasonalPerAcre = 190;
  orch.inputPerAcre = 300;
  if (C.markets.fruit) C.markets.fruit.base = 510;
  C.businesses.freight.freight.fuelPerLoad = 490;
  C.businesses.freight.freight.tollsPerLoad = 62;
  if (C.markets.freight) C.markets.freight.base = 2140;
  C.businesses.cafe.svc.ticket = 11.2;
  C.businesses.cafe.svc.cogs = 0.3;
  C.businesses.cafe.setupCost = 34000;

  V.spec = (b) => (b && C.v17.div[b.type]) || null;
  V.isFarm = (b) => b && b.type === 'farm';
  V.div2Role = (b, role) => { const s = V.spec(b); return s && s.roles && s.roles[role]; };
  V.div2Equip = (b, id) => { const s = V.spec(b); return s && (s.equip || []).find((x) => x.id === id); };
  V.ensure = (b) => {
    if (!b) return null;
    b.mainOn = b.mainOn !== false;
    if (V.isFarm(b)) {
      b.farmView = b.farmView || 'cows';
      b.stand = b.stand || { open: false, stock: 0 };
      return b;
    }
    const s = V.spec(b); if (!s) return null;
    if (!b.div2) b.div2 = { open: false, paused: false, ask: null, stock: 0, auto: true, jobs: [], offers: [], members: 0, ups: {}, last: {}, note: '', view: 'main' };
    b.div2.jobs = b.div2.jobs || [];
    b.div2.offers = b.div2.offers || [];
    b.div2.ups = b.div2.ups || {};
    b.div2.last = b.div2.last || {};
    return b.div2;
  };

  // roles and gear for the second division live beside the main ones
  const role0 = TG.S.roleDef;
  TG.S.roleDef = (b, role) => {
    const d2 = b && V.div2Role(b, role); if (d2) return d2;
    return role0(b, role);
  };
  const def0 = TG.E.def;
  TG.E.def = (b, typeId) => V.div2Equip(b, typeId) || def0(b, typeId);

  const hire0 = TG.S.hire;
  TG.S.hire = (g, b, cand, by) => {
    const e = hire0(g, b, cand, by);
    if (e && V.div2Role(b, e.role)) e.div2 = true;
    return e;
  };
  const buy0 = TG.E.buy;
  TG.E.buy = (g, b, typeId, tier, opts) => {
    const it = buy0(g, b, typeId, tier, opts);
    if (it && V.div2Equip(b, typeId)) it.div2 = true;
    return it;
  };

  V.setupCost = (g, b) => {
    const s = V.spec(b); if (!s) return 0;
    return Math.round(s.setup * g.world.priceIdx);
  };
  V.open = (g, b) => {
    V.ensure(b);
    if (V.isFarm(b)) return { ok: false, msg: 'The farm already has cows, crops and orchard. Move acres on the Land tab.' };
    if (b.div2.open) return { ok: false, msg: 'This division is already open.' };
    const cost = V.setupCost(g, b);
    if (g.cash < cost) return { ok: false, msg: `Setup costs ${U.money(cost)}.` };
    F.spend(g, cost, 'Division setup', b.id, true);
    b.div2.open = true; b.div2.paused = false; b.div2.view = 'div2';
    TG.rep.event(g, b, 'info', `Opened ${V.spec(b).name} at ${b.name}`, `Setup cost ${U.money(cost)}. Hire its staff, buy its gear and supplies, then it can earn.`);
    return { ok: true, cost };
  };
  V.openStand = (g, b) => {
    V.ensure(b);
    if (!V.isFarm(b)) return { ok: false };
    if (b.stand.open) return { ok: false, msg: 'The stand is already open.' };
    const cost = Math.round(C.v17.stand.setup * g.world.priceIdx);
    if (g.cash < cost) return { ok: false, msg: `Setup costs ${U.money(cost)}.` };
    F.spend(g, cost, 'Farm stand setup', b.id, true);
    b.stand.open = true;
    TG.rep.event(g, b, 'info', `Opened a farm stand at ${b.name}`, `Setup ${U.money(cost)}. Visitors buy fruit and crops in season.`);
    return { ok: true, cost };
  };
  V.setMain = (b, on) => { V.ensure(b); b.mainOn = !!on; };
  V.setDiv2 = (b, on) => { V.ensure(b); if (b.div2) b.div2.paused = !on; };
  V.buyUp = (g, b, id) => {
    const s = V.spec(b); const d = V.ensure(b); if (!s || !d.open) return { ok: false, msg: 'Open the division first.' };
    const up = (s.upgrades || []).find((x) => x.id === id); if (!up) return { ok: false };
    if (d.ups[id]) return { ok: false, msg: 'Already bought.' };
    const cost = Math.round(up.cost * g.world.priceIdx);
    if (g.cash < cost) return { ok: false, msg: `Costs ${U.money(cost)}.` };
    F.spend(g, cost, 'Division upgrades', b.id, true); d.ups[id] = true;
    return { ok: true, cost, txt: up.txt };
  };
  V.stockCap = (b) => {
    const s = V.spec(b); if (!s || !s.stock) return 0;
    let cap = s.stock.cap;
    for (const up of s.upgrades || []) if (b.div2 && b.div2.ups[up.id] && up.stock) cap += up.stock;
    return cap;
  };
  V.buyStock = (g, b, qty) => {
    const s = V.spec(b); const d = V.ensure(b); if (!s || !s.stock || !d.open) return 0;
    const unit = s.stock.unitCost * g.world.priceIdx;
    qty = Math.max(0, Math.min(Math.round(qty), V.stockCap(b) - (d.stock || 0)));
    if (qty * unit > Math.max(0, g.cash)) qty = Math.max(0, Math.floor(Math.max(0, g.cash) / unit));
    if (qty <= 0) return 0;
    F.spend(g, Math.round(qty * unit), s.stock.label, b.id);
    d.stock = (d.stock || 0) + qty; d.inM = (d.inM || 0) + qty;
    return qty;
  };
  V.suggestStock = (b) => {
    const s = V.spec(b); const d = b.div2; if (!s || !s.stock || !d || !d.open) return 0;
    let need = Math.max(d.need || 0, (d.last && d.last.served) || 0, 40);
    if (s.engine === 'jobs') {
      const q = U.sum(d.offers || [], (o) => o.needStock || 20) + U.sum(d.jobs || [], (j) => j.needStock || 20);
      need = Math.max(need, q, 80);
    } else {
      const cap = 200; need = Math.max(need, Math.min(V.stockCap(b) * 0.5, cap));
    }
    return Math.max(0, Math.round(Math.min(V.stockCap(b), need * 1.2) - (d.stock || 0)));
  };
  V.market = (g, b) => {
    const s = V.spec(b); if (!s) return 0;
    return (s.ticket || (s.members && s.members.fee) || 20) * g.world.priceIdx;
  };
  V.price = (g, b) => {
    const d = V.ensure(b); const mk = V.market(g, b);
    return d && d.ask != null ? d.ask : mk;
  };
  V.setPrice = (b, ask) => { const d = V.ensure(b); if (!d) return; d.ask = ask == null ? null : Math.max(0.5, Number(ask)); };
  V.priceR = (g, b) => { const mk = V.market(g, b); return mk > 0 ? V.price(g, b) / mk : 1; };
  V.demandF = (r) => (r > 1 ? Math.max(0.15, 1 - (r - 1) * 1.8) : 1 + (1 - r) * 0.45);

  const upFx = (b, key) => {
    const s = V.spec(b); let x = 0;
    for (const up of (s && s.upgrades) || []) if (b.div2 && b.div2.ups[up.id] && up[key]) x += up[key];
    return x;
  };
  V.staffOf = (b, role) => (b.staff || []).filter((e) => e.role === role);
  V.cap = (g, b) => {
    const s = V.spec(b); if (!s) return { cap: 0, staff: 0, eq: 0 };
    let staff = 0;
    for (const role in s.roles) {
      const rd = s.roles[role]; if (!rd.key) continue;
      for (const e of V.staffOf(b, role)) staff += rd.cap * TG.M.staffEff(e);
    }
    let eq = Infinity, any = false;
    for (const ed of s.equip || []) {
      if (ed.support) continue;
      const n = (b.equip || []).filter((x) => x.type === ed.id && !x.broken && x.broken !== 'destroyed');
      if (!n.length && ed.critical) { eq = 0; any = true; break; }
      if (n.length) { any = true; eq = Math.min(eq, U.sum(n, (it) => ed.cap * TG.E.out(it))); }
    }
    if (!any) eq = 0;
    let cap = Math.min(staff, eq);
    cap *= 1 + upFx(b, 'cap');
    return { cap: Math.max(0, cap), staff, eq: eq === Infinity ? 0 : eq };
  };
  V.demand = (g, b) => {
    const s = V.spec(b); if (!s) return 0;
    const moy = U.moy(g.month);
    const season = (s.season && s.season[moy]) || 1;
    const loc = 0.45 + 0.7 * (b.traffic || 0.5);
    let dmd = (s.demand || 0) * season * loc * Math.pow(Math.max(b.rep, 8) / 55, 0.85);
    dmd *= V.demandF(V.priceR(g, b));
    dmd *= 1 + upFx(b, 'demand');
    dmd *= TG.W.econMult(g, C.businesses[b.type].econSens || 0.5);
    return Math.max(0, dmd);
  };

  const restockDiv = (g, b) => {
    const s = V.spec(b); const d = b.div2; if (!s || !s.stock || !d.open || d.paused) return;
    d.inM = 0; d.usedM = 0;
    const h = TG.D.handler(g, b, 'stock');
    if (!h || d.auto === false) return; // no manager: you buy yourself
    const want = V.suggestStock(b);
    if (want > 0) V.buyStock(g, b, want);
  };

  const takeStock = (b, n) => {
    const d = b.div2; if (!V.spec(b).stock) return n;
    const u = Math.min(d.stock || 0, Math.max(0, n));
    d.stock -= u; d.usedM = (d.usedM || 0) + u; return u;
  };

  const missP = (b) => {
    const s = V.spec(b);
    return U.clamp((s.miss || 0.06) * (1 - upFx(b, 'missCut')), 0.01, 0.6);
  };

  function monthService(g, b, ctx) {
    const s = V.spec(b); const d = b.div2; const px = g.world.priceIdx;
    restockDiv(g, b);
    const cap = V.cap(g, b); const dmd = V.demand(g, b);
    d.need = Math.round(Math.min(cap.cap, dmd));
    let served = Math.min(cap.cap, dmd);
    let closed = null;
    if (s.stock) {
      if ((d.stock || 0) < 1 && dmd > 1) {
        const h = TG.D.handler(g, b, 'stock');
        closed = h ? 'nocash' : 'nomgr';
        served = 0;
        d.note = h ? 'Closed: no supplies (not enough cash to buy any).' : 'Closed: no supplies, no manager. Buy them yourself.';
      } else served = takeStock(b, served);
    }
    if (cap.staff < 0.2) { served = 0; d.note = 'No staff on this division. Hire its own people.'; }
    else if (cap.eq < 0.2) { served = 0; d.note = 'No working gear on this division. Buy its equipment.'; }
    const missed = !g._pv && served > 0 && R.chance(missP(b));
    if (missed) served *= 0.35;
    const ticket = V.price(g, b) * (1 + upFx(b, 'ticket'));
    const rev = Math.round(served * ticket);
    if (rev) F.earn(g, rev, s.name + ' sales', b.id);
    if (s.stock && d.stock > 0 && s.stock.spoil) {
      const spoil = d.stock * s.stock.spoil; d.stock = Math.max(0, d.stock - spoil);
    }
    if (s.space) F.spend(g, Math.round(s.space * 0.35 * px), s.name + ' space', b.id);
    for (const up of s.upgrades || []) if (d.ups[up.id] && up.monthly) F.spend(g, Math.round(up.monthly * px), s.name + ' upgrades', b.id);
    d.last = { rev, served: Math.round(served), cap: Math.round(cap.cap), demand: Math.round(dmd), missed, closed, profitHint: rev };
    if (!d.note) d.note = missed ? `A miss: ${s.missWhy} (${U.pct(missP(b), 0)} odds).` : `${Math.round(served).toLocaleString()} served at ${U.money(ticket)}.`;
    if (closed) d.note = d.note;
    ctx.div2 = d.last;
  }

  function monthMembers(g, b, ctx) {
    const s = V.spec(b); const d = b.div2; const M = s.members; const px = g.world.priceIdx;
    restockDiv(g, b);
    const cap = V.cap(g, b);
    const joinP = U.clamp((M.join + upFx(b, 'join')) * (0.5 + b.rep / 120) * V.demandF(V.priceR(g, b)), 0.02, 0.6);
    const leaveP = U.clamp((M.leave * (1 - upFx(b, 'leaveCut'))), 0.01, 0.3);
    const room = Math.max(0, cap.cap - (d.members || 0));
    let joined = 0;
    if (cap.staff >= 0.2 && cap.eq >= 0.2) {
      const want = Math.round(room * joinP * (0.6 + (b.traffic || 0.4)));
      joined = Math.max(0, want);
      if (!g._pv && R.chance(missP(b))) joined = Math.round(joined * 0.4);
    }
    const left = Math.round((d.members || 0) * leaveP);
    d.members = Math.max(0, (d.members || 0) + joined - left);
    if (s.stock) takeStock(b, Math.min(d.members, d.stock || 0) * 0.15);
    const fee = V.price(g, b) * (1 + upFx(b, 'ticket'));
    const rev = Math.round(d.members * fee);
    if (rev) F.earn(g, rev, s.name + ' fees', b.id);
    if (s.space) F.spend(g, Math.round(s.space * 0.35 * px), s.name + ' space', b.id);
    for (const up of s.upgrades || []) if (d.ups[up.id] && up.monthly) F.spend(g, Math.round(up.monthly * px), s.name + ' upgrades', b.id);
    d.last = { rev, served: Math.round(d.members), cap: Math.round(cap.cap), demand: Math.round(cap.cap), joined, left };
    d.note = `${Math.round(d.members)} clients on a retainer. ${joined} joined, ${left} left (${U.pct(leaveP, 0)} leave each month).`;
    ctx.div2 = d.last;
  }

  function makeOffers(g, b) {
    const s = V.spec(b); const d = b.div2; const J = s.jobs; const px = g.world.priceIdx;
    d.offers = (d.offers || []).filter((o) => o.until >= g.month);
    let n = R.int(J.n[0], J.n[1]) + Math.round(upFx(b, 'extraJob'));
    n = Math.max(1, n - d.offers.length);
    for (let i = 0; i < n; i++) {
      const value = Math.round(R.range(J.value[0], J.value[1]) * px * (1 + upFx(b, 'ticket')) * (0.75 + b.rep / 140));
      const months = R.int(J.months[0], J.months[1]);
      const crew = R.int(J.crew[0], J.crew[1]);
      const qty = b.type === 'brand' ? R.int(80, 400) : crew;
      const needStock = b.type === 'brand' ? Math.ceil(qty * 0.35) : Math.max(6, crew * 8);
      d.offers.push({ id: U.uid('j'), value, months, crew, qty, needStock, until: g.month + 1, name: quoteName(b.type) });
    }
  }
  const quoteName = (type) => ({
    construction: R.pick(['Kitchen remodel', 'Roof leak', 'Bathroom fix', 'Deck rebuild', 'Basement finish']),
    tech: R.pick(['Shop app', 'Booking site', 'Inventory tool', 'Client portal', 'Field app']),
    brand: R.pick(['Company hoodies', 'Team jerseys', 'Staff uniforms', 'Event tees', 'Clinic scrubs']),
    foodtruck: R.pick(['Office lunch', 'Wedding tacos', 'Festival booth', 'Birthday party', 'School fair']),
    hotel: R.pick(['Sales meeting', 'Wedding reception', 'Charity gala', 'Training day', 'Holiday party']),
  }[type] || 'Job');

  V.accept = (g, b, id, by) => {
    const d = V.ensure(b); if (!d || !d.open) return { ok: false, msg: 'Open the division first.' };
    const o = (d.offers || []).find((x) => x.id === id); if (!o) return { ok: false, msg: 'That quote is gone.' };
    const cap = V.cap(g, b);
    const busy = U.sum(d.jobs, (j) => j.crew);
    if (busy + o.crew > cap.cap + 0.2) return { ok: false, msg: 'Not enough staff or gear for this job.' };
    if (V.spec(b).stock && (d.stock || 0) < Math.max(4, o.needStock || 8)) return { ok: false, msg: 'Not enough supplies for this job.' };
    d.offers = d.offers.filter((x) => x.id !== id);
    d.jobs.push({ id: o.id, name: o.name, value: o.value, left: o.months, months: o.months, crew: o.crew, qty: o.qty, needStock: o.needStock, late: 0 });
    TG.rep.decision(g, b, by || 'You', `Took ${o.name} for ${U.money(o.value)} (${o.months} mo)`, 'ok');
    return { ok: true };
  };
  V.decline = (b, id) => { const d = V.ensure(b); d.offers = (d.offers || []).filter((x) => x.id !== id); };

  function monthJobs(g, b, ctx) {
    const s = V.spec(b); const d = b.div2; const px = g.world.priceIdx;
    restockDiv(g, b);
    if (!g._pv) makeOffers(g, b);
    const h = TG.D.handler(g, b, 'stock') || TG.D.handler(g, b, 'hire');
    // GM / HR may take a sensible quote. No manager: quotes wait for you.
    if (h && !g._pv) {
      for (const o of (d.offers || []).slice()) {
        const cap = V.cap(g, b); const busy = U.sum(d.jobs, (j) => j.crew);
        if (busy + o.crew <= cap.cap + 0.2 && o.value > o.crew * 1200) V.accept(g, b, o.id, h.label);
      }
    }
    const cap = V.cap(g, b);
    let rev = 0, done = 0, lateN = 0;
    for (const j of d.jobs) {
      const need = j.crew;
      if (cap.cap + 0.05 < need) { j.late++; j.left++; lateN++; continue; }
      if (s.stock) takeStock(b, Math.max(2, j.needStock || j.crew * 4));
      j.left--;
      if (j.left <= 0) {
        let pay = j.value;
        const slipped = j.late > 0 || (!g._pv && R.chance(missP(b)));
        if (slipped) { pay = Math.round(pay * (1 - (s.jobs.late || 0.2))); lateN++; }
        F.earn(g, pay, s.name + ' jobs', b.id); rev += pay; done++;
        j.done = true;
      }
    }
    d.jobs = d.jobs.filter((j) => !j.done);
    if (s.space) F.spend(g, Math.round(s.space * 0.35 * px), s.name + ' space', b.id);
    for (const up of s.upgrades || []) if (d.ups[up.id] && up.monthly) F.spend(g, Math.round(up.monthly * px), s.name + ' upgrades', b.id);
    d.last = { rev, served: done, cap: Math.round(cap.cap), demand: (d.offers || []).length, jobs: d.jobs.length, late: lateN };
    d.note = h ? `${d.jobs.length} job(s) underway, ${done} paid this month.` : `${(d.offers || []).length} quote(s) waiting. No manager: you accept jobs yourself.`;
    if (lateN) d.note += ` ${lateN} ran late or were cut (${U.pct(missP(b), 0)} miss odds).`;
    ctx.div2 = d.last;
  }

  V.month = (g, b, ctx) => {
    V.ensure(b);
    if (V.isFarm(b)) return farmStand(g, b);
    const s = V.spec(b); const d = b.div2; if (!s || !d || !d.open || d.paused) { if (d) d.note = d.open ? 'This division is paused.' : ''; return; }
    d.note = '';
    if (s.engine === 'jobs') return monthJobs(g, b, ctx);
    if (s.engine === 'members') return monthMembers(g, b, ctx);
    return monthService(g, b, ctx);
  };

  function farmStand(g, b) {
    if (!b.stand || !b.stand.open) return;
    const lines = (b.m && b.m.lines) || {};
    const keys = ['Fruit sales', 'Crop sales'];
    const goods = keys.reduce((s, k) => s + Math.max(0, lines[k] || 0), 0);
    const moy = g.month % 12;
    if (!(goods > 0) || moy < 5 || moy > 9) { b.stand.note = 'The stand sells in harvest months.'; return; }
    const share = C.v17.stand.share;
    let moved = 0;
    for (const k of keys) {
      const have = Math.max(0, lines[k] || 0); if (!(have > 0)) continue;
      const take = have * share; F.earn(g, -take, k, b.id); moved += take;
    }
    const sold = moved * 0.82;
    const rev = Math.round(sold * (1 + C.v17.stand.premium));
    const waste = Math.round((moved - sold) * 0.8);
    if (rev) F.earn(g, rev, 'Farm stand', b.id);
    if (waste) F.spend(g, waste, 'Stand waste', b.id);
    b.stand.last = { rev, waste }; b.stand.note = `Stand sold ${U.money(rev)}. Waste ${U.money(waste)}.`;
  }

  V.quick = (g, b) => {
    const s = V.spec(b); const d = V.ensure(b); if (!s || !d.open) return { ok: false };
    for (const ed of s.equip || []) {
      if (TG.E.count(b, ed.id) < 1) TG.E.buy(g, b, ed.id, 'standard');
    }
    for (const role in s.roles) {
      const have = V.staffOf(b, role).length;
      const want = s.roles[role].key ? (s.engine === 'jobs' ? 3 : 2) : 1;
      for (let i = have; i < want; i++) {
        const pool = TG.S.poolFor(g, b, role); if (!pool.length) break;
        const best = pool.slice().sort((x, y) => y.skillSeen - x.skillSeen)[0];
        TG.S.hire(g, b, best);
      }
    }
    if (s.stock) V.buyStock(g, b, Math.max(V.suggestStock(b), Math.round(V.stockCap(b) * 0.45)));
    if (TG.D) TG.D.syncTargets(b);
    return { ok: true };
  };

  // pause the main division: skip its month, keep shared bills.
  // The second division runs in the same month, before the books close.
  const monthM0 = TG.M.month;
  TG.M.month = (g, b, ctx) => {
    V.ensure(b);
    if (b.mainOn === false) {
      ctx.cap = 0; ctx.served = 0; ctx.demand = 0; ctx.util = 0;
      ctx.note = 'Main division is paused. Shared rent and managers still cost money.';
    } else monthM0(g, b, ctx);
    V.month(g, b, ctx);
  };

  // clinic license months skip the model; run the second division first so it lands in this month's books
  const monthB0 = TG.B.month;
  TG.B.month = (g, b) => {
    if (b.licensePending > 0) V.month(g, b, {});
    return monthB0(g, b);
  };

  // managers: hire second-division targets; buy its supplies
  const manage0 = TG.D.manage;
  TG.D.manage = (g, b) => {
    manage0(g, b);
    V.ensure(b);
    const d = b.div2; const s = V.spec(b);
    if (!s || !d || !d.open || d.paused) return;
    const h = TG.D.handler(g, b, 'hire');
    if (h) {
      if (!b.target) TG.D.syncTargets(b);
      for (const role in s.roles) {
        const have = V.staffOf(b, role).length;
        const want = Math.max(b.target[role] || 0, s.roles[role].key ? 1 : 0);
        let missing = want - have;
        while (missing > 0) {
          const pool = TG.S.poolFor(g, b, role); if (!pool.length) break;
          const cand = TG.D.bestCand(pool, 'ok'); if (!cand) break;
          TG.S.hire(g, b, cand, h.label); missing--;
        }
      }
    }
  };

  // help pages
  if (C.v12 && C.v12.help) {
    for (const id in C.v17.div) {
      const s = C.v17.div[id]; const h = C.v12.help[id]; if (!h) continue;
      h.money = `${s.main}: the side you start with. ${s.name}: ${s.help}`;
      h.streams = [`${s.main} (open when you start the business)`, `${s.name}: open it yourself. Setup, staff, gear and supplies are extra. Either side can be the main money maker.`];
      h.start = (h.start || []).concat([`Open ${s.name} when you can pay the setup`, `Hire its staff and buy its gear`, `Buy its supplies (a GM can reorder)`]);
    }
    const fh = C.v12.help.farm;
    if (fh) {
      fh.money = 'Cows, crops and orchard are three sides of the same farm. Run one, two or all three. A farm stand can sell some harvest to visitors.';
      fh.streams = ['🐄 Cows: milk and beef', '🌾 Crops: plant and harvest', '🍎 Orchard: trees take years, then fruit pays', '🧺 Farm stand: optional, needs its own setup'];
    }
  }

  // kill the v16 slider so it cannot pay twice
  if (TG.V16) {
    TG.V16.hold = () => {};
    TG.V16.settle = () => {};
    TG.V16.preview = () => null;
    TG.V16.lv = () => 0;
  }

  V.migrate = (g) => {
    const notes = [];
    for (const b of g.businesses || []) {
      V.ensure(b);
      if (b.side) { b.side.lv = 0; b.side.legacy = true; }
      if (b.div2) { b.div2.open = false; b.div2.paused = false; }
      b.mainOn = true;
    }
    notes.push('Each business can now open a real second division. The old Steady / Push / Off slider is gone. The second division starts closed: open it, pay the setup, then hire and buy its gear.');
    notes.push('The farm still runs cows, crops and orchard as separate sides. A farm stand is optional and needs its own setup.');
    notes.push('Profit is the headline number on business tiles and reports. Revenue is still there if you tap.');
    g.v17notes = notes; g.v = 17;
  };
  const mig0 = TG.Game.migrate;
  TG.Game.migrate = (g) => { mig0(g); if ((g.v || 0) < 17) V.migrate(g); return g; };

  const start0 = TG.B.start;
  TG.B.start = (g, type, propId, opts) => {
    const r = start0(g, type, propId, opts);
    if (r && r.biz) V.ensure(r.biz);
    return r;
  };
})();
