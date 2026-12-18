/* Dumb n' Dumbbell — Suppléments : réserves à la maison et liste d'épicerie */
(window.DND_EXT ||= []).push(api => {
  'use strict';
  const { $, esc, view, uid, toast, setChrome, sermonHTML, todayISO, fmtNum } = api;
  const KEY = 'dnd.supps';
  const S = Object.assign({ items: [], shop: [] }, api.safeParse(localStorage.getItem(KEY)));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  // Les suppléments connus, avec l'unité la plus courante
  const CATALOG = [
    ['Créatine monohydrate', 'g', 5], ['Protéine whey', 'g', 30], ['Isolat de whey', 'g', 30], ['Caséine', 'g', 30], ['Protéine végétale', 'g', 30],
    ['Gainer', 'g', 100], ['Pré-workout', 'portions', 1], ['BCAA', 'g', 10], ['EAA', 'g', 10], ['Électrolytes', 'portions', 1],
    ['Bêta-alanine', 'g', 3], ['Citrulline malate', 'g', 6], ['Caféine', 'comprimés', 1], ['Glutamine', 'g', 5], ['Multivitamine', 'comprimés', 1],
    ['Oméga-3', 'gélules', 2], ['Vitamine D3', 'gélules', 1], ['Magnésium', 'comprimés', 1], ['Zinc', 'comprimés', 1], ['ZMA', 'gélules', 3],
    ['Collagène', 'g', 10], ['Ashwagandha', 'gélules', 1], ['Mélatonine', 'comprimés', 1], ['Barres protéinées', 'unités', 1], ['Boissons protéinées', 'unités', 1],
  ];
  const UNITS = ['g', 'kg', 'portions', 'gélules', 'comprimés', 'unités', 'ml'];
  const parse = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  const num = v => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : 0; };
  const step = u => u === 'g' ? 50 : u === 'ml' ? 100 : 1;

  // Les doses quotidiennes se déduisent toutes seules, jour après jour
  function deduct() {
    const today = todayISO(); let changed = false;
    for (const it of S.items) {
      if (!it.dose) { it.last = today; continue; }
      const days = Math.round((parse(today) - parse(it.last || today)) / 86400000);
      if (days > 0) { it.qty = Math.max(0, it.qty - it.dose * days); it.last = today; changed = true; }
    }
    if (changed) save();
  }
  const isLow = it => it.qty <= (it.low ?? 0);
  const daysLeft = it => it.dose ? Math.floor(it.qty / it.dose) : null;

  function render(_, tab) {
    deduct();
    setChrome({ title: 'Suppléments', tab });
    const low = S.items.filter(isLow);
    const items = S.items.slice().sort((a, b) => (isLow(b) - isLow(a)) || a.name.localeCompare(b.name, 'fr'));
    const shopOpen = S.shop.filter(x => !x.done).length;
    view.innerHTML = `
      ${low.length ? sermonHTML(low.length === 1 ? `Ta réserve de ${low[0].name} est presque vide. La foi ne remplace pas la créatine.` : `${low.length} réserves presque vides. Le magasin t’attend, disciple.`, 'Monseigneur Dropset') : ''}
      <div class="section-title">Mes réserves</div>
      ${items.length ? `<div class="list">${items.map(it => `
        <div class="row supp ${isLow(it) ? 'low' : ''}" data-id="${it.id}">
          <button class="row-main supp-edit" data-edit="${it.id}" style="background:none;border:0;text-align:left;color:inherit;padding:0">
            <div class="row-title">${esc(it.name)}${isLow(it) ? '<span class="low-tag">À racheter</span>' : ''}</div>
            <div class="row-sub">${it.dose ? `${fmtNum(it.dose)} ${esc(it.unit)} par jour · ${daysLeft(it)} jour${daysLeft(it) > 1 ? 's' : ''} de réserve` : `Seuil : ${fmtNum(it.low ?? 0)} ${esc(it.unit)}`}</div>
          </button>
          <div class="qty"><button class="chip" data-minus="${it.id}" aria-label="Moins">−</button><b>${fmtNum(it.qty)}<small>${esc(it.unit)}</small></b><button class="chip" data-plus="${it.id}" aria-label="Plus">+</button></div>
        </div>`).join('')}</div>` : '<div class="empty"><h3>Armoire vide</h3>Ajoute tes suppléments pour suivre tes réserves.</div>'}
      <div style="height:12px"></div>
      <button class="btn btn-primary" id="spAdd">Ajouter un supplément</button>

      <div class="section-title">Liste d’épicerie</div>
      ${S.shop.length ? `<div class="list">${S.shop.map(x => `
        <label class="row shop ${x.done ? 'done' : ''}"><span class="check"><input type="checkbox" data-shop="${x.id}" ${x.done ? 'checked' : ''}><i></i></span>
          <div class="row-main"><div class="row-title">${esc(x.name)}</div>${x.qty ? `<div class="row-sub">${fmtNum(x.qty)} ${esc(x.unit || '')}</div>` : ''}</div>
          <button class="chip" data-del="${x.id}" aria-label="Retirer">×</button></label>`).join('')}</div>` : '<p class="muted">Rien sur la liste.</p>'}
      <div style="height:12px"></div>
      ${low.some(it => !S.shop.some(x => x.stockId === it.id && !x.done)) ? '<button class="btn btn-red" id="spLow">Ajouter ce qui manque</button>' : ''}
      <button class="btn btn-ghost" id="spShopAdd">Ajouter un article</button>
      ${S.shop.some(x => x.done) ? '<button class="btn btn-primary" id="spBought">J’ai fait l’épicerie</button>' : ''}
      ${shopOpen ? '<button class="btn btn-ghost" id="spShare">Partager la liste</button>' : ''}`;

    const byId = id => S.items.find(x => x.id === id);
    view.querySelectorAll('[data-plus]').forEach(b => b.onclick = () => { const it = byId(b.dataset.plus); it.qty = +(it.qty + step(it.unit)).toFixed(2); save(); render(null, tab); });
    view.querySelectorAll('[data-minus]').forEach(b => b.onclick = () => { const it = byId(b.dataset.minus); it.qty = Math.max(0, +(it.qty - step(it.unit)).toFixed(2)); save(); render(null, tab); });
    view.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editItem(byId(b.dataset.edit), () => render(null, tab)));
    view.querySelectorAll('[data-shop]').forEach(c => c.onchange = () => { S.shop.find(x => x.id === c.dataset.shop).done = c.checked; save(); render(null, tab); });
    view.querySelectorAll('[data-del]').forEach(b => b.onclick = e => { e.preventDefault(); S.shop = S.shop.filter(x => x.id !== b.dataset.del); save(); render(null, tab); });
    $('#spAdd').onclick = () => addSheet(() => render(null, tab));
    if ($('#spLow')) $('#spLow').onclick = () => {
      for (const it of S.items.filter(isLow)) if (!S.shop.some(x => x.stockId === it.id && !x.done)) S.shop.push({ id: uid(), name: it.name, qty: it.buy || null, unit: it.unit, stockId: it.id, done: false });
      save(); toast('Ajouté à la liste'); render(null, tab);
    };
    $('#spShopAdd').onclick = () => shopSheet(() => render(null, tab));
    if ($('#spBought')) $('#spBought').onclick = () => {
      let n = 0;
      for (const x of S.shop.filter(x => x.done)) { const it = x.stockId && byId(x.stockId); if (it && x.qty) { it.qty = +(it.qty + x.qty).toFixed(2); n++; } }
      S.shop = S.shop.filter(x => !x.done); save();
      toast(n ? 'Réserves mises à jour' : 'Liste nettoyée'); render(null, tab);
    };
    if ($('#spShare')) $('#spShare').onclick = () => {
      const text = 'Épicerie Dumb n’ Dumbbell\n' + S.shop.filter(x => !x.done).map(x => `- ${x.name}${x.qty ? ` (${fmtNum(x.qty)} ${x.unit || ''})` : ''}`).join('\n');
      if (navigator.share) navigator.share({ text }).catch(() => {}); else { navigator.clipboard?.writeText(text); toast('Liste copiée'); }
    };
  }

  // Feuille : choisir dans le catalogue ou créer un produit
  function sheet(html, bind) {
    api.closeSheet();
    const bd = document.createElement('div'); bd.className = 'sheet-backdrop';
    const sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="sheet-grab"></div>' + html;
    document.body.append(bd, sh);
    const close = () => { bd.remove(); sh.remove(); };
    bd.onclick = close; bind(sh, close);
  }
  const unitSelect = (id, v) => `<select class="input" id="${id}">${UNITS.map(u => `<option ${u === v ? 'selected' : ''}>${u}</option>`).join('')}</select>`;
  function formHTML(it) {
    return `
      <div class="field"><label class="label" for="fName">Produit</label><input class="input" id="fName" value="${esc(it.name || '')}" placeholder="Nom du produit"></div>
      <div class="row2"><div class="field"><label class="label" for="fQty">En réserve</label><input class="input" id="fQty" type="number" inputmode="decimal" value="${it.qty ?? ''}" placeholder="0"></div>
        <div class="field"><label class="label" for="fUnit">Unité</label>${unitSelect('fUnit', it.unit || 'g')}</div></div>
      <div class="row2"><div class="field"><label class="label" for="fDose">Dose par jour</label><input class="input" id="fDose" type="number" inputmode="decimal" value="${it.dose ?? ''}" placeholder="Facultatif"></div>
        <div class="field"><label class="label" for="fLow">Racheter sous</label><input class="input" id="fLow" type="number" inputmode="decimal" value="${it.low ?? ''}" placeholder="0"></div></div>
      <div class="field"><label class="label" for="fBuy">Quantité à acheter</label><input class="input" id="fBuy" type="number" inputmode="decimal" value="${it.buy ?? ''}" placeholder="Ex. : 1000"></div>
      <p class="muted">Avec une dose par jour, la réserve baisse toute seule chaque jour.</p>`;
  }
  function readForm(sh, it) {
    const name = $('#fName', sh).value.trim(); if (!name) { toast('Nomme le produit'); return null; }
    Object.assign(it, { name, qty: num($('#fQty', sh).value), unit: $('#fUnit', sh).value, dose: num($('#fDose', sh).value) || null, low: num($('#fLow', sh).value), buy: num($('#fBuy', sh).value) || null, last: todayISO() });
    return it;
  }
  function addSheet(done) {
    sheet(`<div class="sheet-head"><h2>Ajouter</h2><input class="input" id="spSearch" placeholder="Rechercher ou créer…" autocomplete="off"></div><div class="sheet-body" id="spList"></div>`, (sh, close) => {
      const list = $('#spList', sh);
      const draw = (q = '') => {
        const ql = q.trim().toLowerCase();
        const f = CATALOG.filter(([n]) => n.toLowerCase().includes(ql));
        list.innerHTML = f.map(([n, u, d]) => `<button type="button" class="ex-opt" data-n="${esc(n)}" data-u="${u}" data-d="${d}">${esc(n)} <small style="color:var(--text-3)">· ${u}</small></button>`).join('') +
          `<button type="button" class="ex-opt" data-custom="1">+ Produit personnalisé${ql ? ` « ${esc(q.trim())} »` : ''}</button>`;
        list.querySelectorAll('button').forEach(b => b.onclick = () => {
          const it = b.dataset.custom ? { name: q.trim(), unit: 'unités' } : { name: b.dataset.n, unit: b.dataset.u, dose: +b.dataset.d };
          close(); editItem(it, done, true);
        });
      };
      draw(); $('#spSearch', sh).oninput = e => draw(e.target.value);
    });
  }
  function editItem(it, done, isNew = false) {
    sheet(`<div class="sheet-head"><h2>${isNew ? 'Nouveau' : 'Modifier'}</h2></div><div class="sheet-body">${formHTML(it)}
      <div class="row2">${isNew ? '<span></span>' : '<button type="button" class="btn btn-danger btn-sm" id="fDel">Retirer</button>'}<button type="button" class="btn btn-red btn-sm" id="fSave">Enregistrer</button></div></div>`, (sh, close) => {
      $('#fSave', sh).onclick = () => { const r = readForm(sh, it); if (!r) return; if (isNew) { r.id = uid(); S.items.push(r); } save(); close(); done(); };
      if ($('#fDel', sh)) $('#fDel', sh).onclick = () => { if (!confirm(`Retirer ${it.name}?`)) return; S.items = S.items.filter(x => x !== it); save(); close(); done(); };
    });
  }
  function shopSheet(done) {
    sheet(`<div class="sheet-head"><h2>Article</h2></div><div class="sheet-body">
      <div class="field"><label class="label" for="hName">Article</label><input class="input" id="hName" list="hList" placeholder="Ex. : Créatine monohydrate"><datalist id="hList">${[...S.items.map(x => x.name), ...CATALOG.map(c => c[0])].map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>
      <div class="row2"><div class="field"><label class="label" for="hQty">Quantité</label><input class="input" id="hQty" type="number" inputmode="decimal" placeholder="1"></div>
        <div class="field"><label class="label" for="hUnit">Unité</label>${unitSelect('hUnit', 'unités')}</div></div>
      <button type="button" class="btn btn-red" id="hSave">Ajouter à la liste</button></div>`, (sh, close) => {
      $('#hName', sh).oninput = e => { const it = S.items.find(x => x.name === e.target.value) || null; const c = CATALOG.find(x => x[0] === e.target.value); if (it || c) $('#hUnit', sh).value = it ? it.unit : c[1]; };
      $('#hSave', sh).onclick = () => {
        const name = $('#hName', sh).value.trim(); if (!name) return toast('Nomme l’article');
        const it = S.items.find(x => x.name === name);
        S.shop.push({ id: uid(), name, qty: num($('#hQty', sh).value) || null, unit: $('#hUnit', sh).value, stockId: it ? it.id : null, done: false });
        save(); close(); done();
      };
    });
  }

  api.hooks.startup.push(() => { deduct(); return false; });
  api.routes.push([/^#\/supps$/, render, 'supps']);
});
