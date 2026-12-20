/* ui-biz.js - business list and business detail: overview, staff, equipment, upgrades & insurance, marketing, ownership. */
(function () {
  const TG = globalThis.TG; const U = TG.U; const UI = TG.UI; const esc = UI.esc, m = UI.m;
  const biz = () => TG.B.get(TG.G, UI.bizId);

  UI.screens.biz = () => {
    const g = TG.G;
    let o = `<h2>🏢 Your businesses</h2>`;
    if (!g.businesses.length) o += `<div class="card">No businesses yet. ${UI.btn('🗺️ Find a property', 'go', 'market', 'pri')}</div>`;
    for (const b of g.businesses) o += UI.bizCard(b);
    const free = g.properties.filter((p) => !p.bizId);
    o += `<div class="btns">${UI.btn('➕ Start another business', 'go', 'market', 'pri')}${free.length ? UI.btn(`${free.length} empty propert${free.length > 1 ? 'ies' : 'y'}`, 'go', 'market') : ''}${UI.btn('👔 Managers & CEO', 'goMoreTab', 'mgr')}</div>`;
    return o;
  };

  UI.screens.bizd = () => {
    const g = TG.G, b = biz(); if (!b) { UI.screen = 'biz'; return UI.screens.biz(); }
    const d = TG.B.def(b);
    const tabs = [['overview', '📋 Now'], ['rep', '📊 Reports'], ['staff', '👥 Staff'], ['mgr', '🧑‍💼 Manager'], ['equip', '🛠️ Gear'], ['upg', '⬆️ Upgrades'], ['mkt', '📣 Ads']];
    if (TG.UI.modelPanel[d.model]) tabs.splice(2, 0, ['model', TG.UI.modelPanel[d.model].label]);
    tabs.push(['own', '🔑 Owner']);
    const t = UI.curTab('biz', 'overview');
    const body = { overview, rep: () => UI.reportsTab(g, b), staff, mgr, equip, upg, mkt, own, model: () => TG.UI.modelPanel[d.model].render(g, b) }[t] || overview;
    return `<div class="row sp"><h2>${d.icon} ${esc(b.name)}</h2>${UI.btn('◀ All', 'go', 'biz', 'sm')}</div>${UI.tabs('biz', tabs)}${body(g, b)}`;
  };

  // ---------- overview (icon-first) ----------
  const PR = () => TG.PR;
  const toneRep = (v) => (v >= 60 ? 'g' : v >= 35 ? 'y' : 'r');
  function overview(g, b) {
    const d = TG.B.def(b), lc = UI.lc(b); const h = b.hist; const last = h[h.length - 1];
    let o = `<div class="tiles">
      ${(() => { const v = last ? (last.profit != null ? last.profit : last.cash) : null; return UI.tile('t_profit', '💰', last ? (v >= 0 ? '+' : '−') + m(Math.abs(v)) : '–', 'Profit last month', last ? (v >= 0 ? 'g' : 'r') : '', last ? `Profit after wages, supplies, rent, loan payments and fees. Matches this business in the monthly money report. Cash change (includes buying machines): ${UI.signed(last.cash != null ? last.cash : last.profit).replace(/<[^>]+>/g, '')}. Revenue ${m(last.rev)}.` : 'Not open a full month yet.'); })()}
      ${UI.tile('t_rep', '⭐', Math.round(b.rep), 'Reputation', toneRep(b.rep), 'What customers think of you (0-100). Good quality and fair prices raise it.')}
      ${UI.tile('t_q', '🎯', lc.quality != null ? lc.quality : '–', 'Quality', lc.quality == null ? '' : toneRep(lc.quality), `Staff skill ${lc.skill != null ? lc.skill : '?'}, morale ${lc.morale != null ? lc.morale : '?'}, equipment condition.`)}
      ${(() => { const L = TG.B.live(g, b); const W = ((L && L.work) || []).filter((w) => w.cap > 0 || w.util >= 9); if (!W.length) return ''; const top = W.slice().sort((x, y) => y.util - x.util)[0]; const u = top.util >= 9 ? (top.brk ? 'all broken' : 'none owned') : Math.round(top.util * 100) + '%'; /* v9: say WHY there is no capacity */ return UI.tile('t_cap', top.i || '📊', u, 'Busiest: ' + top.t, top.util > 1 ? 'r' : top.util > 0.9 ? 'y' : 'g', `The busiest part of the business next month: ${top.t} at ${u} of what it can handle. Over 100% = lost sales, unhappy staff and fast wear. See every part under 💪 Work.`); })() || UI.tile('t_cap', '📊', lc.cap ? Math.round((lc.served || 0) / lc.cap * 100) + '%' : '–', 'Busy', lc.cap ? ((lc.served || 0) / lc.cap > 0.95 ? 'y' : 'g') : '', lc.cap ? `This month with your setup as it is now: about ${Math.round(lc.served || 0).toLocaleString()} of ${Math.round(lc.cap).toLocaleString()} possible (updates as soon as you change something). Customers wanted ${Math.round(lc.demand || 0).toLocaleString()}.` : '')}</div>`;
    if (b.licensePending > 0) o += `<div class="banner">⏳ License: ${b.licensePending} month(s) to go. No sales yet.</div>`;
    const cb = UI.closedBanner(g, b); o += cb;
    if (lc.note && !cb) o += `<div class="ev info">💡 <b>Next month:</b> ${esc(lc.note.replace(/^Ran out of stock/, "will run out of stock"))}</div>`;
    if (UI.sideCard) o += UI.sideCard(g, b);
    o += UI.todoCard(g, b); // v6: jobs nobody does for you (no manager)
    o += UI.stockCard(g, b);
    if (PR().hasPrice(b)) o += UI.priceCard(g, b);
    { const ss = UI.salesSummary(g, b); if (ss) o += `<div class="card">${ss}</div>`; }
    o += UI.fold('wk' + b.id, '💪 Work — tap for every team and machine', UI.workCard(g, b));
    o += UI.fold('pace' + b.id, '⚙️ Work pace', `<div class="card"><h3>⚙️ How it runs</h3>
      ${UI.irow('pace', '🏃', 'Work pace', null, 'Rush = more output, more wear and accidents. Careful = safer, less output.', ['careful', 'normal', 'rush'].map((p) => UI.btn({ careful: '🐢', normal: '🚶', rush: '🏃' }[p] + ' ' + p, 'bizPace', p, 'xs' + (b.pace === p ? ' pri' : ''))).join(''))}</div>`);
    o += `<div class="btns">${UI.btn('📊 Reports: this month, next month, forecast', 'tab', 'biz:rep', 'sm')}</div>`;
    return o;
  }
  UI.A.bizPace = (p) => { biz().pace = p; UI.refresh(); };
  UI.A.bizSet = (v, el) => { const b = biz(); b[el.dataset.k] = v; UI.toast('Updated.'); UI.refresh(); };

  // "this month" flow + "next month"
  UI.flowCard = (g, b) => {
    const f = b.flow; if (!f || !f.rows || !f.rows.length) return `<div class="card"><h3>📅 This month</h3><div class="mute">Press ▶ Next Month to see what happens.</div></div>`;
    const row = (x, i, pre) => { const key = pre + b.id + i; return `<div class="irow"><span class="dot ${x.c}"></span><span class="ic">${x.i}</span><span class="lb" data-act="tip" data-arg="${key}" data-nosave="1">${esc(x.t)}</span><span class="vl">${UI.fmtN(x.v, x.u)}</span>${x.why ? UI.tipBtn(key) : ''}${UI.tipLine(key, x.why)}</div>`; };
    return `<div class="card"><h3>📅 This month</h3>${f.rows.map((x, i) => row(x, i, 'fr')).join('')}</div>` + (f.next && f.next.length ? `<div class="card"><h3>🔮 Next month</h3>${f.next.map((x, i) => row(x, i, 'fn')).join('')}</div>` : '');
  };

  // price: market price next to yours
  UI.priceCard = (g, b) => {
    const mk = PR().market(g, b); const r = PR().ratio(g, b); const gd = PR().good(b) || {};
    const ask = b.ask != null ? b.ask : null; const dec = mk < 50 ? 2 : 0; const fmt = (v) => '$' + Number(v).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const kind = gd.kind === 'commodity' || b.farm ? 'Buyers can buy elsewhere: above market they buy less from you and unsold goods sit, spoil or rot.' : 'Above market: fewer customers and your reputation drops. Below market: more customers but less profit each.';
    return `<div class="card"><h3>🏷️ Price ${gd.icon || ''} <span class="mute">per ${esc(gd.unit || 'unit')}</span> ${UI.tipBtn('price' + b.id)}</h3>${UI.tipLine('price' + b.id, kind)}
      <div class="pricebox"><span class="mk">📉 Market ${fmt(mk)}</span><span class="mk">🏷️ You ${ask != null ? fmt(ask) : 'follow market'}</span>${UI.pill(PR().label(r) + (ask != null ? ` (${Math.round(r * 100)}%)` : ''), { g: 'good', y: 'warn', r: 'bad' }[PR().tone(r)])}</div>
      <div class="row" style="margin-top:8px"><input type="number" id="askIn" step="${dec ? '0.01' : '1'}" min="0" value="${(ask != null ? ask : mk).toFixed(dec)}">${UI.btn('✅ Set', 'askSet', null, 'sm pri')}${UI.btn('➖10%', 'askStep', '-1', 'sm')}${UI.btn('➕10%', 'askStep', '1', 'sm')}${UI.btn('= Market', 'askMkt', null, 'sm')}</div></div>`;
  };
  UI.A.askSet = () => { const b = biz(); const v = UI.num('askIn', 0); if (!(v > 0)) return UI.toast('Type a price.', true); const r = PR().set(TG.G, b, v); UI.toast(`Price set to ${m(r.price)}.`); UI.refresh(); };
  UI.A.askStep = (s) => { const g = TG.G, b = biz(); const cur = b.ask != null ? b.ask : PR().market(g, b); PR().set(g, b, cur * (1 + 0.1 * Number(s))); UI.refresh(); };
  UI.A.askMkt = () => { biz().ask = null; UI.toast('Following the market price.'); UI.refresh(); };

  // capacity = weakest link
  UI.linksCard = (g, b) => {
    const d = TG.B.def(b); const ctx = TG.B.ctx(g, b); const lc = UI.lc(b); let L = [];
    const cats = TG.CONFIG.equipCats;
    if (d.model === 'service') {
      const k = TG.M.models.service.caps(g, b, ctx);
      L.push({ i: '👥', t: 'Staff', v: k.keyCap, tip: 'What your key workers can handle. Hire, train, or buy tools that speed them up.' });
      for (const l of k.links) { const ed = TG.E.def(b, l.id); const c = (d.equipCatsLabel && d.equipCatsLabel[ed.cat]) || cats[ed.cat] || ['⚙️', ed.label]; L.push({ i: c[0], t: c[1], v: l.cap, tip: `${ed.label}s and anything in the same group. Buy more in Equipment.` }); }
      if (Number.isFinite(k.spaceCap)) L.push({ i: '📐', t: 'Space', v: k.spaceCap, tip: 'The most your building can fit. Needs a bigger property.' });
      if (Number.isFinite(k.supCap)) L.push({ i: '🧹', t: 'Helpers', v: k.supCap, tip: 'Support staff (cleaners, desk...).' });
      if (b.stock) L.push({ i: TG.ST.def(b).icon, t: 'Storage', v: TG.ST.cap(b), tip: 'How much stock fits. Run out and you turn customers away.' });
    } else if (b.farm) {
      const cv = TG.M.models.farm.cover(g, b, ctx); const f = b.farm;
      L.push({ i: '🚜', t: 'Tractors', v: cv.tcov * 100, u: '%', tip: `${cv.tcap.toFixed(1)} of ${cv.tneed.toFixed(1)} tractors' worth working.` });
      L.push({ i: '👩‍🌾', t: 'Farmhands', v: cv.hcov * 100, u: '%', tip: 'Enough hands for the land or herd?' });
      if (f.areas && f.areas.crops.acres > 0) { L.push({ i: '🌱', t: 'Planting', v: cv.pcov * 100, u: '%', tip: 'Tractors + planters.' }); L.push({ i: '🌾', t: 'Harvest', v: cv.hvcov * 100, u: '%', tip: 'Tractors + combines.' }); }
    } else if (b.tech) { L.push({ i: '🖥️', t: 'Servers', v: TG.E.capacity(b, 'server'), tip: 'Users your servers handle. More users than this = outages.' }); }
    else if (b.factory) { L.push({ i: '🏭', t: 'Lines', v: TG.E.capacity(b, 'line'), tip: 'Units per month your lines can make.' }); if (b.stock) L.push({ i: '🪨', t: 'Raw storage', v: TG.ST.cap(b), tip: 'Raw materials you can hold.' }); }
    if (!L.length) return '';
    const isPct = L[0].u === '%';
    const caps = L.map((x) => x.v); const mn = Math.min(...caps); const mx = Math.max(...caps.filter(Number.isFinite), 1);
    const dem = lc.demand;
    return `<div class="card"><h3>⛓️ What limits you ${UI.tipBtn('links' + b.id)}</h3>${UI.tipLine('links' + b.id, 'You can only serve as many as your weakest link. Fix the red one first: hire, buy equipment, add storage or move.')}
      ${L.map((x, i) => `<div class="link ${x.v === mn && (isPct ? x.v < 100 : true) ? 'weak' : ''}" data-act="tip" data-arg="ln${b.id}${i}" data-nosave="1"><span class="ico">${x.i}</span><span class="grow">${esc(x.t)}${UI.bar(x.v, isPct ? 100 : mx)}</span><b>${UI.fmtN(x.v, x.u)}</b></div>${UI.tipLine('ln' + b.id + i, x.tip)}`).join('')}
      ${dem != null && !isPct && d.model === 'service' ? `<div class="link"><span class="ico">🧲</span><span class="grow">Customers wanted</span><b>${Math.round(dem).toLocaleString()}</b></div>` : ''}</div>`;
  };
  // ---------- staff ----------
  const traitTxt = (e) => {
    const t = [];
    t.push(e.revealed && e.revealed.reliability ? `reliability ${e.reliability}` : 'reliability ?');
    t.push(e.revealed && e.revealed.honesty ? `honesty ${e.honesty}` : 'honesty ?');
    t.push(e.revealed && e.revealed.temper ? `temper ${e.temper}` : 'temper ?');
    if (e.trait) t.push(`style: ${e.trait === 'dishonest' && !(e.revealed && e.revealed.honesty) ? '?' : e.trait}`);
    return t.join(' · ');
  };
  // ---------- staff: work needed vs what the team can do, spare people, unfinished work ----------
  const spareTone = (sp) => (sp < 0.05 ? 'bad' : sp < 0.15 ? 'warn' : 'good');
  UI.staffWorkCard = (g, b) => {
    const C = TG.CONFIG, d = TG.B.def(b); const bl = TG.B.backlogMult(b); const unf = b.unf || 0;
    const W = UI.wk(b).filter((w) => w.kind === 'staff' && w.role);
    const risk = (C.unfinishedRisk && C.unfinishedRisk[b.type]) || 'accidents, unhappy customers and failed inspections';
    let o = `<div class="card"><h3>🧯 Work vs your team ${UI.tipBtn('uw' + b.id)}</h3>${UI.tipLine('uw' + b.id, `Every month some people call out sick or slack off (about ${U.pct(C.staff.calloutBase)} each; more if unreliable or unhappy). Spare people cover for them. With no spare, work is left undone and the odds of ${risk} go up until it is caught up.`)}
      <div class="tiles">${UI.tile('uwu' + b.id, '🧺', b.hist.length ? U.pct(unf) : '–', 'Left undone', unf > 0.05 ? 'r' : unf > 0 ? 'y' : 'g', 'Share of last month\'s work nobody got to.')}
      ${UI.tile('uwb' + b.id, '⚠️', bl > 1.01 ? '+' + Math.round((bl - 1) * 100) + '%' : 'normal', 'Extra risk from undone work', bl > 1.3 ? 'r' : bl > 1.01 ? 'y' : 'g', `Undone work raises the odds of ${risk}. It fades when the team catches up (no undone work for a month or two).`)}</div>`;
    if (!W.length) o += `<div class="mute">Press ▶ Next Month to see how much work there is.</div>`;
    for (const w of W) {
      const rd = TG.S.roleDef(b, w.role) || {}; const n = b.staff.filter((e) => e.role === w.role).length;
      const sp = w.load > 0 ? w.cap / w.load - 1 : 1; const k = 'sw' + b.id + w.role; const per = n ? w.cap / n : 0;
      const need15 = per > 0 && w.load > 0 ? Math.max(0, Math.ceil((w.load * 1.15 - w.cap) / per)) : 0;
      o += `<div class="link" data-act="tip" data-arg="${k}" data-nosave="1"><span class="ico">${w.i}</span><span class="grow"><b>${esc(rd.label || w.t)}</b> <span class="mute">x${n}</span>
        <div class="bar ${sp < 0 ? 'bad' : sp < 0.15 ? 'warn' : ''}"><i style="width:${Math.round(U.clamp(w.load / Math.max(1, w.cap), 0, 1) * 100)}%"></i></div>
        <small>needs ${N(w.load)} · can do ${N(w.cap)} ${esc(w.u)}${w.out ? ` · ${w.out} called out` : ''}${w.unf > 0 ? ` · <span class="bad">${U.pct(w.unf)} undone</span>` : ''}</small></span>${UI.pill(sp >= 0 ? U.pct(sp) + ' spare' : U.pct(-sp) + ' short', spareTone(sp))}</div>
        ${UI.tipLine(k, `${n} ${esc((rd.label || '').toLowerCase())}(s) can do ${N(w.cap)} ${w.u} a month; the work needs ${N(w.load)}. ${sp >= 0.15 ? 'Enough spare to cover a sick day or two.' : sp >= 0 ? `Thin: one person out means undone work. ${need15 ? `${need15} more would give 15% spare.` : ''}` : `Short: ${U.pct(-sp)} of the work can't get done even with everyone in. ${need15 ? `Hire ${need15} more for 15% spare.` : ''}`}`)}
        <div class="btns" style="margin:0 0 8px 48px">${UI.btn('➕ Hire ' + esc((rd.label || 'worker').toLowerCase()), 'hireRole', w.role, 'xs' + (sp < 0.05 ? ' pri' : ''))}</div>`;
    }
    return o + `<div class="mute">Payroll: ${m(TG.S.payroll(b))}/mo. Set how many to keep, and spare staff, in the 🧑‍💼 Manager tab.</div></div>`;
  };
  function staff(g, b) {
    const d = TG.B.def(b); const C = TG.CONFIG;
    if (!b.target) TG.D.syncTargets(b);
    const roles = Object.keys(d.roles).concat(b.div2 && b.div2.open && TG.V17 && TG.V17.spec(b) ? Object.keys(TG.V17.spec(b).roles) : []);
    const pay = TG.S.payroll(b); const mor = b.staff.length ? Math.round(U.avg(b.staff, (e) => e.morale)) : '–';
    let o = `<div class="tiles">${UI.tile('stN' + b.id, '👥', b.staff.length, 'People', '', 'Everyone on the crew, not counting managers.')}
      ${UI.tile('stP' + b.id, '💵', m(pay), 'Pay / month', '', 'Wages for the whole team, before payroll tax.')}
      ${UI.tile('stM' + b.id, '💛', mor, 'Morale', mor === '–' ? '' : mor >= 60 ? 'g' : mor >= 40 ? 'y' : 'r', 'Average mood. Low morale means more quitting.')}
      ${UI.tile('stR' + b.id, '⭐', Math.round(b.rep), 'Reputation', '', 'Customers. Held by your ads manager if you set a target.')}</div>`;
    o += UI.gmOpsCard(g, b);
    o += UI.staffWorkCard(g, b);
    // hire
    const hr = UI.S.hireRole && (d.roles[UI.S.hireRole] || C.specialists[UI.S.hireRole] || (TG.S.roleDef(b, UI.S.hireRole))) ? UI.S.hireRole : roles[0];
    const pool = TG.S.poolFor(g, b, hr);
    const roleLab = (r) => (d.roles[r] || TG.S.roleDef(b, r) || {}).label || r;
    o += `<div class="card" id="hireCard"><h3 style="margin-top:0">➕ Hire</h3><div class="row"><select data-change="hireRole">${roles.map((r) => `<option value="${r}"${r === hr ? ' selected' : ''}>${esc(roleLab(r))}${d.roles[r] ? '' : ' · 2nd division'}</option>`).join('')}<optgroup label="Managers & specialists">${Object.entries(C.specialists).map(([k, s]) => `<option value="${k}"${k === hr ? ' selected' : ''}>${esc(s.label)}${b.spec[k] ? ' (filled)' : ''}</option>`).join('')}</optgroup></select></div>
      <div class="mute">${esc((C.specialists[hr] || d.roles[hr] || TG.S.roleDef(b, hr) || {}).desc || '')}</div>
      ${UI.hrHiring(g, b, hr)}
      <div class="mute">${pool.length} applicant(s) this month. Skill shown is an interview estimate; a background check (${m(C.staff.backgroundCheck)}) reveals the truth.</div>`;
    for (const c of pool) o += `<div class="ev"><div class="row sp"><b>${esc(c.name)}</b><span>${m(c.wage)}/mo</span></div><div class="small">${c.trainee ? `<span class="pill">🌱 trainee: cheap, learns on the job</span> ` : ''}Skill ~${c.skillSeen}${c.revealed.honesty ? ` (true ${c.skill})` : ''} · ${c.years} yrs exp · attitude ${c.attitude} · ${c.persSeen ? `${TG.S.persDef(c).icon} ${TG.S.persDef(c).label}${c.persByHR ? ' (HR read)' : ''}` : '❓ personality unknown'} · 📈 market ~${m(TG.S.mv(g, b, Object.assign({}, c, { skill: c.skillSeen })))}</div><div class="mute">${traitTxt(c)}</div>${candInfo(g, b, c)}${UI.hrCand(c)}
      <div class="btns">${UI.btn('Hire', 'hire', c.id, 'sm pri')}${c.revealed.honesty ? '' : UI.btn(`Check ${m(C.staff.backgroundCheck)}`, 'bgCheck', c.id, 'sm')}</div></div>`;
    if (!pool.length) o += `<div class="ev warn">Nobody applied this month. Small labor pools make hiring slow; try next month or move to a bigger town.</div>`;
    o += `</div>`;
    // current team
    const specs = Object.entries(b.spec || {}).filter(([, e]) => e);
    const mh = TG.S.mgrHelpers(b); const kr = TG.M.keyRole(d); const krl = d.roles[kr] ? d.roles[kr].label.toLowerCase() : 'worker';
    const mgrLine = `<div class="ev info">🛠️ Managers order supplies; your crew works the site. ${mh.length ? `${mh.map((h) => `${esc(h.e.name)} (${esc(C.specialists[h.role].label)})`).join(' and ')} also work${mh.length > 1 ? '' : 's'} at ${Math.round(C.staff.mgrWorkFrac * 100)}% of a ${esc(krl)} each: +${TG.S.mgrW(b).toFixed(2)} ${esc(krl)}'s worth of work.` : `A GM also works at ${Math.round(C.staff.mgrWorkFrac * 100)}% of a ${esc(krl)}.`}</div>`;
    o += `<div class="card"><h3 style="margin-top:0">Managers & specialists</h3>${mgrLine}${specs.map(([r, e]) => empRow(b, e, TG.S.roleDef(b, r).label)).join('')}</div>`;
    if (UI.mgrSettings) o += UI.mgrSettings(g, b); // v12: GM job-offer setting + CEO keeps managers hired
    o += UI.fold('roster' + b.id, `👥 Full roster (${b.staff.length}) — tap to see everyone`, `<div class="card"><h3 style="margin-top:0">Staff (${b.staff.length}) ${UI.tipBtn('stLeg' + b.id)}</h3>${UI.tipLine('stLeg' + b.id, `⭐ skill = how good they are. 💵 what you pay; 📈 market = what other companies would pay them. 🎯 = chance per month another company hires them away (higher when you pay under market, when they are skilled, and for 📈 climbers). Personality: 🤝 loyal (stays cheap) · 🙂 steady · 📈 climber (chases pay) · ❓ not known yet (shows after ~3 months). 🌱 trainee = cheap, low skill, train them up. Tap Manage for training and raises.`)}<div class="small mute">🤝 loyal · 🙂 steady · 📈 climber · ❓ not known yet · 🎯 = chance they get hired away this month</div>${b.staff.length ? b.staff.slice().sort((x, y) => x.role.localeCompare(y.role) || y.skill - x.skill).map((e) => empRow(b, e, (TG.S.roleDef(b, e.role) || {}).label || e.role)).join('') : '<div class="mute">No staff. Hire above.</div>'}</div>`);
    return o;
  }
  // ---------- 🧑‍💼 manager: your standing orders (the manager carries them out; skill decides how well) ----------
  const onOff = (on, act, arg) => UI.btn(on ? '✅ On' : '⛔ Off', act, arg, 'xs' + (on ? ' goodb' : ''));
  function mgr(g, b) {
    const d = TG.B.def(b), D = TG.D; if (!b.target) D.syncTargets(b); const o0 = b.orders || (b.orders = {});
    const who = (kind) => D.handler(g, b, kind);
    const hire = who('hire'), stockH = TG.ST.def(b) ? who('stock') : null; const fh = b.farm ? D.orderTaker(g, b, 'farm') : null;
    const mechs = TG.E.mechs(b), hasEq = b.equip.length > 0 && !!TG.S.roleDef(b, 'mech'); const NOM = '<span class="bad">No manager: you must do this yourself</span>';
    const hiredN = Object.values(b.spec || {}).filter(Boolean).length;
    const ppl = b.spec && b.spec.people;
    let o = `<div class="tiles">${UI.tile('mgN' + b.id, '👔', hiredN, 'Managers', hiredN ? 'g' : 'y', 'Specialists on this business. Nothing they cover runs by itself.')}
      ${UI.tile('mgP' + b.id, '💛', ppl ? Math.round(ppl.skill) : '–', 'People mgr', ppl ? 'g' : '', ppl ? `${ppl.name} keeps morale up and hires when the team is overworked.` : 'No people manager yet. Hire one on the Staff tab when the team is large.')}
      ${UI.tile('mgS' + b.id, '📦', stockH ? 'Auto' : 'You', stockH ? 'g' : 'y', stockH ? 'A manager orders supplies.' : 'You order supplies yourself.')}
      ${UI.tile('mgH' + b.id, '👥', hire ? 'Auto' : 'You', hire ? 'g' : 'y', hire ? 'A manager hires to your numbers.' : 'You hire yourself.')}</div>`;
    o += UI.gmOpsCard(g, b) + `<div class="card"><h3>🧑‍💼 Who follows your orders ${UI.tipBtn('mw' + b.id)}</h3>${UI.tipLine('mw' + b.id, 'You give the orders; your manager carries them out. A skilled manager gets it right more often. A bad call can mean a forgotten order, a rushed hire or wasted spray. Costs come out of your cash as normal.')}
      ${UI.irow('mwh' + b.id, '👥', 'Hiring & spare staff', hire ? U.pct(hire.p) : '<span class="bad">nobody</span>', hire ? `${hire.label} hires to your numbers below. Gets it right about ${U.pct(hire.p)} of the time.` : 'No GM or HR manager: nobody hires for you. Hire one in the Staff tab (Managers & specialists).', null, hire ? esc(hire.label) : 'no manager')}
      ${hasEq ? UI.irow('mwm' + b.id, '🔧', 'Machines', mechs.length ? `${mechs.length} mechanic${mechs.length > 1 ? 's' : ''}` : '<span class="bad">nobody</span>', mechs.length ? `Your mechanics service machines when they judge it is time and fix broken ones (cheaper than outside repair). Skill ${Math.round(TG.E.mechSkill(b))}: services at about ${Math.round(TG.E.mechServiceAt(b))}% wear, repairs cost x${TG.E.mechRepairMult(b).toFixed(2)}. They cover ${N(TG.E.mechCap(b))} of ${N(TG.E.machines(b))} machines.` : 'No mechanic: broken machines STAY broken until you tap Fix (full price), and nothing gets serviced unless you do it. Managers never fix machines. Hire a mechanic in the Staff tab.', mechs.length ? null : UI.btn('➕ Mechanic', 'hireRole', 'mech', 'xs'), mechs.length ? `can look after ${N(TG.E.mechCap(b))} · you have ${N(TG.E.machines(b))}` : NOM) : ''}
      ${TG.ST.def(b) ? UI.irow('mws' + b.id, '📦', 'Buying supplies', stockH ? U.pct(stockH.p) : '<span class="bad">nobody</span>', stockH ? `${stockH.label} reorders supplies each month (if your order below is on).` : 'No GM or CEO: nobody buys supplies. Buy them yourself on the Now tab before they run out. (The GM orders; your crew works the site.)', null, stockH ? esc(stockH.label) : NOM) : ''}
      ${b.farm ? UI.irow('mwf' + b.id, '🚜', 'Farm work', fh ? U.pct(fh.p) : '<span class="bad">nobody</span>', fh ? `${fh.label} sprays, buys seed and feed, and sells cattle by your orders below. Gets it right about ${U.pct(fh.p)} of the time.` : 'No GM: nobody sprays, buys seed or feed, or sells cattle. You must do it yourself.', null, fh ? esc(fh.label) : NOM) : ''}
      ${!hire || (TG.ST.def(b) && !stockH) ? `<div class="btns">${UI.btn('➕ Hire a GM (supplies, fuel, and keeping the place running)', 'hireRole', 'gm', 'sm pri')}</div>` : ''}</div>`;
    // staffing numbers
    o += `<div class="card"><h3>👥 How many to keep</h3><div class="mute">Your manager hires replacements to keep these numbers.</div>`;
    for (const r of Object.keys(d.roles).concat(b.div2 && b.div2.open && TG.V17 && TG.V17.spec(b) ? Object.keys(TG.V17.spec(b).roles) : [])) {
      const rd = d.roles[r] || TG.S.roleDef(b, r); const have = b.staff.filter((e) => e.role === r).length; const tgt = b.target[r] || 0;
      o += UI.irow('tg' + b.id + r, rd.icon || (rd.key ? '⭐' : '🧹'), rd.label, `${have} → ${tgt}`, `${m(rd.wage[0])}-${m(rd.wage[1])}/mo each.${rd.key ? ' Key role: they do the main work.' : ''}${d.roles[r] ? '' : ' Second division.'}`, UI.btn('−', 'tgt', `${r}|-1`, 'xs') + UI.btn('+', 'tgt', `${r}|1`, 'xs'), 'now → keep');
    }
    const sp = o0.spare || 0;
    o += UI.irow('spr' + b.id, '🛟', 'Keep spare staff', null, 'Your manager adds people when the team has less spare room than this. Spare people cover sick days, so less work is left undone (fewer disasters). They cost wages.',
      [0, 0.1, 0.25].map((v) => UI.btn(v ? '+' + U.pct(v) : 'none', 'ordSpare', v, 'xs' + (sp === v ? ' pri' : ''))).join(''), 'extra room on top of the work');
    o += `</div>`;
    // supplies
    const st = TG.ST.def(b) ? TG.ST.ensure(b) : null;
    if (st) o += `<div class="card"><h3>📦 Supplies</h3>${UI.irow('sau' + b.id, '🤖', 'Manager reorders supplies each month', stockH ? null : '<span class="bad">no manager</span>', stockH ? 'Your manager tops up supplies before they run out.' : 'Only works with a GM or CEO. Without one, nothing is bought for you: buy supplies yourself on the Now tab.', stockH ? onOff(st.auto, 'stAuto') : UI.btn('🤖 needs a manager', 'stAutoNo', null, 'xs'))}</div>`;
    // farm orders
    if (b.farm) {
      const f = TG.M.farmEnsure(b);
      o += `<div class="card"><h3>🚜 Farm orders</h3>`;
      for (const k of TG.M.farmAreas) {
        const a = f.areas[k]; if (!a.acres || k === 'cows') continue; const so = f.orders.spray[k]; if (!so) continue; const ad = TG.CONFIG.businesses.farm.farm.areas[k];
        o += UI.irow('osp' + b.id + k, '🧪', `${ad.icon} Spray ${ad.label.toLowerCase()} when soil < ${U.pct(so.below)}`, `now ${U.pct(a.soil)}`, `Each spray costs about ${m(TG.M.farmTreatCost(g, b, k))} and lifts soil about +${Math.round(TG.M.soilAdd(so.below) * 100)} points at that level. Higher line = better soil but more sprays (high soil wears out faster).`,
          onOff(so.on, 'ordSpray', k) + UI.btn('−5', 'ordBelow', `${k}|-0.05`, 'xs') + UI.btn('+5', 'ordBelow', `${k}|0.05`, 'xs'));
      }
      if (!fh) o += `<div class="ev warn">${NOM}: these orders only run when you hire a GM.</div>`;
      if (f.areas.cows.acres) { const co = f.orders.cows || (f.orders.cows = TG.M.cowOrderDefaults());
        o += UI.irow('oc1' + b.id, '🥩', 'Sell market-ready cattle', null, 'Every month, sell steers that reached market weight.', onOff(co.sellReady, 'ordCow', 'sellReady'));
        o += UI.irow('oc2' + b.id, '👵', 'Sell dry / old cows', null, 'Cows that stopped milking are sold for meat.', onOff(co.cullDry, 'ordCow', 'cullDry'));
        o += UI.irow('oc3' + b.id, '🐄', 'Keep the herd within room', null, 'Sells young stock when the herd is over 95% of room.', onOff(co.keepRoom, 'ordCow', 'keepRoom'));
        o += UI.irow('oc4' + b.id, '🌽', 'Keep feed in storage', co.feedMonths ? `${co.feedMonths} months` : 'off', 'Buys feed so storage holds this many months of what grass will not cover.', [0, 1, 2, 3].map((v) => UI.btn(v ? v + ' mo' : 'off', 'ordFeed', v, 'xs' + (co.feedMonths === v ? ' pri' : ''))).join('')); }
      if (f.areas.crops.acres) o += UI.irow('osd' + b.id, '🌱', 'Buy seed before planting', `${N(f.seeds)} acres' worth`, 'Buys just enough seed in planting months.', onOff(f.orders.seed, 'ordSeed'));
      if (f.areas.crops.acres || f.areas.orchard.acres) o += UI.irow('opo' + b.id, '🧺', 'At harvest', null, 'Sell right away, store and wait for a better price, or let your manager judge the price each month.', ['sell', 'store', 'auto'].map((p) => UI.btn({ sell: '💵 Sell', store: '🏚️ Store', auto: '🤖 Manager' }[p], 'farmPol', p, 'xs' + (f.sellPolicy === p ? ' pri' : ''))).join(''));
      o += `</div>`;
    }
    const dec = g.log.filter((e) => (e.bizId === b.id || e.biz === b.name) && e.type === 'decision').slice(-8).reverse();
    o += `<div class="card"><details><summary>📝 What your managers did</summary>${dec.map((e) => `<div class="small"><span class="mute">${U.dateStr(e.m)}</span> <b>${esc(e.by)}</b>: ${esc(e.text)}</div>`).join('') || '<div class="mute">Nothing yet.</div>'}</details></div>`;
    return o;
  }
  UI.gmOpsCard = (g, b) => {
    const C = TG.CONFIG;
    const perks = (r) => (C.perks[r] || []).map(([lvl, , , t]) => `${lvl ? `<span class="mute">skill ${lvl}+:</span> ` : ''}${esc(t)}`).join(' · ');
    const row = (r, ic, jobs) => { const e = b.spec && b.spec[r]; const d = C.specialists[r]; if (!d) return ''; return UI.irow('go' + r + b.id, ic, d.label, e ? `skill ${Math.round(e.skillSeen != null ? e.skillSeen : e.skill)}` : '<span class="mute">not hired</span>', d.desc, e ? null : UI.btn('➕ Hire', 'hireRole', r, 'xs'), `${jobs}<br>🏅 ${perks(r)}`); };
    return `<div class="card" id="roleCard"><h3 style="margin-top:0">🧭 Three bosses ${UI.tipBtn('gmops' + b.id)}</h3>${UI.tipLine('gmops' + b.id, 'HR does all the hiring and works to keep people. The GM buys supplies and fuel and keeps the place running, including machines. The people manager keeps everyone safe and in a good mood. Accountant, ads, and lawyer stay for their own jobs. Mechanics are crew, hired on the Staff list.')}
      ${row('hr', '🤝', '➕ all hiring · 💵 wage discounts · 🎯 poach offers and raises')}
      ${row('gm', '👔', '📦 supplies & fuel · 🔧 machines (with a mechanic) · 🚜 farm orders')}
      ${row('people', '💛', '🦺 fewer injuries · 😊 morale · 🚪 fewer quits')}</div>`;
  };
  UI.A.ordSpare = (v) => { biz().orders.spare = Number(v); UI.refresh(); };
  UI.A.ordCow = (k) => { const co = biz().farm.orders.cows; co[k] = !co[k]; UI.refresh(); };
  UI.A.ordFeed = (v) => { biz().farm.orders.cows.feedMonths = Number(v); UI.refresh(); };
  UI.A.ordSpray = (k) => { const so = biz().farm.orders.spray[k]; so.on = !so.on; UI.refresh(); };
  UI.A.ordBelow = (arg) => { const [k, dv] = arg.split('|'); const so = biz().farm.orders.spray[k]; so.below = U.clamp(Math.round((so.below + Number(dv)) * 100) / 100, 0.3, 0.95); UI.refresh(); };
  UI.A.ordSeed = () => { const f = biz().farm; f.orders.seed = !f.orders.seed; UI.refresh(); };
  UI.A.farmPol = (v) => { biz().farm.sellPolicy = v; UI.refresh(); };
  // what a candidate would add, in numbers, before you hire
  function candInfo(g, b, c) {
    const C = TG.CONFIG, M = TG.M; const sk = c.revealed.honesty ? c.skill : c.skillSeen; const est = Object.assign({}, c, { skill: sk, reliability: c.revealed.reliability ? c.reliability : 75 });
    const rel = c.revealed.reliability ? U.pct(1 - C.staff.noShowBase * (1.6 - c.reliability / 100)) : '?';
    if (C.specialists[c.role]) {
      const P = (C.perks[c.role] || []).filter(([lvl]) => sk >= lvl).map((x) => x[3]);
      let extra = '';
      if (c.role === 'people' && TG.V14) { const pv = TG.V14.peoplePreview(g, b, est); extra = `<div class="small" id="peoplePrev">💛 At skill ~${Math.round(sk)}: morale target +${pv.morale}, quit odds ×${(1 - pv.quit).toFixed(2)}, poach odds ×${(1 - pv.poach).toFixed(2)}. Injury odds drop while they are hired. Pay ${m(pv.wage)}/mo, of which about ${m(pv.perk)} is team perks. Hires up to ${pv.hires}/mo when a work bar is over 100%${pv.over ? ` (${pv.over} role${pv.over > 1 ? 's' : ''} overworked now)` : ''}.</div>`; }
      return `<div class="small">🎯 Makes the right call ~${U.pct(TG.D.pGood(g, est))} of the time · 🕒 shows up ${rel}${P.length ? ' · 🏅 ' + esc(P.join(', ')) : ' · 🏅 no perks yet (skill 40+)'}</div>${extra}`;
    }
    const rd = TG.S.roleDef(b, c.role) || {}; const unit = ((TG.PR.good(b) || {}).unit || 'customer') + 's';
    let each, team = '';
    if (c.role === 'mech') { const capE = TG.E.mechCapOf(est); const now = TG.E.mechCap(b); const have = TG.E.machines(b); each = `cares for ~${Math.round(capE)} machines`; team = ` · team ${Math.round(now)} → ${Math.round(now + capE)} machines (you have ${have})`; return `<div class="small">🔧 ${each}${team} · 🕒 shows up ${rel}${c.revealed.reliability ? '' : ' (check to see)'}</div>`; }
    if (b.farm) { const ef = M.staffEff(est); each = `${Math.round(100 * ef)} work pts (~${Math.round(M.areaE(b, 'crops').acresPerHand * ef)} crop acres, ~${Math.round(M.areaE(b, 'orchard').acresPerHand * ef)} orchard acres or ~${Math.round(M.areaE(b, 'cows').headPerHand * ef)} cows)`; }
    else if (rd.cap > 1) { each = `${Math.round(rd.cap * M.staffEff(est)).toLocaleString()} ${rd.support ? 'covered' : unit}/mo`; const now = U.sum(b.staff.filter((e) => e.role === c.role), (e) => rd.cap * M.staffEff(e)); team = ` · team ${Math.round(now).toLocaleString()} → ${Math.round(now + rd.cap * M.staffEff(est)).toLocaleString()}`; }
    else each = `${U.pct(M.staffEff(est) / M.staffEff({ skill: 50, reliability: 75 }))} of a normal worker`;
    return `<div class="small">📦 Does ~${each}${team} · 🕒 shows up ${rel}${c.revealed.reliability ? '' : ' (check to see)'}</div>`;
  }
  function empRow(b, e, label) {
    const g = TG.G, S = TG.S; const mt = e.morale < 35 ? 'bad' : e.morale < 55 ? 'warn' : 'good';
    /* v9: skill, pay vs market value, personality and poach risk on every worker row */
    const po = S.poachOdds(g, b, e, true); const pd = S.persDef(e); const gp = po.gap;
    const payTxt = Math.abs(gp) < 0.03 ? 'fair pay' : gp > 0 ? `${U.pct(gp)} under market` : `${U.pct(-gp)} over market`;
    const mgr = S.mgrHelpers(b).find((h) => h.e === e);
    return `<div class="row sp" style="border-bottom:1px solid #eee;padding:4px 0"><div class="grow"><b>${esc(e.name)}</b> <span class="mute">${esc(label)}</span>${e.trainee ? ' <span class="pill">🌱 trainee</span>' : ''}<span title="personality"> ${e.persSeen ? pd.icon : '❓'}</span>
      <div class="small">⭐ skill ${Math.round(e.skillSeen != null ? e.skillSeen : e.skill)} · 💵 ${m(e.wage)}/mo · 📈 market ${m(po.mv)} <span class="${gp > (TG.CONFIG.staff.poach.tol || 0) ? 'warn' : ''}">(${payTxt})</span> · ${UI.pill('morale ' + Math.round(e.morale), mt)} · ${UI.pill('🎯 ' + U.pct(po.p, 1) + '/mo', po.tone)}${(e.away || 0) > 0 ? ` · 🎓 training ${U.pct(e.away)} of this month` : ''}${mgr ? ` · 🛠️ also works at ${Math.round(mgr.frac * 100)}% of a worker` : ''}</div></div>${UI.btn('Manage', 'emp', e.id, 'sm')}</div>`;
  }
  UI.A.tgt = (arg) => { const b = biz(); const [r, dv] = arg.split('|'); b.target[r] = Math.max(0, (b.target[r] || 0) + Number(dv)); UI.refresh(); };
  UI.A.hireRole = (v) => { UI.S.hireRole = v; UI.tab.biz = 'staff'; UI.refresh(); setTimeout(() => { const el = typeof document !== 'undefined' && document.getElementById('hireCard'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' }); }, 0); };
  const findCand = (id) => { const b = biz(); for (const k in b.pools || {}) { const c = b.pools[k].list.find((x) => x.id === id); if (c) return c; } return null; };
  UI.A.hire = (id) => {
    const b = biz(), c = findCand(id); if (!c) return;
    TG.S.hire(TG.G, b, c); if (!TG.CONFIG.specialists[c.role]) b.target[c.role] = Math.max(b.target[c.role] || 0, b.staff.filter((e) => e.role === c.role).length);
    UI.toast(`Hired ${c.name}.`); UI.refresh();
  };
  UI.A.bgCheck = (id) => { const c = findCand(id); if (!c) return; TG.S.backgroundCheck(TG.G, biz(), c); UI.refresh(); };
  UI.A.emp = (id) => {
    const g = TG.G, b = biz(), C = TG.CONFIG; const e = TG.S.allStaff(b).find((x) => x.id === id); if (!e) return UI.closeModal();
    const isSpec = !!C.specialists[e.role];
    UI.modal(esc(e.name), `<div class="card"><div class="kv"><span>Role</span><span>${esc(TG.S.roleDef(b, e.role).label)}</span><span>Skill</span><span>${Math.round(e.skillSeen != null ? e.skillSeen : e.skill)}</span><span>Morale</span><span>${Math.round(e.morale)}</span><span>Loyalty</span><span>${Math.round(e.loyalty)}</span><span>Attitude</span><span>${e.attitude}</span><span>Wage</span><span>${m(e.wage)}/mo</span></div><div class="mute">${traitTxt(e)}</div>
      ${UI.skillInfo(g, b, e)}${UI.payCard(g, b, e)}${UI.trainCard(g, b, e)}
      <div class="btns">${UI.btn(`🎁 Bonus ${m(e.wage * 0.5)}`, 'empDo', `${id}|bonus`, 'sm')}</div>${(() => { const bp = TG.S.bonusPreview(g, b, e); return `<div class="small" id="bonusPrev">🎁 A bonus: 🤝 loyalty ${bp.from} → <b>${bp.to}</b> · 🎯 chance a rival hires them away ${U.pct(bp.pFrom, bp.pFrom < 0.01 ? 2 : 1)} → <b>${U.pct(bp.pTo, bp.pFrom < 0.01 ? 2 : 1)}</b>/mo${bp.pFrom > 0 && bp.pTo < bp.pFrom ? ` <span class="good">(${Math.round((1 - bp.pTo / bp.pFrom) * 100)}% less likely)</span>` : ''} · 😊 morale +${TG.CONFIG.staff.bonusMorale}. Each bonus adds less loyalty the more loyal they already are.</div>`; })()}<div class="small">This month left: 🎓 ${TG.S.usesLeft(g, e, 'train')} · 💵 raise ${TG.S.usesLeft(g, e, 'raise')} · 🎁 bonus ${TG.S.usesLeft(g, e, 'bonus')} ${UI.tipBtn('spamE')}</div>${UI.tipLine('spamE', 'Each person can get 2 trainings, 1 raise and 1 bonus a month. Doing more backfires: it costs money, gives nothing and lowers morale.')}<div class="btns">
      ${UI.btn(`Fire (severance ${m(e.wage * C.staff.severanceMonths)})`, 'empDo', `${id}|fire`, 'sm badb')}</div>
      ${!isSpec ? `<div class="row" style="margin-top:8px"><span class="small">Promote to</span><select id="promRole">${Object.entries(C.specialists).map(([k, s]) => `<option value="${k}">${esc(s.label)}${b.spec[k] ? ' (replaces current)' : ''}</option>`).join('')}</select>${UI.btn('Promote', 'empDo', `${id}|promote`, 'sm')}</div><div class="mute">A promoted worker's management skill can surprise you either way.</div>` : ''}</div>`);
  };
  // what this person's skill does, in real numbers, now and at +10 skill
  UI.skillInfo = (g, b, e) => {
    const C = TG.CONFIG, M = TG.M; const sk = e.skillSeen != null ? e.skillSeen : e.skill; const up = Math.min(99, sk + 10);
    const at = (s) => Object.assign({}, e, { skill: s });
    const rows = [];
    if (C.specialists[e.role]) {
      rows.push(['🎯', 'Right calls on decisions', U.pct(TG.D.pGood(g, at(sk))), U.pct(TG.D.pGood(g, at(up)))]);
      const P = C.perks[e.role] || [];
      let o = `<div class="card"><h3 style="margin-top:0">🧠 What skill ${Math.round(sk)} does</h3>` + rows.map(([i, t, a, z]) => UI.irow('sk' + e.id + t, i, t, `${a} → ${z}`, `Now ${a}. At skill ${up}: ${z}.`)).join('');
      if (P.length) o += '<h4>🏅 Perks</h4>' + P.map(([lvl, , , txt]) => `<div class="irow"><span class="ic">${sk >= lvl ? '✅' : '🔒'}</span><span class="lb">${esc(txt)}<small>skill ${lvl}+</small></span></div>`).join('');
      if (e.role === 'mech') o += `<div class="small">Covers about ${N(TG.E.mechCapOf(e))} machines. Higher skill = cheaper repairs, better-timed services, hidden problems caught earlier.</div>`;
      return o + '</div>';
    }
    const rd = TG.S.roleDef(b, e.role) || {}; const eff = (s) => M.staffEff(at(s));
    const unit = ((TG.PR.good(b) || {}).unit || 'customer') + 's';
    if (b.farm) { rows.push(['🌾', 'Crop acres worked', Math.round(M.areaE(b, 'crops').acresPerHand * eff(sk)), Math.round(M.areaE(b, 'crops').acresPerHand * eff(up))]); rows.push(['🐄', 'Cows cared for', Math.round(M.areaE(b, 'cows').headPerHand * eff(sk)), Math.round(M.areaE(b, 'cows').headPerHand * eff(up))]); }
    else if (rd.cap > 1) rows.push(['📦', 'Work done a month', Math.round(rd.cap * eff(sk)), Math.round(rd.cap * eff(up)), unit]);
    else rows.push(['💪', 'Output vs a normal worker', U.pct(eff(sk) / eff(50)), U.pct(eff(up) / eff(50))]);
    rows.push(['⭐', 'Team quality (avg skill)', Math.round(sk), Math.round(up)]);
    return `<div class="card"><h3 style="margin-top:0">🧠 What skill ${Math.round(sk)} does</h3>${rows.map(([i, t, a, z, u]) => UI.irow('sk' + e.id + t, i, t, `${typeof a === 'number' ? a.toLocaleString() : a} → ${typeof z === 'number' ? z.toLocaleString() : z}`, `Now ${a}${u ? ' ' + u : ''}. At skill ${up}: ${z}. Training raises skill; reliability (${e.reliability}) sets how often they show up.`)).join('')}</div>`;
  };
  // v9: pay vs market value, personality, poach risk and raises, with numbers before you click
  UI.payCard = (g, b, e) => {
    const S = TG.S, C = TG.CONFIG; const po = S.poachOdds(g, b, e, true); const pd = S.persDef(e); const id = e.id;
    const r1 = S.raisePreview(g, b, e, 'pct'), r2 = S.raisePreview(g, b, e, 'market'); const left = S.usesLeft(g, e, 'raise');
    let o = `<div class="card"><h3 style="margin-top:0">💵 Pay & keeping them ${UI.tipBtn('pay' + id)}</h3>${UI.tipLine('pay' + id, `Market value = what other companies would pay for skill ${Math.round(e.skill)} here. Pay under it and they may get hired away: the 🎯 odds below are per month. Small gaps (under ${U.pct(C.staff.poach.tol || 0)}) rarely matter. Higher skill = more companies want them.`)}`;
    o += UI.irow('pw' + id, '💵', 'Pay', `${m(e.wage)}/mo`, `What you pay now, plus ${U.pct(C.staff.payrollTax)} payroll tax.`);
    o += UI.irow('pm' + id, '📈', 'Market value', `${m(po.mv)}/mo`, `Other companies would pay about this for skill ${Math.round(e.skill)} in this area. Skill from your training counts fully; skill they picked up just doing the job here counts ${U.pct(C.staff.expMarket)} (it is partly specific to your shop)${e.expGain ? `: ${Math.round(e.expGain)} of their skill points came that way` : ''}.`, null, po.gap > 0.02 ? `you pay ${U.pct(po.gap)} under` : po.gap < -0.02 ? `you pay ${U.pct(-po.gap)} over` : 'about fair');
    o += UI.irow('pp' + id, e.persSeen ? pd.icon : '❓', 'Personality', e.persSeen ? pd.label : 'not known yet', e.persSeen ? `${pd.txt} Offers tempt them x${pd.poach}; if you match an offer they stay ${U.pct(pd.accept)} of the time.` : `Shows after about 3 months working for you (an HR manager can spot it when hiring). Until then we assume Steady. 🤝 Loyal stay cheap; 📈 Climbers chase pay.`);
    o += UI.irow('pr' + id, '🎯', 'Chance another company hires them away', UI.pill(U.pct(po.p, 1) + '/mo', po.tone), `About ${U.pct(1 - Math.pow(1 - po.p, 12))} over a year at this pay. Why: ${po.reasons.join('; ')}. When it happens you get a card: match their offer or let them go.`);
    o += `<div class="btns">${UI.btn(`💵 +${U.pct(C.staff.raisePct)} → ${m(r1.to)} (+${m(r1.cost)}/mo) · 🎯 ${r1.pNow < 0.001 ? 'no job-offer risk now' : `${U.pct(r1.pNow, 1)} → ${U.pct(r1.pAfter, 1)}`}`, 'empDo', `${id}|raise`, 'sm')}${r2.to > r1.to ? UI.btn(`📈 To market ${m(r2.to)} (+${m(r2.cost)}/mo)${r1.pNow < 0.001 ? '' : ` · 🎯 → ${U.pct(r2.pAfter, 1)}`}`, 'empDo', `${id}|raiseM`, 'sm') : ''}</div>`;
    o += `<div class="mute">+/mo includes ${U.pct(C.staff.payrollTax)} payroll tax. Raises also lift morale and loyalty. ${left > 0 ? `${left} raise left this month.` : 'No more raises this month (another would backfire).'}</div></div>`;
    return o;
  };
  UI.trainCard = (g, b, e) => {
    const S = TG.S, C = TG.CONFIG; const id = e.id; const left = S.usesLeft(g, e, 'train');
    const row = (lvl, act) => { const p = S.trainPreview(g, b, e, lvl); return `<div class="ev"><div class="row sp"><b>${lvl === 'advanced' ? '🎓 Advanced' : '📘 Basic'} training</b><span>${m(p.cost)}</span></div>
      <div class="small">⭐ skill +${p.lo} to +${p.hi} (usually about +${p.avg}) ${p.away > 0 ? `· ⏳ away ${U.pct(p.away)} of this month ` : '· ✅ keeps working while training '}· ${p.noStick ? `🎲 ${U.pct(p.noStick)} chance it barely sticks · ` : ''}📈 market value ${m(p.mv0)} → ~${m(p.mv1)}</div>
      <div class="btns">${UI.btn(`${lvl === 'advanced' ? '🎓' : '📘'} Train ${m(p.cost)}`, 'empDo', `${id}|${act}`, 'sm' + (left > 0 ? '' : ' badb'))}</div></div>`; };
    const dim = S.trainDim(e.skill);
    return `<div class="card"><h3 style="margin-top:0">🎓 Training ${UI.tipBtn('tr' + id)}</h3>${UI.tipLine('tr' + id, `Training raises skill: more work done and better quality. It takes part of their month (less work done now) and how much they gain depends on how fast they learn. Above skill 60 gains shrink${dim < 1 ? ` (now x${dim.toFixed(2)})` : ''}. Skilled people are worth more to other companies, so you may need to raise their pay later to keep them.`)}
      ${UI.irow('tl' + id, '🧠', 'How they learn', S.learnLabel(e), 'Found out at the first training. Fast learners gain much more; a few people barely learn.')}
      ${row('basic', 'train')}${row('advanced', 'trainA')}<div class="mute">${left > 0 ? `${left} training${left > 1 ? 's' : ''} left this month.` : 'No more training this month: more would burn them out (morale down, no skill).'}</div></div>`;
  };
  UI.A.empDo = (arg) => {
    const g = TG.G, b = biz(); const [id, act] = arg.split('|');
    if (act === 'train' || act === 'trainA') { const r = TG.S.train(g, b, id, act === 'trainA' ? 'advanced' : 'basic'); if (!r) return UI.toast('Not enough cash.', true); UI.toast(r.spam ? 'Too much training this month: burned out (morale down, no skill).' : r.gain > 0 ? `Skill +${r.gain}. They spend ${U.pct(r.away)} of this month training. Market value ${m(r.mv0)} → ${m(r.mv1)}.` : 'Training did not stick (slow learner). Now you know how they learn.', r.gain <= 0); }
    if (act === 'raise' || act === 'raiseM') { const r = TG.S.raise(g, b, id, act === 'raiseM' ? 'market' : 'pct'); UI.toast(r && r.spam ? 'Another raise this month? Payroll said no and it felt like a broken promise (morale down).' : r ? `Raise: ${m(r.from)} → ${m(r.to)}/mo. Morale and loyalty up.` : 'Not found.', r && r.spam); }
    if (act === 'bonus') { const r = TG.S.bonus(g, b, id); UI.toast(r && r.spam ? 'Another bonus this month means less each time (morale down).' : r && r.loyalty ? `Bonus paid. Loyalty ${r.loyalty[0]} → ${r.loyalty[1]}.` : 'Bonus paid.', r && r.spam); }
    if (act === 'fire') { TG.S.fire(g, b, id, 'fired'); const c = {}; for (const e of b.staff) c[e.role] = (c[e.role] || 0) + 1; for (const r in b.target) b.target[r] = Math.min(b.target[r], Math.max(c[r] || 0, 0)); UI.closeModal(); UI.toast('Let go.'); return UI.refresh(); }
    if (act === 'promote') { const e = TG.S.promote(g, b, id, UI.val('promRole')); if (e) UI.toast(`${e.name} promoted. True manager skill: ${e.skill}.`); UI.closeModal(); return UI.refresh(); }
    UI.A.emp(id); UI.refresh();
  };

  // ---------- equipment (grouped by what it does) ----------
  const effectTxt = (g, b, ed) => {
    if (ed.desc) return ed.desc;
    const gd = TG.PR.good(b) || {};
    if (ed.cap) return `+${ed.cap.toLocaleString()} ${gd.unit ? gd.unit + 's' : ''} a month`;
    if (ed.store || ed.storeTons || ed.storeUnits) return `+${(ed.store || ed.storeTons || ed.storeUnits).toLocaleString()} storage`;
    if (ed.demandBoost) return `+${Math.round(ed.demandBoost * 100)}% customers`;
    if (ed.staffBoost) return `staff +${Math.round(ed.staffBoost * 100)}% faster`;
    if (ed.ticketBoost) return `+${Math.round(ed.ticketBoost * 100)}% per sale`;
    return 'Needed to run';
  };
  function equip(g, b) {
    const d = TG.B.def(b), C = TG.CONFIG; const E = TG.E;
    const tier = UI.S.eqTier || 'standard'; const lease = !!UI.S.eqLease;
    const tDef = C.equipTiers[tier];
    let o = `<div class="card" id="gearBuy"><h3>🛍️ 1. Quality, then Buy</h3><div class="big">${{ used: '♻️', budget: '🧰', standard: '🔧', premium: '💎' }[tier] || '🛠️'} ${esc(tDef.label)}</div>
      <div class="small">Price ×${tDef.price} · output ×${tDef.out} · breaks ×${tDef.brk}${lease ? ` · lease ${U.pct(C.equipment.leaseMonthlyPct, 1)} of the price a month` : ''}</div>
      <div class="btns">${Object.entries(C.equipTiers).map(([k, t]) => UI.btn(`${{ used: '♻️', budget: '🧰', standard: '🔧', premium: '💎' }[k] || ''} ${t.label}`, 'eqTierSet', k, 'sm' + (tier === k ? ' pri' : ''))).join('')}${UI.btn(lease ? '📄 Lease ✓' : '📄 Lease', 'eqLeaseSet', null, 'sm' + (lease ? ' pri' : ''))} ${UI.tipBtn('eqhow')}</div>
      ${UI.tipLine('eqhow', `${C.equipTiers[tier].label}: price x${C.equipTiers[tier].price}, breaks x${C.equipTiers[tier].brk}, output x${C.equipTiers[tier].out}. Used gear may hide wear. Lease = ${U.pct(C.equipment.leaseMonthlyPct, 1)} of price a month, repairs included.`)}</div>`;
    const cats = []; const byCat = {};
    for (const ed of d.equip.concat(b.div2 && b.div2.open && TG.V17 && TG.V17.spec(b) ? TG.V17.spec(b).equip : [])) { const c = ed.cat || (ed.div2 ? 'div2' : 'other'); if (!byCat[c]) { byCat[c] = []; cats.push(c); } byCat[c].push(ed); }
    const pools = E.pools(b).map((p) => p.pool);
    for (const c of cats) {
      const cd = (d.equipCatsLabel && d.equipCatsLabel[c]) || C.equipCats[c] || ['⚙️', 'Other', ''];
      o += `<div class="card"><div class="cathead"><span class="ic">${cd[0]}</span><span class="grow">${esc(cd[1])}</span>${cd[2] ? UI.tipBtn('cat' + c) : ''}</div>${UI.tipLine('cat' + c, cd[2])}`;
      for (const ed of byCat[c]) {
        const n = E.count(b, ed.id), mx = E.maxCount(b, ed.id); const pr = E.price(g, b, ed.id, tier);
        const pool = ed.pool || ed.id; const crit = pools.indexOf(pool) >= 0;
        const sub = `${esc(effectTxt(g, b, ed))}${ed.upkeep ? ` · upkeep ${m(ed.upkeep * g.world.priceIdx)}/mo` : ''}${crit ? ` · <b>${Math.round(E.capacity(b, pool)).toLocaleString()}</b> now` : ''}`;
        const each = lease ? Math.round(pr * C.equipment.leaseMonthlyPct) : pr;
        o += UI.irow('eq' + ed.id, ed.icon || cd[0], ed.label, `${n}${mx < 999 ? '/' + mx : ''}`, `${effectTxt(g, b, ed)}. ${m(each)} each${lease ? ' per month, leased' : ''}. Buy asks how many, then shows ${m(each)} × the quantity before you confirm.`, UI.btn(n >= mx ? 'Full' : 'Buy', 'eqBuy', ed.id, 'xs goodb', n >= mx), sub);
      }
      const mine = b.equip.filter((it) => { const ed = E.def(b, it.type); return ed && (ed.cat || 'other') === c; });
      if (mine.length) o += `<details><summary>🔧 Yours (${mine.length})${mine.some((x) => x.broken) ? ' <span class="pill bad">broken!</span>' : ''}</summary>${mine.map((it) => itemRow(g, b, it)).join('')}</details>`;
      o += '</div>';
    }
    o += UI.fold('mcare' + b.id, '🔧 Machine care and insurance', UI.machinesCard(g, b));
    return o;
  }
  // v10: who looks after your machines, and the machine insurance (both in one place, on the Gear tab)
  UI.machinesCard = (g, b) => {
    const E = TG.E, C = TG.CONFIG; if (!b.equip.length && !TG.B.def(b).equip.length) return '';
    const mechs = E.mechs(b); const cap = E.mechCap(b); const n = E.machines(b); const canMech = !!TG.S.roleDef(b, 'mech');
    const broken = b.equip.filter((x) => x.broken && x.broken !== 'destroyed').length; const gone = b.equip.filter((x) => x.broken === 'destroyed').length;
    const h = TG.D.handler(g, b, 'broken'); const like = !!(b.orders && b.orders.replaceLike);
    let o = `<div class="card"><h3 style="margin-top:0">🔧 Machine care ${UI.tipBtn('mc' + b.id)}</h3>${UI.tipLine('mc' + b.id, `A mechanic services machines when they need it (less wear, fewer breakdowns) and repairs broken ones for less than an outside repair. Each one cares for about ${C.mechanic.per} machines (more if skilled). Without one: tap 🧰 Service yourself and pay outside repair prices.`)}`;
    if (canMech) o += UI.irow('mcw' + b.id, '🔧', 'Machines cared for', `${Math.min(n, Math.round(cap))}/${n}`, mechs.length ? `${mechs.length} mechanic${mechs.length > 1 ? 's' : ''} can care for about ${Math.round(cap)} machines. You have ${n}.${cap < n ? ' Some machines get no care: hire another mechanic.' : ''}` : 'No mechanic: no machine is cared for. Hire one in 👥 Staff.', mechs.length ? null : UI.btn('➕ Hire', 'hireRole', 'mech', 'xs'), mechs.length ? `${mechs.length} mechanic${mechs.length > 1 ? 's' : ''} · skill ${Math.round(E.mechSkill(b))}${cap < n ? ' · <span class="warn">over capacity</span>' : ''}` : '<span class="bad">no mechanic</span>');
    if (canMech) o += `<div style="margin:0 0 6px 48px">${UI.bar(Math.min(n, cap), Math.max(n, 1))}</div>`;
    if (broken || gone) o += UI.irow('mcb' + b.id, '⚠️', 'Out of action', `${broken + gone}`, `${broken} broken (fix below or your mechanic fixes it), ${gone} destroyed (replace or scrap below).`, null, gone ? (h ? `${esc(h.label)} replaces destroyed ones` : '<span class="bad">no manager: you must replace destroyed machines</span>') : '');
    o += UI.irow('mcr' + b.id, '♻️', 'When a machine is destroyed', h ? (like ? 'like-for-like' : 'best judgement') : 'you decide', (b.spec && b.spec.gm && mechs.length) ? `Your GM and mechanic handle it the same month. ${like ? 'Like-for-like keeps the same kind and quality.' : 'Otherwise a standard replacement if cash is healthy, or budget if it is tight.'} The cost is in the monthly report.` : (h ? `${h.label} replaces it (gets it right about ${U.pct(h.p)} of the time). Best judgement = picks used, standard or premium by your cash and whether you have a mechanic. Like-for-like = same kind and quality as before.` : 'No GM: a destroyed machine waits for you (Replace or Scrap in the list below).'), h ? UI.btn(like ? '🔁 Like-for-like ✓' : '🔁 Like-for-like', 'ordLike', null, 'xs' + (like ? ' pri' : '')) : UI.btn('➕ GM', 'hireRole', 'gm', 'xs'));
    if (TG.B.def(b).insurance.includes('equipment')) {
      const on = !!(b.ins && b.ins.equipment); const pr = TG.F.premium(g, b, 'equipment'); const rk = TG.V10.machineRisk(g, b); const val = TG.V10.machineNew(g, b);
      o += UI.irow('mci' + b.id, on ? '✅' : '🛡️', 'Machine insurance', `${m(pr)}/mo`, `If a machine you own is DESTROYED (total failure), it pays ${U.pct(C.finance.insCover)} of what a new one costs, after a ${m(C.finance.insDeductible * g.world.priceIdx)} deductible. Normal breakdowns are not covered (that is your mechanic's job). Leased machines are the leasing company's problem. Premium = ${U.pct(C.v10.machineIns.pct, 2)} of the new price of your machines (${m(val)}) a month, and rises after a claim. Right now the odds one of your machines is destroyed this month are about ${U.pct(rk.p, 1)} (expected loss ≈ ${m(rk.exp)}/mo).`, on ? UI.btn('Covered ✓ (cancel)', 'ins', 'equipment', 'xs goodb') : UI.btn('🛒 Buy', 'ins', 'equipment', 'xs'), `odds of a total loss ${U.pct(rk.p, 1)}/mo · ≈ ${m(rk.exp)}/mo expected`);
    }
    return o + '</div>';
  };
  UI.A.ordLike = () => { const b = biz(); b.orders = b.orders || {}; b.orders.replaceLike = !b.orders.replaceLike; UI.refresh(); };
  function itemRow(g, b, it) {
    const C = TG.CONFIG, E = TG.E; const bc = it.broken ? null : E.breakChance(g, b, it); const w = E.effWear(it);
    const st = it.broken === 'destroyed' ? UI.pill('gone', 'bad') : it.broken ? UI.pill('broken', 'bad') : UI.risk(bc.p);
    const wearShown = it.hidden > 0 && !it.inspected ? `${Math.round(it.wear)}%+?` : `${Math.round(w)}%`;
    const k = 'it' + it.id;
    return `<div class="ev ${it.broken ? 'bad' : w > 70 ? 'warn' : 'good'}"><div class="row sp"><b data-act="tip" data-arg="${k}" data-nosave="1">${esc(it.label)} #${E.num(b, it)}</b>${st}</div>
      <div class="row"><span class="small">⏳ ${(it.age / 12).toFixed(1)} yrs · 🔩 wear ${wearShown}${it.leased ? ' · 📄 leased (servicing included)' : ''}</span>${UI.tipBtn(k)}</div>${UI.bar(w, 100, true)}
      ${UI.tipLine(k, `${C.equipTiers[it.tier].label}. Worth ${m(E.resale(g, b, it))}.${it.leased ? ' Lease ' + m(it.leasePay) + '/mo.' : ''}${it.warranty > 0 ? ' Warranty ' + it.warranty + ' mo.' : ''}${bc ? ' Break risk: ' + bc.factors.join(', ') + '.' : ''}`)}
      <div class="btns">${it.broken && it.broken !== 'destroyed' ? UI.btn(`🔧 Fix ${it.warranty > 0 || it.leased ? '(free)' : m(E.repairCost(g, b, it))}`, 'eqDo', `${it.id}|repair`, 'xs goodb') : ''}
      ${!it.broken ? UI.btn(`🧰 Service ${m(E.def(b, it.type).price * C.equipment.serviceCostPct * g.world.priceIdx)}${TG.USES.used(it, 'service', g.month) ? ' ✓' : ''}`, 'eqDo', `${it.id}|service`, 'xs') : ''}
      ${it.broken === 'destroyed' ? `${UI.btn(`♻️ Replace like-for-like ${m(E.price(g, b, it.type, it.tier))}`, 'eqDo', `${it.id}|replace`, 'xs goodb')}${UI.btn('🗑️ Scrap', 'eqDo', `${it.id}|scrap`, 'xs')}` : ''}
      ${it.hidden > 0 && !it.inspected ? UI.btn(`🔍 ${m(E.def(b, it.type).price * C.equipment.inspectCost * g.world.priceIdx)}`, 'eqDo', `${it.id}|inspect`, 'xs') : ''}
      ${UI.btn(it.leased ? '↩️ Return' : '💵 Sell', 'eqDo', `${it.id}|sell`, 'xs badb')}</div></div>`;
  }
  UI.A.eqTierSet = (k) => { UI.S.eqTier = k; if (k === 'used') UI.S.eqLease = false; UI.refresh(); };
  UI.A.eqLeaseSet = () => { if ((UI.S.eqTier || 'standard') === 'used') return UI.toast('Used gear cannot be leased.', true); UI.S.eqLease = !UI.S.eqLease; UI.refresh(); };
  UI.A.eqBuy = (type) => {
    const g = TG.G, b = biz(); const tier = UI.S.eqTier || 'standard'; const lease = !!UI.S.eqLease && tier !== 'used';
    if (TG.E.count(b, type) >= TG.E.maxCount(b, type)) return UI.toast('No room for more of these.', true);
    const it = TG.E.buy(g, b, type, tier, lease ? { leased: true } : null);
    if (!it) return UI.toast(`Not enough cash (${m(TG.E.price(g, b, type, tier))}).`, true);
    UI.toast(`${lease ? 'Leased' : 'Bought'} ${it.label}.`); UI.refresh();
  };
  UI.A.eqDo = (arg) => {
    const g = TG.G, b = biz(); const [id, act] = arg.split('|'); const it = b.equip.find((x) => x.id === id); if (!it) return;
    if (act === 'repair') TG.E.repair(g, b, id, 'You');
    if (act === 'service') { const r = TG.E.service(g, b, id); if (r === 'again') UI.toast('Already serviced this month: that visit did nothing (one service a month).', true); }
    if (act === 'replace') { if (!TG.E.replace(g, b, id, it.tier, 'You')) UI.toast(`Not enough cash (${m(TG.E.price(g, b, it.type, it.tier))}).`, true); }
    if (act === 'scrap') { TG.E.sell(g, b, id); UI.toast('Scrapped.'); }
    if (act === 'inspect') { TG.E.inspect(g, b, id); UI.toast(`True wear: ${Math.round(it.wear)}%`); }
    if (act === 'sell') { const v = TG.E.sell(g, b, id); UI.toast(v ? `Sold for ${m(v)}.` : 'Returned.'); }
    TG.D.removeFor(g, (dd) => dd.itemId === id && !b.equip.some((x) => x.id === id && x.broken));
    UI.refresh();
  };

  // ---------- upgrades & insurance ----------
  // Every upgrade says exactly what it does, in numbers, built from the same values the game uses.
  UI.fixDesc = (g, b, f) => {
    const d = TG.B.def(b), out = [], P = (x, dg) => U.pct(x, dg || 0); const eqL = (id) => { const e = d.equip.find((x) => x.id === id); return e ? e.label.toLowerCase() : id; };
    const risk = (k) => { const r = d.risks.find((x) => x.id === k); return r ? r.label.toLowerCase() : k; };
    for (const [k, v] of Object.entries(f.reduces || {})) out.push(`${risk(k)} odds ${v === 0 ? 'gone' : v > 1 ? '+' + P(v - 1) : '−' + P(1 - v)}`);
    if (f.equipBreak) for (const [k, v] of Object.entries(f.equipBreak)) out.push(`${eqL(k)} breakdown odds −${P(1 - v)}`);
    if (f.skillGrowth) out.push(`staff learn ${P(f.skillGrowth - 1)} faster`);
    if (f.cogsAdd) out.push(f.cogsAdd > 0 ? `supplies cost +${P(f.cogsAdd)} of sales` : `supplies cost ${P(-f.cogsAdd)} of sales less`);
    if (f.demand) out.push(f.demand > 0 ? `+${P(f.demand)} customers` : `${P(-f.demand)} fewer customers`);
    if (f.hitSoften) out.push(`bad-news sales drops ${P(f.hitSoften)} smaller`);
    if (f.qualityShield) out.push('quality does not drop when people quit');
    if (f.revCostPct) out.push(`costs ${P(f.revCostPct)} of sales each month`);
    if (f.morale) out.push(`staff morale +${f.morale}`);
    if (f.seasonFloor) out.push(`slow season never below ${P(f.seasonFloor)} of normal sales`);
    if (f.repTarget) out.push(`reputation settles ${f.repTarget} points higher`);
    if (f.seasonDamp) out.push(`seasonal ups and downs ${P(f.seasonDamp)} smaller`);
    if (f.wearMult) out.push(`machines wear ${P(1 - f.wearMult)} slower`);
    if (f.payrollAdd) out.push(`wages +${P(f.payrollAdd)}`);
    if (f.materialAdd) out.push(`materials +${P(f.materialAdd)}`);
    if (f.otaCut) out.push(`booking-site fees −${P(f.otaCut)}`);
    if (f.ticketMult) out.push(`+${P(f.ticketMult - 1)} per client`);
    if (f.badDebtMult) out.push(`unpaid bills −${P(1 - f.badDebtMult)}`);
    if (f.loadMult) out.push(`each truck hauls +${P(f.loadMult - 1)} loads`);
    if (f.fuelCut) out.push(`fuel −${P(f.fuelCut)}`);
    if (f.unitCostCut) out.push(`each item costs ${P(f.unitCostCut)} less to make`);
    if (f.packerMult) out.push(`packers ship ${f.packerMult}x as much`);
    if (f.workerCut) out.push(`needs ${P(f.workerCut)} fewer line workers`);
    if (f.lineFailMult) out.push(`line breakdowns +${P(f.lineFailMult - 1)} (more complex)`);
    if (f.rnd) out.push(`${P(f.rnd)} chance a month of a new product: +4% price (max +30%)`);
    if (f.materialCut) out.push(`materials −${P(f.materialCut)} for ${f.lockMonths} months (price locked, even if the market drops)`);
    if (f.driftCut) out.push(`shops slipping in quality −${P(f.driftCut)}`);
    if (f.scandalCut) out.push(`franchisee scandal odds −${P(1 - f.scandalCut)}`);
    if (f.appMult) out.push(`${P(1 - f.appMult)} fewer join requests`);
    if (f.cannibalCut) out.push(`shops steal ${P(f.cannibalCut)} fewer of each other's customers`);
    if (f.staffMult) out.push(`staff get ${P(f.staffMult)} more done`);
    if (f.capMult) out.push(`+${P(f.capMult)} room / capacity`);
    if (f.supplyCut) out.push(`supplies cost ${P(f.supplyCut)} less`);
    if (f.salesUp) out.push(`+${P(f.salesUp)} on every sale`);
    if (f.costCut) for (const [l, v] of Object.entries(f.costCut)) out.push(`${l.toLowerCase()} −${P(v)}`);
    if (f.churnCut) out.push(`${P(f.churnCut, 1)} fewer users quit each month`);
    if (f.organicMult) out.push(`+${P(f.organicMult - 1)} free sign-ups (word of mouth)`);
    if (f.perUnitMonthly) out.push(`${m(f.perUnitMonthly * g.world.priceIdx)}/mo for each ${b.type === 'tech' ? 'server' : 'truck'}`);
    const S = {
      plant: () => { const v = TG.M.plantVolume ? TG.M.plantVolume(b) : 0; return [`sells grain & fruit for +${P(f.valueMult - 1)} and milk & beef for +20% (you sell flour, juice, cheese and packed meat instead of raw goods)`, `only runs with ${N(f.minVolume)} t a year through it (you had ${N(v)} t in the last 12 months); below that it sits idle`, `${P(0.012, 1)} chance a month it breaks (repair ${m(9000000 * 0.02 * g.world.priceIdx)}, idle that month)`]; },
      integrate: () => ['seed, feed, spray and new orchard trees cost 20% less', 'you own your supplier, so seed and feed prices are yours to set'],
      rotation: () => [`crop-area pest & disease odds −${U.pct(1 - TG.CONFIG.businesses.farm.farm.water.rotationCut)}`],
      safetytrain: () => ['truck crash odds −40%'],
      gps: () => ['stolen or vandalized truck odds −70%'],
      inspect: () => (b.type === 'brand' ? ['factory quality-issue odds −70%', 'each batch costs 2% more'] : []),
      pm: () => ['budget-overrun odds −50%', 'failed-inspection odds −40%'],
      backup: () => (b.type === 'tech' ? ['server outage odds −70%'] : []),
      certified: () => ['every trainer you hire has skill 45 or more'],
      contingency: () => ['bids 6% higher: overruns cost you half as much', 'you win 15% fewer bids'],
      bonds: () => ['lets you bid on large projects', 'bond costs 1.5% of each project'],
      test: () => ['lets you order 150-unit test batches', 'test items cost 30% more each'],
      research: () => ['product fit +30% of the gap to perfect', 'shows a rough fit estimate before launch'],
      bulk: () => [],
    };
    if (S[f.id]) out.push(...S[f.id]());
    if (f.note && !out.length) out.push(f.note);
    return out;
  };
  const N = (x) => Math.round(x || 0).toLocaleString();
  function upg(g, b) {
    const d = TG.B.def(b), C = TG.CONFIG; const V = TG.V10;
    let o = `<div class="card"><h3 style="margin-top:0">⬆️ Upgrades ${UI.tipBtn('upgH' + b.id)}</h3>${UI.tipLine('upgH' + b.id, 'Each card says what it changes in numbers. 📈 Payback = what it adds to a month (next month, played twice on a copy of your game: with and without it, same luck), plus the trouble it saves on average. Payback months = upfront cost ÷ that. Estimates, not promises: busy months pay more.')}<div class="mute">${d.fixes.filter((f) => b.fixes[f.id]).length}/${d.fixes.length} active · best payback first</div></div>`;
    const rows = d.fixes.map((f) => ({ f, gain: b.fixes[f.id] ? null : V.fixGain(g, b, f.id) }));
    rows.sort((x, y) => (!!b.fixes[x.f.id] - !!b.fixes[y.f.id]) || ((x.gain ? x.gain.months : 1e9) - (y.gain ? y.gain.months : 1e9)));
    o += '<div class="card">';
    for (const { f, gain } of rows) {
      const on = !!b.fixes[f.id]; const what = UI.fixDesc(g, b, f); const cost = Math.round((f.cost || 0) * g.world.priceIdx); const mo = Math.round((f.monthly || 0) * g.world.priceIdx);
      let pay = '';
      if (gain) {
        const net = gain.net; const pm = gain.months;
        if (!b.revAvg && !(gain.net > 0)) pay = '<div class="small mute">📈 Payback shows once you have sales.</div>'; else
        pay = `${gain.full ? '<div class="small warn">⚠️ You are full right now: more customers cannot be served. Add staff or gear first, then this pays.</div>' : ''}<div class="small">📈 <b class="${net > 0 ? 'good' : 'bad'}">${net >= 0 ? '+' : '−'}${m(Math.abs(net))}/mo</b> (${gain.money == null ? '?' : (gain.money >= 0 ? '+' : '−') + m(Math.abs(gain.money))} ${gain.slow ? 'a month, once it builds up (about a year)' : 'next month'}${gain.risk > 0 ? ` + ${m(gain.risk)} less trouble on average` : gain.risk < 0 ? ` − ${m(-gain.risk)} more trouble on average` : ''}${mo ? ', after its monthly fee' : ''}) · ⏱️ ${net <= 0 ? '<span class="bad">does not pay back right now</span>' : cost ? `pays back in <b>${pm < 1 ? 'under 1' : pm > 120 ? '10+ yrs' : Math.round(pm)} month${pm >= 1.5 && pm <= 120 ? 's' : ''}</b>` : '<b>pays from month 1</b>'}</div>`;
      }
      o += `<div class="ev ${on ? 'good' : ''} upgcard" data-fix="${esc(f.id)}"><div class="row sp"><b>${f.ic || '⬆️'} ${esc(f.label)}</b>${on ? UI.pill('active', 'good') : ''}</div><div class="small">💵 ${cost ? `${m(cost)} once` : 'No upfront cost'}${mo ? ` + ${m(mo)}/mo` : ''}${f.perUnitMonthly ? ` + ${m(f.perUnitMonthly * g.world.priceIdx)}/mo each ${b.type === 'tech' ? 'server' : 'truck'}` : ''}</div>
        <ul class="fx">${what.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${pay}
        <div class="btns">${on ? (b.fixes[f.id].until > g.month ? `<span class="mute">Locked in until ${U.dateStr(b.fixes[f.id].until)}</span>` : UI.btn('Drop', 'fix', `${f.id}|0`, 'sm')) : UI.btn(cost ? `🛒 Add (${m(cost)})` : '🛒 Add', 'fix', `${f.id}|1`, 'sm pri', g.cash < cost)}</div></div>`;
    }
    o += '</div>';
    const ins = d.insurance.filter((t) => t !== 'equipment');
    if (ins.length) {
      o += `<div class="card"><h3 style="margin-top:0">🛡️ Insurance</h3><div class="mute">Pays ${U.pct(C.finance.insCover)} of a covered loss after a deductible. Premiums rise after claims. Machine insurance is on the 🛠️ Gear tab.</div>`;
      for (const t of ins) { const I = C.finance.insurance[t]; if (!I) continue; o += UI.irow('ins' + t + b.id, b.ins[t] ? '✅' : '🛡️', I.label, `${m(TG.F.premium(g, b, t))}/mo`, I.desc || 'Pays most of a covered loss.', b.ins[t] ? UI.btn('Covered ✓ (cancel)', 'ins', t, 'xs goodb') : UI.btn('Buy', 'ins', t, 'xs')); }
      o += '</div>';
    }
    return o;
  }
  UI.A.fix = (arg) => { const g = TG.G, b = biz(); const [id, on] = arg.split('|'); if (on === '1') UI.res(TG.B.buyFix(g, b, id), 'Added.'); else { TG.B.dropFix(g, b, id); UI.toast('Dropped.'); } UI.refresh(); };
  UI.A.ins = (t) => { const b = biz(); b.ins[t] = !b.ins[t]; UI.refresh(); };

  // ---------- marketing ----------
  function mkt(g, b) {
    const C = TG.CONFIG.reputation; const V = TG.V10; let o = '';
    const cu = (TG.CONFIG.businesses[b.type].customers || []);
    if (cu.length) o += `<div class="card"><h3 style="margin-top:0">🧑‍🤝‍🧑 Your customers</h3>${cu.map((c, i) => UI.irow('cu' + b.id + i, c.ic, c.who, U.pct(c.share), `${c.who}: about ${U.pct(c.share)} of your customers. They want ${c.wants}.`, null, esc(c.wants))).join('')}</div>`;
    if (!V.adModel(b)) {
      return o + `<div class="card"><h3 style="margin-top:0">📣 Advertising</h3><div class="ev info">${b.farm ? '🚜 A farm sells to the market at the market price' : '🏭 A factory sells to buyers at the market price'}: ads cannot sell more. Raise output and quality instead (⬆️ Upgrades and 🛠️ Gear).</div></div>`;
    }
    const ch = b.ads.channel || 'social'; const tg = b.ads.target || 'near'; const budget = b.ads.budget || 0; const V11 = TG.V11; const X11 = TG.CONFIG.v11;
    const L = b.adLast; const H = (b.adHist || []).slice(-6);
    o += `<div class="card"><h3 style="margin-top:0">📣 Advertising ${UI.tipBtn('adH' + b.id)}</h3>${UI.tipLine('adH' + b.id, 'Pick 1) an ad type, 2) who sees it, 3) a monthly budget. Ads bring new customers, most when your reputation is still low (new people do not know you yet). Each extra dollar does a bit less than the one before. Every ad type can flop some months. If you are already full, extra customers are turned away: add staff or gear first. The preview plays next month on a copy of your game, with and without the ads.')}
      <div class="small" style="margin-bottom:4px">1️⃣ Ad type (⭐ = how well it fits a ${esc(TG.B.def(b).name.toLowerCase())})</div>
      <div class="kv"><span>📺 Type</span><span><select id="adCh" data-change="adPrev">${Object.entries(C.adChannels).map(([k, c]) => `<option value="${k}"${ch === k ? ' selected' : ''}>${c.ic || ''} ${c.label} ${V11.stars(V11.adFit(b, k))} · flop ${U.pct(c.flop)}</option>`).join('')}</select></span>
      <span>🎯 Who sees it</span><span><select id="adTg" data-change="adPrev">${Object.entries(X11.adTarget).map(([k, t]) => `<option value="${k}"${tg === k ? ' selected' : ''}>${t.ic} ${t.label} ${V11.stars(V11.adTargetMult(b, k))}</option>`).join('')}</select></span>
      <span>💵 Monthly budget</span><span><input type="number" id="adBudget" value="${budget}" min="0" step="100" data-change="adPrev" data-input="adPrev"></span></div>
      <div class="small mute" id="adWhat">${esc((C.adChannels[ch] || {}).what || '')} ${esc((X11.adTarget[tg] || {}).what || '')}</div>
      <div id="adPrevBox">${UI.adPrevHtml(g, b, budget, ch, tg)}</div>
      <div class="btns">${UI.btn('💾 Save ad plan', 'adSave', null, 'pri')}${budget ? UI.btn('⏹️ Stop ads', 'adStop', null, 'sm') : ''}</div></div>`;
    o += `<div class="card"><h3 style="margin-top:0">📏 What your ads really did</h3>${L ? UI.irow('adL' + b.id, L.flop ? '💨' : '📈', `Last month (${m(L.spent)})`, `+${Math.round(L.extra).toLocaleString()} ${esc(L.unit)}`, L.flop ? 'The campaign flopped: it did much less than usual.' : 'Counted from last month: what you sold versus what you would have sold without the ads.', null, `${L.extraRev ? `≈ ${m(L.extraRev)} extra sales` : ''}${L.full ? ' · ⚠️ you were full: more ads cannot sell more' : ''}${L.flop ? ' · flopped' : ''}`) : '<div class="mute">No ads ran last month.</div>'}
      ${H.length > 1 ? `<table class="small"><tr><th>Month</th><th class="n">Spent</th><th class="n">Extra</th></tr>${H.slice().reverse().map((x) => `<tr><td>${U.dateStr(x.m)}</td><td class="n">${m(x.spent)}</td><td class="n">+${Math.round(x.extra).toLocaleString()}${x.flop ? ' 💨' : ''}</td></tr>`).join('')}</table>` : ''}</div>`;
    o += `<div class="card"><h3 style="margin-top:0">Reputation & PR</h3><div>Reputation ${Math.round(b.rep)}/100 ${UI.bar(b.rep, 100)}</div><div class="mute">PR can speed up recovery after a hit, but can flop.</div>${UI.irow('prUse' + b.id, '📣', 'PR left this month', `${TG.USES.left(b, 'pr', g.month, TG.CONFIG.reputation.prPerMonth)}/${TG.CONFIG.reputation.prPerMonth}`, 'You get 2 PR moves a month. The 2nd does half as much. Any more looks spammy or desperate and LOSES reputation.')}<div class="btns">${Object.entries(C.pr).map(([k, p]) => UI.btn(`${p.label} (${p.cost != null ? m(p.cost * g.world.priceIdx) : m(b.revAvg * p.costRev)}, ${U.pct(p.fail)} flop)`, 'pr', k, 'sm')).join('')}</div></div>`;
    return o;
  }
  UI.A.adSave = () => { const b = biz(); b.ads.budget = Math.max(0, Math.round(UI.num('adBudget', 0))); b.ads.channel = UI.val('adCh') || 'social'; b.ads.target = UI.val('adTg') || 'near'; UI.toast(b.ads.budget ? `Ad plan saved: ${m(b.ads.budget)}/mo from next month.` : 'Ad plan saved (no ads).'); UI.refresh(); };
  UI.A.adStop = () => { biz().ads.budget = 0; UI.toast('Ads stopped.'); UI.refresh(); };
  UI.adPrevHtml = (g, b, budget, ch, tg) => {
    if (!(budget > 0)) return '<div class="mute">No ads: type a budget to see what it would do.</div>';
    const plan = { budget, channel: ch || 'social', target: tg || 'near' }; const p = TG.V11.adSim(g, b, plan);
    if (!p) return '<div class="mute">Preview not available right now.</div>';
    const more = TG.V11.adMore(g, b, plan); const unit = TG.B.def(b).custWord || (TG.PR.good(b) || {}).unit || 'customers';
    const pays = p.net >= 0;
    return `<div class="ev ${p.full ? 'warn' : pays ? 'good' : 'info'}" id="adPrevRes">🔮 <b>${m(budget)}/mo</b> → about <b>+${U.pct(p.expBoost)}</b> more ${esc(unit)}${/s$/.test(unit) ? '' : 's'} wanting you (it flops ${U.pct(p.flopP)} of months)
      <table class="small"><tr><td>➕ Extra served next month</td><td class="n"><b>+${Math.max(0, Math.round(p.extraServed)).toLocaleString()}</b></td></tr>
      <tr><td>💰 Extra sales</td><td class="n"><b>${p.extraRev >= 0 ? '+' : '−'}${m(Math.abs(p.extraRev))}</b></td></tr>
      <tr><td>🧾 After the ad cost and extra supplies</td><td class="n"><b class="${pays ? 'good' : 'bad'}">${pays ? '+' : '−'}${m(Math.abs(p.net))}/mo</b></td></tr></table>
      ${pays ? '✅ Pays for itself' : p.slow ? '⏳ Costs more than it brings next month, but new users keep paying for months' : '❌ Costs more than it brings right now'} · 📉 the next ${m(500 * g.world.priceIdx)} adds only +${U.pct(more, 1)} more${p.full ? '<div class="small warn">⚠️ You are about full: extra customers get turned away. Add staff or gear first.</div>' : ''}</div>`;
  };
  UI.A.adPrev = () => { const bx = document.getElementById('adPrevBox'); if (!bx) return; const ch = UI.val('adCh') || 'social', tg = UI.val('adTg') || 'near'; bx.innerHTML = UI.adPrevHtml(TG.G, biz(), Math.max(0, Math.round(UI.num('adBudget', 0))), ch, tg); const w = document.getElementById('adWhat'); if (w) w.textContent = `${(TG.CONFIG.reputation.adChannels[ch] || {}).what || ''} ${(TG.CONFIG.v11.adTarget[tg] || {}).what || ''}`; };
  UI.A.pr = (k) => { TG.B.doPR(TG.G, biz(), k, 'You'); const d = TG.G.cur.decisions[TG.G.cur.decisions.length - 1]; UI.toast(d ? d.text : 'Done.', d && d.outcome === 'bad'); UI.refresh(); };

  // ---------- ownership ----------
  function own(g, b) {
    const F = TG.F, C = TG.CONFIG.finance; const v = F.bizValue(g, b);
    const prop = g.properties.find((p) => p.id === b.propId);
    const lastP = b.hist.length ? b.hist[b.hist.length - 1].profit : null;
    let o = `<div class="card"><div class="kv"><span>Profit last month</span><span>${lastP == null ? '–' : UI.signed(Math.round(lastP)).replace(/<[^>]+>/g, '')}</span><span>Estimated business value</span><span>${m(v)}</span><span>Outside owners</span><span>${U.pct(b.outside || 0)}${b.public ? ' (public)' : ''}</span><span>Sale price (incl. owned property)</span><span>${m(TG.B.saleValue(g, b))}</span></div><div class="mute">Value is based on recent profit, assets and reputation. Profit is after wages, supplies, rent and fees.</div></div>`;
    o += `<div class="card"><h3 style="margin-top:0">Raise money</h3><div class="mute">Investors pay cash now and take that share of profits forever (until you buy them back at a premium).</div><div class="btns">${[0.1, 0.2, 0.3].map((p) => { const off = F.investorOffer(g, b, p); return UI.btn(`Sell ${U.pct(p)} for ${m(off.cash)}`, 'invTake', p, 'sm', off.cash < 10000 || (b.outside || 0) + p > 0.9); }).join('')}
      ${UI.btn(`IPO (needs ${m(C.ipoMinValue)} value)`, 'ipo', null, 'sm', b.public || v < C.ipoMinValue)}${UI.btn(`Buy back (${m(v * (b.outside || 0) * 1.2)})`, 'buyBack', null, 'sm', !b.outside)}</div></div>`;
    o += `<div class="card"><h3 style="margin-top:0">Exit</h3><div class="btns">${UI.btn(`Sell business ${m(TG.B.saleValue(g, b))}`, 'bizSell', null, 'sm')}${UI.btn('Close (sell equipment, keep property)', 'bizClose', null, 'sm')}${UI.btn('Business bankruptcy', 'bizBk', null, 'sm badb')}</div>
      <div class="mute">Business bankruptcy is only allowed when this business's debts exceed its assets: it wipes linked loans but hurts your credit${prop ? '' : ''}.</div>
      <div class="row" style="margin-top:6px"><span class="small">Rename</span><input type="text" id="bizName" value="${esc(b.name)}" maxlength="30">${UI.btn('Save', 'bizRename', null, 'sm')}</div></div>`;
    return o;
  }
  UI.A.invTake = (p) => { UI.res(TG.F.takeInvestor(TG.G, biz(), Number(p)), 'Investors are in.'); UI.refresh(); };
  UI.A.ipo = () => { UI.res(TG.F.ipo(TG.G, biz()), 'IPO complete!'); UI.refresh(); };
  UI.A.buyBack = () => { UI.res(TG.F.buyBack(TG.G, biz()), 'Bought back all shares.'); UI.refresh(); };
  UI.A.bizSell = () => UI.confirm('Sell this business (and its owned property)?', 'bizSellGo');
  UI.A.bizSellGo = () => { const v = TG.B.sell(TG.G, UI.bizId); UI.closeModal(); UI.toast(`Sold for ${m(v)}.`); UI.go('biz'); };
  UI.A.bizClose = () => UI.confirm('Close this business? Equipment is sold, staff let go, property kept.', 'bizCloseGo');
  UI.A.bizCloseGo = () => { const g = TG.G, b = biz(); for (const e of TG.S.allStaff(b).slice()) TG.S.fire(g, b, e.id, 'business closed'); TG.B.close(g, b, 'closed by owner', false); UI.closeModal(); UI.toast('Closed.'); UI.go('biz'); };
  UI.A.bizBk = () => UI.confirm('File business bankruptcy? Only allowed if this business owes more than it owns.', 'bizBkGo');
  UI.A.bizBkGo = () => { const r = TG.F.businessBankruptcy(TG.G, UI.bizId); UI.closeModal(); if (UI.res(r, 'Filed.')) UI.go('biz'); };
  UI.A.bizRename = () => { const b = biz(); const n = UI.val('bizName').trim(); if (n) b.name = n.slice(0, 30); UI.refresh(); };

  UI.confirm = (text, act, arg) => UI.modal('Are you sure?', `<div class="card"><p>${esc(text)}</p><div class="btns">${UI.btn('Yes', act, arg, 'badb')}${UI.btn('Cancel', 'closeModal')}</div></div>`);
})();
