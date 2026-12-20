/* ui-v17.js - division switcher, second-division screens, profit headlines, v17 note. */
(function () {
  const TG = globalThis.TG; const UI = TG.UI, U = TG.U; const esc = UI.esc; const m = (x) => U.money(x);
  const V = () => TG.V17;
  const biz = () => TG.B.get(TG.G, UI.bizId);

  const profitOf = (b) => {
    const h = b.hist && b.hist[b.hist.length - 1];
    if (!h) return null;
    return h.profit != null ? h.profit : h.cash;
  };

  UI.divSwitch = (g, b) => {
    V().ensure(b);
    if (V().isFarm(b)) {
      const cur = b.farmView || 'cows';
      return `<div class="card" id="divSwitch"><div class="small mute">Farm sides</div><div class="btns">${TG.CONFIG.v17.farmAreas.map((a) => UI.btn(`${a.icon} ${a.name}`, 'farmView', a.id, 'sm' + (cur === a.id ? ' pri' : ''))).join('')}</div></div>`;
    }
    const s = V().spec(b); if (!s) return '';
    const view = (b.div2 && b.div2.view) || 'main';
    const open = b.div2 && b.div2.open;
    return `<div class="card" id="divSwitch"><div class="small mute">Divisions</div><div class="btns">
      ${UI.btn(`${TG.B.def(b).icon} ${esc(s.main)}`, 'divView', 'main', 'sm' + (view === 'main' ? ' pri' : ''))}
      ${UI.btn(`${s.icon} ${esc(s.name)}${open ? '' : ' (closed)'}`, 'divView', 'div2', 'sm' + (view === 'div2' ? ' pri' : ''))}
    </div></div>`;
  };
  UI.A.divView = (v) => { const b = biz(); V().ensure(b); if (b.div2) b.div2.view = v; UI.refresh(); };
  UI.A.farmView = (v) => { const b = biz(); b.farmView = v; UI.refresh(); };

  UI.div2Panel = (g, b) => {
    const s = V().spec(b); if (!s) return '';
    const d = V().ensure(b);
    if (!d.open) {
      const cost = V().setupCost(g, b);
      return `<div class="card" id="div2Closed"><h3 style="margin-top:0">${s.icon} ${esc(s.name)} ${UI.tipBtn('d2h' + b.id)}</h3>${UI.tipLine('d2h' + b.id, s.help)}
        <div class="tiles">${UI.tile('d2s' + b.id, '💵', m(cost), 'Setup cost', '', 'Pay once to open this side. Then hire its staff and buy its gear.')}</div>
        <div class="small">${esc(s.help)}</div>
        <div class="btns">${UI.btn(`Open ${esc(s.name)} · ${m(cost)}`, 'div2Open', null, 'pri', g.cash < cost)}</div></div>`;
    }
    const last = d.last || {};
    const cap = V().cap(g, b);
    const mk = V().market(g, b); const ask = d.ask != null ? d.ask : mk;
    const p = profitOf(b);
    let o = `<div class="tiles">
      ${UI.tile('d2p' + b.id, '💰', p == null ? '–' : (p >= 0 ? '+' : '−') + m(Math.abs(p)), 'Profit last month', p == null ? '' : p >= 0 ? 'g' : 'r', 'Whole business profit after wages, supplies, rent and fees. Matches the monthly money report.')}
      ${UI.tile('d2r' + b.id, '🛒', m(last.rev || 0), 'This division revenue', '', 'Sales or fees from this division only. Tap for the rest.')}
      ${UI.tile('d2c' + b.id, '📊', Math.round(cap.cap).toLocaleString(), 'Can handle', cap.cap < 1 ? 'r' : 'g', 'Limited by this division’s staff and gear.')}
      ${UI.tile('d2d' + b.id, '🧲', Math.round(last.demand || V().demand(g, b)).toLocaleString(), s.engine === 'jobs' ? 'Quotes waiting' : 'Wanted', '', 'Customers or quotes at your price.')}
    </div>`;
    o += `<div class="card"><h3 style="margin-top:0">${s.icon} ${esc(s.name)} ${UI.tipBtn('d2n' + b.id)}</h3>${UI.tipLine('d2n' + b.id, s.help)}
      <div class="small">${esc(d.note || s.help)}</div>
      <div class="btns">${UI.btn(d.paused ? '▶ Resume this division' : '⏸ Pause this division', 'div2Pause', null, 'sm')}${UI.btn(b.mainOn === false ? '▶ Resume main' : '⏸ Pause main', 'mainPause', null, 'sm')}${UI.btn('⚡ Quick setup this division', 'div2Quick', null, 'sm pri')}</div></div>`;
    // price
    o += `<div class="card"><h3>🏷️ Price ${UI.tipBtn('d2pr' + b.id)}</h3>${UI.tipLine('d2pr' + b.id, 'Above market, fewer customers. Below market, more customers but less each.')}
      <div class="pricebox"><span class="mk">📉 Market ${m(mk)}</span><span class="mk">🏷️ You ${d.ask != null ? m(ask) : 'follow market'}</span></div>
      <div class="row" style="margin-top:8px"><input type="number" id="d2Ask" min="1" value="${Math.round(ask)}">${UI.btn('✅ Set', 'd2AskSet', null, 'sm pri')}${UI.btn('= Market', 'd2AskMkt', null, 'sm')}</div></div>`;
    // stock
    if (s.stock) {
      const unit = s.stock.unitCost * g.world.priceIdx; const q = V().suggestStock(b) || 10;
      const h = TG.D.handler(g, b, 'stock');
      o += `<div class="card"><h3>${s.stock.icon} ${esc(s.stock.label)}</h3>
        <div class="tiles">${UI.tile('d2st' + b.id, '📦', Math.round(d.stock || 0).toLocaleString() + '/' + V().stockCap(b), 'On hand', (d.stock || 0) < 2 ? 'r' : 'g', 'This division’s own supplies.')}</div>
        <div class="small">${h ? `🤖 ${esc(h.label)} can reorder.` : '🙋 No manager: you buy supplies yourself.'} ${m(unit)} each.</div>
        <div class="row"><input type="number" id="d2Qty" min="1" value="${q}"><span class="small" id="d2QtyTot">${q} × ${m(unit)} = ${m(q * unit)}</span>${UI.btn('Buy', 'd2BuySt', null, 'sm pri')}</div></div>`;
    }
    // jobs
    if (s.engine === 'jobs') {
      o += `<div class="card"><h3>📝 Quotes</h3>${(d.offers || []).length ? d.offers.map((q) => `<div class="ev"><div class="row sp"><b>${esc(q.name)}</b><span>${m(q.value)}</span></div><div class="small">${q.months} month(s) · needs ${q.crew} people${q.qty && b.type === 'brand' ? ` · ${q.qty} pieces` : ''}</div><div class="btns">${UI.btn('Accept', 'd2Acc', q.id, 'xs pri')}${UI.btn('Decline', 'd2Dec', q.id, 'xs')}</div></div>`).join('') : '<div class="mute">No quotes waiting. Next Month brings new ones.</div>'}</div>`;
      o += `<div class="card"><h3>🔨 Jobs underway</h3>${(d.jobs || []).length ? d.jobs.map((j) => `<div class="irow"><span class="lb">${esc(j.name)}</span><span class="vl">${j.left} mo · ${m(j.value)}</span></div>`).join('') : '<div class="mute">None.</div>'}</div>`;
    }
    if (s.engine === 'members') o += `<div class="card"><h3>📄 Clients</h3><div class="big">${Math.round(d.members || 0)}</div><div class="mute">On a monthly retainer.</div></div>`;
    // staff / gear snapshot
    o += `<div class="card"><h3>👥 This division’s people</h3>${Object.keys(s.roles).map((r) => `<div class="irow"><span class="lb">${esc(s.roles[r].label)}</span><span class="vl">${V().staffOf(b, r).length}</span>${UI.btn('Hire', 'hireRole', r, 'xs')}</div>`).join('')}</div>`;
    o += `<div class="card"><h3>🛠️ This division’s gear</h3>${(s.equip || []).map((ed) => { const n = TG.E.count(b, ed.id); const pr = TG.E.price(g, b, ed.id, 'standard'); return `<div class="irow"><span class="lb">${esc(ed.label)}</span><span class="vl">${n} · ${m(pr)} each</span>${UI.btn('Buy', 'eqBuy', ed.id, 'xs')}</div>`; }).join('')}</div>`;
    // upgrades
    o += `<div class="card"><h3>⬆️ Division upgrades</h3>${(s.upgrades || []).map((up) => { const have = d.ups[up.id]; const cost = Math.round(up.cost * g.world.priceIdx); return `<div class="ev"><div class="row sp"><b>${esc(up.label)}</b><span>${have ? 'Owned' : m(cost)}</span></div><div class="small">${esc(up.txt)}${up.monthly ? ` · ${m(up.monthly * g.world.priceIdx)}/mo` : ''}</div>${have ? '' : `<div class="btns">${UI.btn('Buy', 'd2Up', up.id, 'xs pri', g.cash < cost)}</div>`}</div>`; }).join('')}</div>`;
    return o;
  };

  UI.farmPanel = (g, b) => {
    const view = b.farmView || 'cows';
    const a = TG.CONFIG.v17.farmAreas.find((x) => x.id === view) || TG.CONFIG.v17.farmAreas[0];
    const A = b.farm && b.farm.areas && b.farm.areas[view];
    const p = profitOf(b);
    let o = `<div class="tiles">
      ${UI.tile('fmp' + b.id, '💰', p == null ? '–' : (p >= 0 ? '+' : '−') + m(Math.abs(p)), 'Profit last month', p == null ? '' : p >= 0 ? 'g' : 'r', 'Farm profit after every cost. Matches the monthly money report.')}
      ${UI.tile('fma' + b.id, a.icon, A ? Math.round(A.acres) : 0, a.name + ' acres', '', a.help)}
      ${UI.tile('fms' + b.id, '🌱', A ? U.pct(A.soil || 0) : '–', 'Soil', A && A.soil < 0.5 ? 'y' : 'g', 'Soil sets yield. Spray when it drops.')}
    </div>`;
    o += `<div class="card"><h3 style="margin-top:0">${a.icon} ${esc(a.name)}</h3><div class="small">${esc(a.help)}</div>
      <div class="btns">${UI.btn('🗺️ Land: move acres', 'tab', 'biz:model', 'sm')}</div></div>`;
    if (view === 'orchard') {
      const st = b.stand || {};
      if (!st.open) {
        const cost = Math.round(TG.CONFIG.v17.stand.setup * g.world.priceIdx);
        o += `<div class="card"><h3>🧺 Farm stand</h3><div class="small">Sell some fruit and crops to visitors in harvest months. Setup ${m(cost)}. Price each is in the setup; total is ${m(cost)}.</div>
          <div class="btns">${UI.btn(`Open stand · ${m(cost)}`, 'standOpen', null, 'pri', g.cash < cost)}</div></div>`;
      } else o += `<div class="card"><h3>🧺 Farm stand</h3><div class="small">${esc(st.note || 'Open. Sells a share of the harvest at a higher price.')}</div></div>`;
    }
    return o;
  };

  UI.A.div2Open = () => { const r = V().open(TG.G, biz()); UI.toast(r.ok ? 'Division opened. Hire staff and buy gear.' : r.msg, !r.ok); UI.refresh(); };
  UI.A.div2Quick = () => { V().quick(TG.G, biz()); UI.toast('Bought starter gear, hired people, filled supplies if cash allowed.'); UI.refresh(); };
  UI.A.div2Pause = () => { const b = biz(); V().setDiv2(b, !!(b.div2 && b.div2.paused)); UI.refresh(); };
  UI.A.mainPause = () => { const b = biz(); V().setMain(b, b.mainOn === false); UI.refresh(); };
  UI.A.d2AskSet = () => { const v = UI.num('d2Ask', 0); if (!(v > 0)) return UI.toast('Type a price.', true); V().setPrice(biz(), v); UI.refresh(); };
  UI.A.d2AskMkt = () => { V().setPrice(biz(), null); UI.refresh(); };
  UI.A.d2BuySt = () => { const b = biz(); const q = Math.max(1, Math.round(UI.num('d2Qty', 1))); const got = V().buyStock(TG.G, b, q); UI.toast(got ? `Bought ${got}.` : 'Could not buy.', !got); UI.refresh(); };
  UI.A.d2Acc = (id) => { const r = V().accept(TG.G, biz(), id, 'You'); UI.toast(r.ok ? 'Job accepted.' : r.msg, !r.ok); UI.refresh(); };
  UI.A.d2Dec = (id) => { V().decline(biz(), id); UI.refresh(); };
  UI.A.d2Up = (id) => { const r = V().buyUp(TG.G, biz(), id); UI.toast(r.ok ? r.txt : r.msg, !r.ok); UI.refresh(); };
  UI.A.standOpen = () => { const r = V().openStand(TG.G, biz()); UI.toast(r.ok ? 'Farm stand opened.' : r.msg, !r.ok); UI.refresh(); };

  // wrap business screen: switcher on top, division body when selected
  const bizd0 = UI.screens.bizd;
  UI.screens.bizd = () => {
    const g = TG.G, b = biz(); if (!b) return bizd0();
    V().ensure(b);
    const html = bizd0();
    const t = UI.curTab('biz', 'overview');
    if (t !== 'overview') {
      return html.replace(/(<div class="tabs">)/, UI.divSwitch(g, b) + '$1');
    }
    const view = V().isFarm(b) ? 'farm' : ((b.div2 && b.div2.view) || 'main');
    if (view === 'div2') {
      const d = TG.B.def(b);
      const tabs = [['overview', '📋 Now'], ['rep', '📊 Reports'], ['staff', '👥 Staff'], ['mgr', '🧑‍💼 Manager'], ['equip', '🛠️ Gear'], ['upg', '⬆️ Upgrades'], ['mkt', '📣 Ads']];
      if (TG.UI.modelPanel[d.model]) tabs.splice(2, 0, ['model', TG.UI.modelPanel[d.model].label]);
      tabs.push(['own', '🔑 Owner']);
      return `<div class="row sp"><h2>${d.icon} ${esc(b.name)}</h2>${UI.btn('◀ All', 'go', 'biz', 'sm')}</div>${UI.divSwitch(g, b)}${UI.tabs('biz', tabs)}${UI.div2Panel(g, b)}`;
    }
    if (view === 'farm') {
      return html.replace(/(<div class="tabs">)/, UI.divSwitch(g, b) + '$1').replace(/(<div class="tiles">)/, UI.farmPanel(g, b) + '$1');
    }
    return html.replace(/(<div class="tabs">)/, UI.divSwitch(g, b) + '$1');
  };

  // hide the old v16 slider card
  UI.sideCard = () => '';

  // profit labels on home tiles
  const card0 = UI.bizCard;
  UI.bizCard = (b) => {
    let o = card0(b);
    o = o.replace('Cash made last month', 'Profit last month');
    return o;
  };

  const help0 = UI.bizHelp;
  UI.bizHelp = (g, k) => {
    let o = help0(g, k);
    const H = TG.CONFIG.v12.help[k] || {};
    if (H.streams) o = o.replace('<h4>💸 Main costs</h4>', `<h4>🔀 Two divisions</h4><ul class="plain small">${H.streams.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h4>💸 Main costs</h4>`);
    return o;
  };

  const showNotes = () => {
    const g = TG.G; if (!g || !g.v17notes || !g.v17notes.length || document.getElementById('modal')) return;
    const notes = g.v17notes; g.v17notes = null; UI.save();
    UI.modal('🆕 Game updated (v17)', `<div class="card">${notes.map((n) => `<div class="ev info">${esc(n)}</div>`).join('')}<div class="btns">${UI.btn('OK', 'closeModal', null, 'pri')}</div></div>`);
  };
  const r0 = UI.render; UI.render = () => { r0(); try { showNotes(); } catch (e) { console.error(e); } };
})();
