/* ui-v16.js - the second income line on each business, ground rent on bare land, the v16 note. */
(function () {
  const TG = globalThis.TG; const UI = TG.UI, U = TG.U; const esc = UI.esc; const m = (x) => U.money(x);
  const V = () => TG.V16;

  UI.sideCard = (g, b) => {
    const spec = V().spec(b); if (!spec) return '';
    V().ensure(b);
    const lv = V().lv(b);
    const p = V().preview(g, b);
    const last = (b.side && b.side.last) || {};
    const choices = spec.choices.map((label, i) => UI.btn(label, 'sideLv', String(i), 'xs' + (i === lv ? ' pri' : ''))).join('');
    const money = p ? `<div class="tiles">${UI.tile('sdR' + b.id, '💵', m(p.rev), 'Expected in', p.net >= 0 ? 'g' : 'y', 'About what this line brings in next month at the setting you are on.')}${UI.tile('sdC' + b.id, '🧾', m(p.cost), 'Expected cost', '', 'Its own costs, not the main line.')}${UI.tile('sdN' + b.id, '📊', (p.net >= 0 ? '+' : '−') + m(Math.abs(p.net)), 'Expected left', p.net >= 0 ? 'g' : 'r', 'In minus cost. A miss makes it worse. The odds are below.')}</div>` : '';
    return `<div class="card" id="sideCard"><h3 style="margin-top:0">${spec.icon} ${esc(spec.name)} ${UI.tipBtn('side' + b.id)}</h3>${UI.tipLine('side' + b.id, spec.help)}
      <div class="small">Main line: <b>${esc(spec.primary)}</b>. This line is separate. The price and the cost below are for the setting that is on now.</div>
      ${money}
      <div class="small">${p ? `Miss odds about ${U.pct(p.miss, 0)}. ${esc(p.why)}` : ''}</div>
      ${last.rev ? `<div class="small mute">Last month this line took in ${m(last.rev)} and cost ${m(last.cost || 0)}.${b.sideRep && b.sideRep[spec.name] ? ' ' + esc(b.sideRep[spec.name]) : ''}</div>` : (b.sideRep && b.sideRep[spec.name] ? `<div class="small mute">${esc(b.sideRep[spec.name])}</div>` : '')}
      <div class="btns">${choices}</div></div>`;
  };
  UI.A.sideLv = (v) => {
    const b = TG.B.get(TG.G, UI.bizId); if (!b) return;
    const spec = V().spec(b); V().ensure(b); b.side.lv = Number(v);
    const p = V().preview(TG.G, b);
    UI.toast(p ? `${spec.choices[b.side.lv]}: about ${m(p.rev)} in, ${m(p.cost)} cost, miss ${U.pct(p.miss, 0)}.` : 'Saved.');
    UI.refresh();
  };

  UI.landLeaseBtns = (g, h) => {
    const L = TG.CONFIG.v16.land; const lv = h.leaseLv | 0;
    const ask = lv ? TG.RE.value(g, h) * L.rate[lv] / 12 : 0;
    const btns = L.labels.map((label, i) => UI.btn(label, 'landLv', `${h.id}|${i}`, 'xs' + ((h.leaseLv | 0) === i ? ' pri' : ''))).join('');
    return `<div class="ev" id="landLease"><b>🗺️ Ground lease</b>
      <div class="small">${lv ? `Asking ${m(ask)}/mo. Odds a tenant is here: ${U.pct(L.occ[lv], 0)}. Odds they leave: ${U.pct(L.leave[lv], 0)} a month.${h.ground ? ' Someone is paying ' + m(h.ground.rent) + '.' : ' Empty right now.'}` : 'Off. The land only costs tax until you lease it or develop it.'}</div>
      <div class="btns">${btns}</div></div>`;
  };
  UI.A.landLv = (arg) => {
    const [id, lv] = String(arg).split('|');
    const r = V().setLease(TG.G, id, Number(lv));
    UI.toast(r.ok ? (r.ask ? `Ground rent ${m(r.ask)}/mo, about ${U.pct(r.occ, 0)} odds it fills.` : 'Ground lease off.') : 'Not land.');
    UI.refresh();
  };

  const showNotes = () => {
    const g = TG.G; if (!g || !g.v16notes || !g.v16notes.length || document.getElementById('modal')) return;
    const notes = g.v16notes; g.v16notes = null; UI.save();
    UI.modal('🆕 Game updated (v16)', `<div class="card">${notes.map((n) => `<div class="ev info">${esc(n)}</div>`).join('')}<div class="btns">${UI.btn('OK', 'closeModal', null, 'pri')}</div></div>`);
  };
  const r0 = UI.render; UI.render = () => { r0(); try { showNotes(); } catch (e) { console.error(e); } };
})();
