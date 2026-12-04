/* v16: each business has its own second income line. Old saves get a one-time note.
   A second load of this file does nothing, so the month cannot run the new line twice. */
(function () {
  const TG = globalThis.TG;
  if (TG.V16 && TG.V16._ready) return;
  const C = TG.CONFIG, U = TG.U, R = TG.R, F = TG.F, M = TG.M;
  const V = TG.V16 = { _ready: true };
  const BIZ = () => C.v16.biz;

  // mature orchards were paying less than the care, frost and the years of young trees
  const orch = C.businesses.farm.farm.enterprises.orchard;
  orch.yield = 5.5;
  orch.frostSens = 1.15;

  // a researched app with a fair price can grow; enterprise deals are the second line
  const T = C.businesses.tech.tech;
  T.organic = 0.05; T.orgFloor = 480; T.churnBase = 0.038; T.arpu = 13;

  V.spec = (b) => BIZ()[b.type] || null;
  V.lv = (b) => {
    const s = V.spec(b); if (!s) return 0;
    const lv = b.side && b.side.lv;
    return lv == null ? (s.start == null ? 2 : s.start) : U.clamp(lv | 0, 0, 3);
  };
  V.ensure = (b) => {
    const s = V.spec(b); if (!s) return null;
    b.side = b.side || {};
    if (b.side.lv == null) b.side.lv = s.start == null ? 2 : s.start;
    return b.side;
  };

  const skillOf = (b) => {
    const d = C.businesses[b.type]; const kr = M.keyRole(d);
    const list = kr ? b.staff.filter((e) => e.role === kr) : b.staff;
    if (!list.length) return 50;
    return U.avg(list, (e) => e.skill);
  };
  const primaryUnit = (g, b, ctx) => {
    if (TG.PR && TG.PR.hasPrice && TG.PR.hasPrice(b) && TG.PR.market) { const mkt = TG.PR.market(g, b); if (mkt > 1) return mkt; }
    const lines = (b.m && b.m.lines) || {};
    let rev = 0;
    for (const k in lines) if (lines[k] > 0 && k !== (V.spec(b) || {}).line) rev += lines[k];
    const n = Math.max(1, ctx.served || ctx.cap || 1);
    if (rev > n) return rev / n;
    const d = C.businesses[b.type];
    return ((d.svc && d.svc.ticket) || 30) * g.world.priceIdx;
  };

  V.fill = (g, b, ctx, spec, lv) => {
    let fill = 0.58 + 0.28 * (b.rep / 100) + 0.12 * ((skillOf(b) - 50) / 50);
    if (lv === 3) fill *= 0.72;
    if (lv === 1) fill = Math.min(0.95, fill * 1.08);
    const w = (ctx && ctx.weather) || { sev: 0 };
    if (spec.quirk === 'weather') fill *= Math.max(0.3, 1 - 0.65 * (w.sev || 0));
    if (spec.quirk === 'fridge') {
      const fr = (b.equip || []).find((e) => e.type === 'fridge');
      if (fr && fr.broken) fill *= 0.35;
    }
    if (spec.quirk === 'morale') {
      const mor = b.staff.length ? U.avg(b.staff, (e) => e.morale) : 55;
      fill *= 0.65 + 0.35 * (mor / 100);
    }
    if (spec.quirk === 'rep') fill *= b.rep >= 48 ? 1 : 0.4;
    if (spec.quirk === 'idlecrew') { const u = ctx.util || 1; if (u < 0.75) fill = Math.min(1, fill * 1.3); }
    if (spec.quirk === 'snow') { const m = g.month % 12; if (m === 0 || m === 1 || m === 11) fill = Math.min(1, fill + 0.1); }
    return U.clamp(fill, 0.12, 0.97);
  };

  V.preview = (g, b) => {
    const spec = V.spec(b); if (!spec) return null;
    const lv = V.lv(b); const ctx = b.lastCtx || {};
    const px = g.world.priceIdx;
    if (spec.engine === 'reserve') {
      const share = (spec.shares || C.v16.shares)[lv];
      const cap = ctx.cap || 0;
      const reserved = cap * share / Math.max(0.2, 1 - share);
      const fill = V.fill(g, b, ctx, spec, lv);
      const unit = primaryUnit(g, b, ctx);
      let ticket = unit * spec.mult;
      if (spec.winter) { const m = (g.month + 1) % 12; if (m === 0 || m === 1 || m === 11) ticket *= spec.winter; }
      const miss = C.v16.miss[lv];
      const expFill = fill * (1 - miss) + fill * 0.25 * miss;
      const rev = reserved * expFill * ticket;
      const cost = rev * spec.cogs;
      return { spec, lv, rev, cost, net: rev - cost, miss, why: missWhy(spec, lv), reserved, fill: expFill };
    }
    if (spec.engine === 'addon') {
      const conv = spec.conv[lv]; const n = ctx.served || 0;
      const fill = V.fill(g, b, ctx, spec, lv);
      const rev = n * conv * fill * spec.ticket * px;
      const cost = rev * spec.cogs;
      return { spec, lv, rev, cost, net: rev - cost, miss: lv === 3 ? 0.22 : 0.04, why: lv === 3 ? 'Pushing the shelf makes some people bring it back.' : 'Most buyers keep what they take home.' };
    }
    if (spec.engine === 'members') {
      const mem = (b.side && b.side.mem) || 0;
      const rev = mem * spec.fee * px;
      const cost = mem * spec.upkeep * px;
      return { spec, lv, rev, cost, net: rev - cost, miss: spec.leave[lv], why: 'Patients on a plan pay every month. Some leave. The odds are on the card.' };
    }
    if (spec.engine === 'deals') {
      const live = b.tech && b.tech.phase === 'live';
      const users = (b.tech && b.tech.users) || 0;
      const odds = U.clamp(0.05 + Math.min(0.28, users / 90000) + b.rep / 500, 0.04, 0.48) * (live ? 1 : 0.12) * (lv === 3 ? 0.65 : 1);
      const pitches = spec.pitch[lv];
      const pay = Math.min(spec.payCap, spec.payBase + users * spec.payPerUser) * px;
      const on = (b.side && b.side.deals || []).reduce((s, d) => s + d.pay, 0);
      return { spec, lv, rev: on, cost: pitches * spec.pitchCost * px, net: on - pitches * spec.pitchCost * px, miss: 1 - odds, why: live ? `About ${U.pct(odds, 0)} a pitch lands while you have ${Math.round(users).toLocaleString()} users.` : 'Almost no one signs before the app is launched.' };
    }
    if (spec.engine === 'markup') {
      const n = b.fr ? b.fr.locations.filter((l) => l.status === 'open').length : 0;
      const mk = spec.markup[lv];
      const sales = n * spec.base * px;
      return { spec, lv, rev: sales * mk, cost: sales * spec.ship, net: sales * (mk - spec.ship), miss: mk > 0.3 ? 0.04 * n : 0.005 * n, why: mk > 0.3 ? 'A high markup makes owners angry. Some close.' : 'Owners buy the required supplies at this markup.' };
    }
    if (spec.engine === 'idle') {
      const spare = Math.max(0, (ctx.cap || 0) - (ctx.demand || 0));
      const use = spare * spec.take[lv];
      const rev = use * 0.7 * spec.rate * px;
      return { spec, lv, rev, cost: rev * spec.cogs, net: rev * (1 - spec.cogs), miss: C.v16.miss[lv], why: 'Only workers who are not on a big job take these calls.' };
    }
    if (spec.engine === 'stand') {
      const lines = (b.m && b.m.lines) || {};
      const goods = (lines['Fruit sales'] || 0) + (lines['Crop sales'] || 0) + (lines['Milk sales'] || 0) + (lines['Cattle sales'] || 0);
      const share = spec.share[lv];
      const rev = goods * share * spec.premium * 0.7;
      return { spec, lv, rev, cost: rev * 0.15, net: rev * 0.85, miss: 0.12 + share, why: 'The stand price is higher. What visitors do not buy is wasted.' };
    }
    return null;
  };
  const missWhy = (spec, lv) => {
    if (spec.quirk === 'weather') return 'Bad weather cancels an event. The odds rise when you book more days.';
    if (spec.quirk === 'fridge') return 'A cancel, or spoiled trays if the fridge is broken.';
    if (spec.quirk === 'returns') return 'Some of the order comes back unsold.';
    if (spec.quirk === 'penalty') return 'Missing the lane pays the penalty out of the month.';
    if (spec.quirk === 'rep') return 'Groups cancel when reputation is low.';
    if (spec.quirk === 'morale') return 'A class is thin when coaches are unhappy.';
    if (spec.quirk === 'snow') return 'Winter adds snow work. A contract can still be rained out.';
    if (lv === 3) return 'Pushing this line leaves more of it empty.';
    return 'Some of the reserved work does not show up.';
  };

  const note = (b, spec, text) => { b.sideRep = b.sideRep || {}; b.sideRep[spec.name] = text; };

  V.hold = (g, b, ctx) => {
    const spec = V.spec(b); if (!spec || spec.engine !== 'reserve') return;
    V.ensure(b);
    const share = (spec.shares || C.v16.shares)[V.lv(b)];
    ctx.v16share = share;
    if (share > 0) ctx.down = U.clamp((ctx.down || 0) + share, 0, 0.8);
  };

  V.settle = (g, b, ctx) => {
    const spec = V.spec(b); if (!spec || ctx.closed) return;
    const side = V.ensure(b); const lv = V.lv(b); const px = g.world.priceIdx;
    if (spec.engine === 'reserve') return settleReserve(g, b, ctx, spec, side, lv, px);
    if (spec.engine === 'addon') return settleAddon(g, b, ctx, spec, side, lv, px);
    if (spec.engine === 'members') return settleMembers(g, b, ctx, spec, side, lv, px);
    if (spec.engine === 'deals') return settleDeals(g, b, ctx, spec, side, lv, px);
    if (spec.engine === 'markup') return settleMarkup(g, b, ctx, spec, side, lv, px);
    if (spec.engine === 'stand') return settleStand(g, b, ctx, spec, side, lv, px);
    if (spec.engine === 'idle') return settleIdle(g, b, ctx, spec, side, lv, px);
  };

  function settleIdle(g, b, ctx, spec, side, lv, px) {
    if (lv === 0) { note(b, spec, 'Service calls are off.'); return; }
    const spare = Math.max(0, (ctx.cap || 0) - (ctx.demand || 0));
    const use = spare * spec.take[lv];
    if (use < 0.4) { note(b, spec, 'The crew is on big jobs. Service calls need people who are not already booked.'); return; }
    const missed = R.chance(C.v16.miss[lv]);
    const fill = V.fill(g, b, ctx, spec, lv) * (missed ? 0.3 : 1);
    const rev = Math.round(use * fill * spec.rate * px);
    const cost = Math.round(rev * spec.cogs);
    if (rev) F.earn(g, rev, spec.line, b.id);
    if (cost) F.spend(g, cost, spec.costLine, b.id);
    side.last = { rev, cost, missed };
    note(b, spec, `${use.toFixed(1)} free workers took service calls${missed ? ', and a call fell through' : ''}.`);
  }
  function settleReserve(g, b, ctx, spec, side, lv, px) {
    const share = ctx.v16share || 0;
    if (!(share > 0) || !(ctx.cap > 0)) { note(b, spec, 'This line is off, or there was no room to reserve.'); return; }
    if (spec.needsMain && !(ctx.served > 0)) { note(b, spec, 'Nothing sold on the main line, so this line had nothing to send.'); return; }
    const reserved = ctx.cap * share / Math.max(0.2, 1 - share);
    let fill = V.fill(g, b, ctx, spec, lv);
    const missP = C.v16.miss[lv] * (spec.quirk === 'weather' ? (1 + ((ctx.weather && ctx.weather.sev) || 0)) : 1);
    const missed = R.chance(U.clamp(missP, 0, 0.85));
    if (missed) fill *= 0.25;
    let ticket = primaryUnit(g, b, ctx) * spec.mult;
    if (spec.winter) { const m = g.month % 12; if (m === 0 || m === 1 || m === 11) ticket *= spec.winter; }
    const units = reserved * fill;
    const rev = Math.round(units * ticket);
    let cost = Math.round(rev * spec.cogs);
    if (missed && spec.quirk === 'penalty') cost += Math.round(reserved * ticket * 0.35);
    if (missed && spec.quirk === 'returns') cost += Math.round(rev * 0.2);
    if (rev) F.earn(g, rev, spec.line, b.id);
    if (cost) F.spend(g, cost, spec.costLine, b.id);
    side.last = { rev, cost, missed };
    note(b, spec, `${Math.round(units).toLocaleString()} on ${spec.name.toLowerCase()} at about ${U.money(ticket)} each. ${missed ? 'A miss: ' + missWhy(spec, lv) : 'Filled about ' + U.pct(fill, 0) + ' of what you reserved.'}`);
  }
  function settleAddon(g, b, ctx, spec, side, lv, px) {
    const n = ctx.served || 0; if (!(n > 0) || lv === 0) { note(b, spec, lv === 0 ? 'This line is off.' : 'No customers to offer it to.'); return; }
    let conv = spec.conv[lv] * V.fill(g, b, ctx, spec, lv);
    const pushy = lv === 3 && R.chance(0.22);
    if (pushy) conv *= 0.5;
    const units = n * conv;
    const rev = Math.round(units * spec.ticket * px);
    let cost = Math.round(rev * spec.cogs);
    if (pushy) { cost += Math.round(rev * 0.35); b.rep = U.clamp(b.rep - 2, 0, 100); }
    if (rev) F.earn(g, rev, spec.line, b.id);
    if (cost) F.spend(g, cost, spec.costLine, b.id);
    side.last = { rev, cost, missed: pushy };
    note(b, spec, pushy ? 'Too pushy: some products came back and reputation slipped.' : `${Math.round(units).toLocaleString()} sold from the shelf.`);
  }
  function settleMembers(g, b, ctx, spec, side, lv, px) {
    if (b.licensePending > 0) return;
    const join = (ctx.served || 0) * spec.join[lv] * (0.55 + b.rep / 220);
    const leave = (side.mem || 0) * spec.leave[lv];
    side.mem = Math.max(0, (side.mem || 0) + join - leave);
    const rev = Math.round(side.mem * spec.fee * px);
    const cost = Math.round(side.mem * spec.upkeep * px);
    if (rev) F.earn(g, rev, spec.line, b.id);
    if (cost) F.spend(g, cost, spec.costLine, b.id);
    side.last = { rev, cost };
    note(b, spec, `${Math.round(side.mem).toLocaleString()} people on a plan. About ${Math.round(join)} joined and ${Math.round(leave)} left (${U.pct(spec.leave[lv], 0)} leave each month at this setting).`);
  }
  function settleDeals(g, b, ctx, spec, side, lv, px) {
    side.deals = side.deals || [];
    const live = b.tech && b.tech.phase === 'live';
    const users = (b.tech && b.tech.users) || 0;
    const pitches = spec.pitch[lv];
    const odds = U.clamp(0.05 + Math.min(0.28, users / 90000) + b.rep / 500, 0.04, 0.48) * (live ? 1 : 0.1) * (lv === 3 ? 0.65 : 1);
    let spent = 0, won = 0;
    for (let i = 0; i < pitches; i++) {
      const c = Math.round(spec.pitchCost * px); F.spend(g, c, 'Enterprise sales', b.id); spent += c;
      if (R.chance(odds)) {
        const pay = Math.round(Math.min(spec.payCap, spec.payBase + users * spec.payPerUser) * px);
        const impl = Math.round(pay * spec.impl); F.spend(g, impl, spec.costLine, b.id); spent += impl;
        side.deals.push({ left: spec.term, pay }); won++;
      }
    }
    let rev = 0;
    side.deals = side.deals.filter((d) => d.left > 0);
    for (const d of side.deals) { F.earn(g, d.pay, spec.line, b.id); rev += d.pay; d.left--; }
    side.last = { rev, cost: spent, won };
    note(b, spec, pitches ? `${pitches} pitch${pitches > 1 ? 'es' : ''}, about ${U.pct(odds, 0)} each to land. ${won} landed. ${side.deals.length} contracts paying.` : (side.deals.length ? `${side.deals.length} contracts still paying.` : 'No pitches this month.'));
  }
  function settleMarkup(g, b, ctx, spec, side, lv, px) {
    if (!b.fr) return;
    const open = b.fr.locations.filter((l) => l.status === 'open');
    const mk = spec.markup[lv]; if (!(mk > 0) || !open.length) { note(b, spec, mk > 0 ? 'No open shops to supply yet.' : 'Supply sales are off.'); return; }
    const sales = open.length * spec.base * px;
    const rev = Math.round(sales * mk);
    const cost = Math.round(sales * spec.ship);
    F.earn(g, rev, spec.line, b.id); F.spend(g, cost, spec.costLine, b.id);
    let angry = 0;
    if (mk > 0.3) for (const l of open) if (R.chance(0.04)) { l.status = 'closed'; angry++; b.rep = U.clamp(b.rep - 1, 0, 100); }
    side.last = { rev, cost, angry };
    note(b, spec, angry ? `${angry} owner${angry > 1 ? 's' : ''} closed rather than pay a ${U.pct(mk, 0)} markup.` : `${open.length} shops bought supplies at a ${U.pct(mk, 0)} markup.`);
  }
  function settleStand(g, b, ctx, spec, side, lv, px) {
    const lines = (b.m && b.m.lines) || {};
    const keys = ['Fruit sales', 'Crop sales', 'Milk sales', 'Cattle sales'];
    const goods = keys.reduce((s, k) => s + Math.max(0, lines[k] || 0), 0);
    const share = spec.share[lv];
    let moved = 0;
    if (share > 0 && goods > 0) {
      const want = goods * share;
      let left = want;
      for (const k of keys) {
        const have = Math.max(0, lines[k] || 0); if (!(have > 0) || left <= 0) continue;
        const take = Math.min(have, left);
        F.earn(g, -take, k, b.id); left -= take; moved += take;
      }
      const show = 0.55 + 0.35 * Math.min(1, (b.traffic || 0.4) * 1.4);
      const sold = moved * Math.min(0.95, show * (lv === 3 ? 0.7 : 1));
      const rev = Math.round(sold * (1 + spec.premium));
      const waste = Math.round((moved - sold) * 0.85);
      if (rev) F.earn(g, rev, spec.line, b.id);
      if (waste) F.spend(g, waste, spec.costLine, b.id);
      side.last = { rev, cost: waste, moved };
    }
    // u-pick: young and mature orchards both get visitors in season
    const acres = b.farm && b.farm.areas.orchard.acres || 0;
    const moy = g.month % 12;
    if (lv > 0 && acres > 2 && moy >= 5 && moy <= 9) {
      const age = b.farm.areas.orchard.age || 0;
      const prod = U.clamp(age / 30, 0.15, 1);
      const visits = acres * prod * (0.35 + (b.traffic || 0.3)) * (lv === 1 ? 0.6 : lv === 3 ? 1.3 : 1) * (b.rep / 60);
      const rev = Math.round(visits * spec.visit * px);
      const cost = Math.round(rev * 0.12);
      if (rev) F.earn(g, rev, 'U-pick visits', b.id);
      if (cost) F.spend(g, cost, 'U-pick supplies', b.id);
      note(b, spec, `Stand moved ${U.money(moved)} of wholesale onto the stand. U-pick brought ${U.money(rev)}.`);
    } else note(b, spec, share > 0 ? `Stand sold a share of the harvest at a higher price. Waste is what visitors skipped.` : 'The stand is closed.');
  }

  const month0 = M.month;
  M.month = (g, b, ctx) => {
    if (!g._pv) V.hold(g, b, ctx);
    month0(g, b, ctx);
    if (!g._pv) V.settle(g, b, ctx);
  };

  // ground rent for bare land: nothing until you (or a property manager) offer a lease
  const hm = TG.RE.holdingMonth;
  TG.RE.holdingMonth = (g, h, X) => {
    hm(g, h, X);
    if (!h || h.kind !== 'land' || h.flip || h.dev || h.mode === 'sale') return;
    if ((h.leaseLv == null || h.leaseLv === 0) && g.re && g.re.manager) h.leaseLv = 2;
    const lv = h.leaseLv | 0; if (!lv) return;
    const L = C.v16.land;
    const ask = TG.RE.value(g, h) * L.rate[lv] / 12;
    if (!h.ground) {
      if (R.chance(L.occ[lv])) h.ground = { rent: Math.round(ask), since: g.month };
      else { TG.rep.event(g, null, 'info', `No one took the ground lease on ${h.name}`, `You asked ${U.money(ask)} a month (${L.labels[lv]}). Odds a tenant shows up this month: ${U.pct(L.occ[lv], 0)}.`); return; }
    }
    if (R.chance(L.leave[lv])) { TG.rep.event(g, null, 'info', `Ground tenant left ${h.name}`, `They were paying ${U.money(h.ground.rent)}. Odds they leave in a month: ${U.pct(L.leave[lv], 0)}.`); h.ground = null; return; }
    X.earn(h.ground.rent, 'Ground rent');
    h.groundRent = h.ground.rent;
  };
  V.setLease = (g, id, lv) => {
    const h = g.re.holdings.find((x) => x.id === id); if (!h || h.kind !== 'land') return { ok: false };
    h.leaseLv = lv | 0;
    if (!h.leaseLv) h.ground = null;
    return { ok: true, ask: h.leaseLv ? TG.RE.value(g, h) * C.v16.land.rate[h.leaseLv] / 12 : 0, occ: C.v16.land.occ[h.leaseLv] || 0 };
  };

  // help pages: the loop and both ways the business makes money
  if (C.v12 && C.v12.help) for (const id in BIZ()) {
    const s = BIZ()[id]; const h = C.v12.help[id]; if (!h) continue;
    h.money = s.help;
    h.streams = [`${s.primary} (the main line)`, `${s.name}: ${s.choices[2]} is the sensible setting. Push can earn less because more of it falls through.`];
  }

  const start0 = TG.B.start;
  TG.B.start = (g, type, propId, opts) => {
    const r = start0(g, type, propId, opts);
    if (r && r.biz) V.ensure(r.biz);
    return r;
  };

  V.migrate = (g) => {
    const notes = [];
    for (const b of g.businesses || []) if (V.spec(b)) { V.ensure(b); if (BIZ()[b.type].start == null) b.side.lv = 2; }
    notes.push('Each business now has its own second way to make money. It is set to Steady. You can change it on the Now tab. The card shows the money and the odds before you switch.');
    notes.push('Tech can sell enterprise contracts after launch. A farm stand and u-pick sit beside the wholesale harvest. Bare land can be offered as a ground lease.');
    notes.push('A careful street corner can bank more of its profit. Reckless play still goes broke.');
    g.v16notes = notes; g.v = 16;
  };
  const mig0 = TG.Game.migrate;
  TG.Game.migrate = (g) => { mig0(g); if ((g.v || 0) < 16) V.migrate(g); return g; };
})();
