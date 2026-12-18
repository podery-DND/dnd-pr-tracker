/* Dumb n' Dumbbell — Semaine : plan des trainings, supersets, récurrence, suivi,
   Juice O'Clock, présence au gym (GPS), punitions de Monseigneur et fantômes du legday */
(window.DND_EXT ||= []).push(api => {
  'use strict';
  const { settings, saveSettings, $, esc, view, toast, setChrome, sermonHTML, todayISO, cameo, clang, pick } = api;

  const GROUPS = ['Chest', 'Dos', 'Jambes', 'Épaules', 'Biceps', 'Triceps', 'Abdos', 'Mollets', 'Fessiers', 'Avant-bras', 'Full body'];
  const LEG = new Set(['Jambes', 'Fessiers', 'Mollets']);
  const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const KEY = 'dnd.plan', PKEY = 'dnd.punish';

  // ---------------------------------------------------------------
  // Données
  // ---------------------------------------------------------------
  const load = (k, d) => Object.assign(d, api.safeParse(localStorage.getItem(k)));
  const P = load(KEY, { repeat: false, template: null, weeks: {}, checkins: [], juice: {}, customGroups: [], since: null });
  const PUN = load(PKEY, { shown: {} });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} };
  const savePun = () => { try { localStorage.setItem(PKEY, JSON.stringify(PUN)); } catch (e) {} };
  if (!P.since) { P.since = todayISO(); save(); }

  // Dates locales en AAAA-MM-JJ
  const parse = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
  const iso = dt => { const d = new Date(dt); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const mondayOf = s => { const d = parse(s); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return iso(d); };
  const dayDate = (monday, i) => addDays(monday, i - 1);   // i = 1 (lundi) .. 7
  const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const fmtShort = s => parse(s).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short' });
  const allGroups = () => [...GROUPS, ...P.customGroups];

  const emptyDay = () => ({ blocks: [], time: '', done: false, auto: false });
  const cloneDays = days => { const o = {}; for (let i = 1; i <= 7; i++) { const d = days?.[i] || emptyDay(); o[i] = { blocks: JSON.parse(JSON.stringify(d.blocks || [])), time: d.time || '', done: false, auto: false }; } return o; };

  // La semaine existe dès qu'on la regarde; avec la récurrence, elle naît du modèle
  function week(monday, create = true) {
    if (P.weeks[monday]) return P.weeks[monday];
    if (!create) return null;
    const w = { days: P.repeat && P.template ? cloneDays(P.template) : cloneDays(null), fromTemplate: !!(P.repeat && P.template) };
    if (w.fromTemplate) { P.weeks[monday] = w; save(); }
    return w;
  }
  function putWeek(monday, w) { P.weeks[monday] = w; save(); }
  const hasPlan = w => w && Object.values(w.days).some(d => d.blocks.length);

  // Tous les jours d'entraînement réalisés (cases cochées + présences au gym)
  function doneDates() {
    const s = new Set(P.checkins);
    for (const [m, w] of Object.entries(P.weeks)) for (let i = 1; i <= 7; i++) if (w.days[i]?.done) s.add(dayDate(m, i));
    return [...s].sort();
  }
  function legDoneDates() {
    const out = [];
    for (const [m, w] of Object.entries(P.weeks)) for (let i = 1; i <= 7; i++) { const d = w.days[i]; if (d?.done && d.blocks.flat().some(g => LEG.has(g))) out.push(dayDate(m, i)); }
    return out.sort();
  }
  function lastTraining() { const d = doneDates().filter(x => x <= todayISO()); return d.length ? d[d.length - 1] : null; }
  function daysWithout() { const last = lastTraining() || P.since; return Math.max(0, daysBetween(last, todayISO())); }
  function streakWeeks() {   // semaines complètes d'affilée (tous les jours prévus cochés), en remontant
    let n = 0, m = mondayOf(todayISO());
    m = addDays(m, -7);
    while (P.weeks[m]) { const w = P.weeks[m]; const planned = Object.values(w.days).filter(d => d.blocks.length); if (!planned.length || planned.some(d => !d.done)) break; n++; m = addDays(m, -7); }
    return n;
  }
  // Legday sauté : un jour de jambes prévu, passé, non coché, et aucun legday fait depuis
  function skippedLegDay() {
    const today = todayISO(), legs = legDoneDates();
    let worst = null;
    for (const m of [addDays(mondayOf(today), -7), mondayOf(today)]) {
      const w = P.weeks[m]; if (!w) continue;
      for (let i = 1; i <= 7; i++) {
        const d = w.days[i], date = dayDate(m, i);
        if (date >= today || !d?.blocks.flat().some(g => LEG.has(g)) || d.done || (d.since && d.since > date)) continue;
        if (legs.some(x => x > date)) continue;
        if (!worst || date > worst) worst = date;
      }
    }
    return worst;
  }
  api.plan = { doneDates, legDoneDates, checkins: () => P.checkins.slice(), streakWeeks, daysWithout, lastTraining };

  function setDone(monday, i, on, auto = false) {
    const w = week(monday); const d = w.days[i];
    const wasLeg = d.blocks.flat().some(g => LEG.has(g));
    d.done = on; d.auto = on && auto; d.doneAt = on ? Date.now() : null;
    putWeek(monday, w);
    if (on) {
      if (settings.sfx) clang();
      if (wasLeg && !skippedLegDay()) lift_ghosts();
      api.runHooks('afterSave', null, false);   // les badges d'assiduité se vérifient
    }
    applyGhosts();
  }

  // ---------------------------------------------------------------
  // Vue : la semaine
  // ---------------------------------------------------------------
  let viewMonday = null;
  const blockLabel = b => b.map(esc).join(b.length > 1 ? ' <span class="ss">⇄</span> ' : '');
  const juiceTime = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); const x = (h * 60 + m - 30 + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };

  function render(_, tab) {
    setChrome({ title: 'Semaine', tab });
    const today = todayISO(), thisMon = mondayOf(today);
    viewMonday ||= thisMon;
    const w = week(viewMonday);
    const prev = P.weeks[addDays(viewMonday, -7)];
    const offer = !P.weeks[viewMonday] && !P.repeat && hasPlan(prev) && viewMonday >= thisMon;
    const planned = Object.values(w.days).filter(d => d.blocks.length), done = Object.values(w.days).filter(d => d.done).length;

    const dayCards = DAYS.map((name, k) => {
      const i = k + 1, d = w.days[i], date = dayDate(viewMonday, i), isToday = date === today, past = date < today;
      const missed = past && d.blocks.length && !d.done && !(d.since && d.since > date);
      const blocks = d.blocks.length ? d.blocks.map(b => `<span class="blk ${b.length > 1 ? 'superset' : ''}">${blockLabel(b)}${b.length > 1 ? '<em>superset</em>' : ''}</span>`).join('') : '<span class="rest">Repos</span>';
      return `
        <div class="day ${isToday ? 'today' : ''} ${missed ? 'missed' : ''} ${d.done ? 'done' : ''}" data-i="${i}">
          <button type="button" class="day-main" data-edit="${i}">
            <div class="day-head"><b>${name}</b><span>${fmtShort(date)}${isToday ? ' · aujourd’hui' : ''}</span></div>
            <div class="day-blocks">${blocks}</div>
            ${d.time ? `<div class="day-time">${esc(d.time)} · <span>Juice O’Clock ${juiceTime(d.time)}</span></div>` : ''}
            ${d.auto ? '<div class="day-auto">Coché au gym (GPS)</div>' : ''}
            ${missed ? '<div class="day-missed">Manqué</div>' : ''}
          </button>
          <label class="check" aria-label="Fait"><input type="checkbox" data-done="${i}" ${d.done ? 'checked' : ''} ${date > today ? 'disabled' : ''}><i></i></label>
        </div>`;
    }).join('');

    view.innerHTML = `
      <div class="week-nav">
        <button class="chip" id="wkPrev" aria-label="Semaine précédente">‹</button>
        <div class="week-title"><b>Semaine du ${fmtShort(viewMonday)}</b><span>${done} fait${done > 1 ? 's' : ''} sur ${planned.length} prévu${planned.length > 1 ? 's' : ''}</span></div>
        <button class="chip" id="wkNext" aria-label="Semaine suivante">›</button>
      </div>
      ${viewMonday !== thisMon ? '<button class="btn btn-ghost btn-sm" id="wkNow" style="margin-bottom:12px">Revenir à cette semaine</button>' : ''}
      ${offer ? `<div class="offer">${sermonHTML('Nouvelle semaine, disciple. On reprend le même plan?')}<div class="row2" style="margin-top:12px"><button class="btn btn-primary btn-sm" id="ofOnce">Cette semaine</button><button class="btn btn-red btn-sm" id="ofAlways">Chaque semaine</button></div></div>` : ''}
      <div class="days">${dayCards}</div>
      <div class="spacer"></div>
      <label class="switch-row"><span>Répéter ce plan les semaines suivantes</span><span class="switch"><input type="checkbox" id="wkRepeat" ${P.repeat ? 'checked' : ''}><i></i></span></label>
      <p class="muted">Touche un jour pour choisir ses groupes musculaires, lier deux groupes en superset et fixer l’heure.</p>

      <div class="section-title">Juice O’Clock</div>
      <p class="muted">Ajoute ton horaire au Calendrier de l’iPhone : il sonne 30 minutes avant chaque training, même quand l’app est fermée.</p>
      <button class="btn btn-primary" id="icsBtn">Ajouter au Calendrier</button>
      <button class="btn btn-ghost" id="notifBtn">${('Notification' in window) && Notification.permission === 'granted' ? 'Alertes de l’app activées' : 'Activer les alertes de l’app'}</button>

      <div class="section-title">Mon gym</div>
      ${settings.gym ? `<p class="muted">Gym enregistré (rayon ${settings.gym.r} m). Quand tu ouvres l’app sur place, ta présence se coche toute seule.</p>` : '<p class="muted">Va au gym, puis enregistre sa position. Ensuite, ouvrir l’app sur place coche ta présence.</p>'}
      <button class="btn btn-ghost" id="gymSet">${settings.gym ? 'Je suis au gym : mettre à jour la position' : 'Je suis au gym : enregistrer la position'}</button>
      ${settings.gym ? '<button class="btn btn-ghost" id="gymCheck">Vérifier ma présence maintenant</button><button class="btn btn-danger btn-sm" id="gymDel" style="margin-top:12px">Oublier mon gym</button>' : ''}
    `;

    $('#wkPrev').onclick = () => { viewMonday = addDays(viewMonday, -7); render(null, tab); };
    $('#wkNext').onclick = () => { viewMonday = addDays(viewMonday, 7); render(null, tab); };
    if ($('#wkNow')) $('#wkNow').onclick = () => { viewMonday = thisMon; render(null, tab); };
    if (offer) {
      $('#ofOnce').onclick = () => { putWeek(viewMonday, { days: cloneDays(prev.days) }); render(null, tab); };
      $('#ofAlways').onclick = () => { P.repeat = true; P.template = cloneDays(prev.days); putWeek(viewMonday, { days: cloneDays(prev.days) }); toast('Plan répété chaque semaine'); render(null, tab); };
    }
    view.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openDay(viewMonday, +b.dataset.edit, () => render(null, tab)));
    view.querySelectorAll('[data-done]').forEach(c => c.onchange = () => { setDone(viewMonday, +c.dataset.done, c.checked); render(null, tab); });
    $('#wkRepeat').onchange = e => {
      P.repeat = e.target.checked;
      if (P.repeat) { P.template = cloneDays(week(viewMonday).days); putWeek(viewMonday, week(viewMonday)); toast('Ce plan se répétera chaque semaine'); }
      save();
    };
    $('#icsBtn').onclick = exportICS;
    $('#notifBtn').onclick = askNotif;
    $('#gymSet').onclick = setGym;
    if ($('#gymCheck')) $('#gymCheck').onclick = () => gpsCheck(true);
    if ($('#gymDel')) $('#gymDel').onclick = () => { if (confirm('Oublier la position de ton gym?')) { settings.gym = null; saveSettings(); render(null, tab); } };
  }

  // Feuille d'édition d'un jour : groupes, supersets, heure
  function openDay(monday, i, done) {
    api.closeSheet();
    const w = week(monday), d = w.days[i];
    let blocks = JSON.parse(JSON.stringify(d.blocks));
    let time = d.time;
    const bd = document.createElement('div'); bd.className = 'sheet-backdrop';
    const sh = document.createElement('div'); sh.className = 'sheet';
    document.body.append(bd, sh);
    const close = () => { bd.remove(); sh.remove(); };
    bd.onclick = close;
    function draw() {
      const chosen = new Set(blocks.flat());
      sh.innerHTML = `
        <div class="sheet-grab"></div>
        <div class="sheet-head"><h2>${DAYS[i - 1]} ${fmtShort(dayDate(monday, i))}</h2></div>
        <div class="sheet-body">
          <span class="label">Groupes musculaires</span>
          <div class="grp-grid">${allGroups().map(g => `<button type="button" class="grp ${chosen.has(g) ? 'on' : ''}" data-g="${esc(g)}">${esc(g)}</button>`).join('')}<button type="button" class="grp add" id="grpAdd">+ Autre</button></div>
          ${blocks.length ? `<span class="label" style="margin-top:16px">Ordre et supersets</span>
          <div class="blk-list">${blocks.map((b, k) => `
            <div class="blk-row ${b.length > 1 ? 'superset' : ''}">${blockLabel(b)}${b.length > 1 ? `<button type="button" class="chip" data-split="${k}">Séparer</button>` : ''}</div>
            ${k < blocks.length - 1 ? `<button type="button" class="ss-link" data-join="${k}">⇄ Superset avec le suivant</button>` : ''}`).join('')}</div>` : ''}
          <div class="field" style="margin-top:16px"><label class="label" for="dTime">Heure du training</label><input class="input" type="time" id="dTime" value="${esc(time)}"></div>
          ${time ? `<p class="muted">Juice O’Clock à ${juiceTime(time)}.</p>` : ''}
          ${P.repeat ? '<label class="switch-row"><span>Aussi pour les semaines suivantes</span><span class="switch"><input type="checkbox" id="dAll" checked><i></i></span></label><div style="height:12px"></div>' : ''}
          <div class="row2"><button type="button" class="btn btn-ghost btn-sm" id="dRest">Repos</button><button type="button" class="btn btn-red btn-sm" id="dSave">Enregistrer</button></div>
        </div>`;
      sh.querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
        const g = b.dataset.g;
        if (chosen.has(g)) blocks = blocks.map(x => x.filter(y => y !== g)).filter(x => x.length);
        else blocks.push([g]);
        time = $('#dTime', sh)?.value ?? time; draw();
      });
      $('#grpAdd', sh).onclick = () => { const n = (prompt('Nom du groupe') || '').trim(); if (n && !allGroups().includes(n)) { P.customGroups.push(n); save(); } if (n) blocks.push([n]); draw(); };
      sh.querySelectorAll('[data-join]').forEach(b => b.onclick = () => { const k = +b.dataset.join; blocks.splice(k, 2, [...blocks[k], ...blocks[k + 1]]); time = $('#dTime', sh).value; draw(); });
      sh.querySelectorAll('[data-split]').forEach(b => b.onclick = () => { const k = +b.dataset.split; blocks.splice(k, 1, ...blocks[k].map(g => [g])); time = $('#dTime', sh).value; draw(); });
      $('#dTime', sh).onchange = e => { time = e.target.value; draw(); };
      $('#dRest', sh).onclick = () => { blocks = []; time = ''; draw(); };
      $('#dSave', sh).onclick = () => {
        time = $('#dTime', sh).value;
        d.blocks = blocks; d.time = time; d.since = todayISO(); putWeek(monday, w);
        if (P.repeat && ($('#dAll', sh)?.checked ?? false)) {
          P.template ||= cloneDays(null);
          P.template[i] = { blocks: JSON.parse(JSON.stringify(blocks)), time, done: false, auto: false };
          // les semaines futures déjà créées suivent le modèle
          for (const m of Object.keys(P.weeks)) if (m > monday) { P.weeks[m].days[i].blocks = JSON.parse(JSON.stringify(blocks)); P.weeks[m].days[i].time = time; }
          save();
        }
        close(); done();
      };
    }
    draw();
  }

  // ---------------------------------------------------------------
  // Juice O'Clock : calendrier (.ics) et alerte quand l'app est ouverte
  // ---------------------------------------------------------------
  function exportICS() {
    const today = todayISO(), mon = mondayOf(today);
    const src = P.repeat && P.template ? P.template : week(mon).days;
    const pad = n => String(n).padStart(2, '0');
    const BY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const fold = s => s.replace(/([,;\\])/g, '\\$1');
    let ev = '';
    for (let i = 1; i <= 7; i++) {
      const d = src[i]; if (!d || !d.time || !d.blocks.length) continue;
      let date = dayDate(mon, i); if (date < today) date = addDays(date, 7);
      const [h, m] = d.time.split(':').map(Number);
      const start = date.replace(/-/g, '') + 'T' + pad(h) + pad(m) + '00';
      const what = d.blocks.map(b => b.join(b.length > 1 ? ' + ' : '')).join(' / ');
      ev += ['BEGIN:VEVENT', 'UID:dnd-' + BY[i - 1] + '-' + stamp + '@dumb-n-dumbbell', 'DTSTAMP:' + stamp, 'DTSTART:' + start, 'DURATION:PT1H30M',
        P.repeat ? 'RRULE:FREQ=WEEKLY;BYDAY=' + BY[i - 1] : '', 'SUMMARY:' + fold('Training : ' + what), 'DESCRIPTION:' + fold('Dumb n\' Dumbbell. Bench. Squat. Deadlift. Repeat.'),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT30M', 'DESCRIPTION:' + fold('JUICE O\'CLOCK! ' + what + ' dans 30 minutes.'), 'END:VALARM', 'END:VEVENT'].filter(Boolean).join('\r\n') + '\r\n';
    }
    if (!ev) return toast('Ajoute une heure à au moins un training');
    const ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Dumb n Dumbbell//PR Tracker//FR\r\nCALSCALE:GREGORIAN\r\n' + ev + 'END:VCALENDAR\r\n';
    const blob = new Blob([ics], { type: 'text/calendar' });
    const name = 'DnD-horaire-training.ics';
    const file = new File([blob], name, { type: 'text/calendar' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(() => {});
    else api.downloadBlob(blob, name);
  }

  async function askNotif() {
    if (!('Notification' in window)) return toast('Installe l’app sur l’écran d’accueil d’abord');
    const r = await Notification.requestPermission();
    toast(r === 'granted' ? 'Alertes activées' : 'Alertes refusées');
    if (location.hash === '#/semaine') render(null, 'semaine');
  }
  async function notify(title, body) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) reg.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: title });
      else new Notification(title, { body, icon: 'icons/icon-192.png' });
    } catch (e) {}
  }

  function juiceCheck() {
    const today = todayISO(), mon = mondayOf(today), i = (parse(today).getDay() + 6) % 7 + 1;
    const d = week(mon).days[i];
    if (!d || !d.time || !d.blocks.length || d.done || P.juice[today]) return false;
    const [h, m] = d.time.split(':').map(Number), now = new Date(), start = new Date(); start.setHours(h, m, 0, 0);
    const mins = (start - now) / 60000;
    if (mins > 30 || mins < -5) return false;
    P.juice[today] = true; save();
    const what = d.blocks.map(b => b.join(' + ')).join(' / ');
    notify('JUICE O’CLOCK', `${what} à ${d.time}. Shake, sels, ceinture.`);
    overlay('juice', 'JUICE O’CLOCK!', `${what} à ${d.time}. À l’heure du JUICE O’Clock, même ceux qui ne croient en rien se mettent à shaker.`, 'Je shake');
    return true;
  }
  setInterval(() => { if (!document.hidden && settings.name) juiceCheck(); }, 30000);

  // ---------------------------------------------------------------
  // Présence au gym (GPS, à l'ouverture)
  // ---------------------------------------------------------------
  const here = () => new Promise((res, rej) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }) : rej(new Error('no geo')));
  function dist(a, b) { const R = 6371000, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lon - a.lon); const s = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); }
  async function setGym() {
    try {
      const p = await here();
      settings.gym = { lat: p.coords.latitude, lon: p.coords.longitude, r: Math.max(120, Math.min(300, Math.round(p.coords.accuracy * 2))) };
      saveSettings(); toast('Position du gym enregistrée'); gpsCheck(true);
      if (location.hash === '#/semaine') render(null, 'semaine');
    } catch (e) { toast('Position refusée ou introuvable'); }
  }
  async function gpsCheck(manual = false) {
    if (!settings.gym) return false;
    const today = todayISO();
    if (!manual && P.checkins.includes(today)) return false;
    try {
      const p = await here();
      const d = dist(settings.gym, { lat: p.coords.latitude, lon: p.coords.longitude });
      if (d <= settings.gym.r + Math.min(p.coords.accuracy, 150)) {
        if (!P.checkins.includes(today)) P.checkins.push(today);
        const mon = mondayOf(today), i = (parse(today).getDay() + 6) % 7 + 1;
        const w = week(mon);
        if (!w.days[i].done) { save(); setDone(mon, i, true, true); }
        save();
        toast('Présence au gym cochée');
        if (location.hash === '#/semaine' || location.hash === '#/' || !location.hash) api.router();
        return true;
      }
      if (manual) toast(`Pas au gym : ${Math.round(d)} m`);
    } catch (e) { if (manual) toast('Position refusée ou introuvable'); }
    return false;
  }

  // ---------------------------------------------------------------
  // Punition : Monseigneur s'énerve selon les jours sans fer
  // ---------------------------------------------------------------
  const INSULTS = [
    null, null,
    ['Deux jours sans fer. Ton banc prend la poussière, pis moi je perds patience.', 'Ça fait deux jours. Même le vélo stationnaire a eu plus de visite que toi.', 'Le fer t’a appelé deux fois. T’as laissé sonner.'],
    ['{n} jours. Tes biceps ont déposé une plainte au presbytère.', '{n} jours sans training. Les cuissards te font de l’œil, mon fils. C’est mauvais signe.', 'Tu t’entraînes en esprit, c’est ça? L’esprit, ça lève pas 405.'],
    ['{n} jours. J’ai allumé un lampion pour tes gains. Il est déjà éteint.', '{n} jours. Ta créatine se demande ce qu’elle a fait de mal.', '{n} jours de silence. Même Dumb est inquiet, pis Dumb s’inquiète jamais.'],
    ['{n} jours. Officiellement, t’es rendu un adepte du cardio. Je prierai pour toi.', 'Ton RAW Total pleure dans le confessionnal. {n} jours, disciple. {n}.', 'J’ai rayé ton nom du registre de la Chapelle au crayon. Reviens avant que je sorte le crayon feutre.'],
    ['{n} jours. Les fantômes de tes anciens PR parlent de toi au passé.', 'Excommunié. Le banc a changé la serrure. Reviens à genoux, avec ta ceinture.', '{n} jours sans fer. Même les sels d’ammoniaque peuvent plus rien pour toi.'],
  ];
  const tierOf = n => n >= 14 ? 6 : n >= 8 ? 5 : n >= 5 ? 4 : n >= 3 ? 3 : n >= 2 ? 2 : 0;
  function punishCheck() {
    if (!settings.dropset) return false;
    const n = daysWithout(), t = tierOf(n), today = todayISO();
    if (!t || PUN.shown[today] >= t) return false;
    PUN.shown[today] = t; savePun();
    const line = pick(INSULTS[t]).replace(/\{n\}/g, n);
    notify('Monseigneur Dropset', line);
    overlay('punish t' + t, `${n} JOURS SANS FER`, line, t >= 5 ? 'Pardon, Monseigneur' : 'J’y vais');
    return true;
  }

  // Grande bulle de Monseigneur, plein écran
  function overlay(kind, title, line, btn) {
    document.querySelector('.dnd-overlay')?.remove();
    const el = document.createElement('div');
    el.className = 'dnd-overlay ' + kind;
    el.innerHTML = `<div class="stage"><div class="pow">${esc(title)}</div>${sermonHTML(line, 'Monseigneur Dropset')}<button class="btn btn-red" style="margin-top:22px">${esc(btn)}</button></div>`;
    el.querySelector('button').onclick = () => el.remove();
    document.body.appendChild(el);
  }

  // ---------------------------------------------------------------
  // Fantômes : le legday sauté hante l'app jusqu'au prochain legday
  // ---------------------------------------------------------------
  const GHOST = '<svg viewBox="0 0 120 150" aria-hidden="true"><defs><radialGradient id="gh" cx="50%" cy="35%" r="65%"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".6" stop-color="#dfe6ee" stop-opacity=".7"/><stop offset="1" stop-color="#b8c4d2" stop-opacity=".15"/></radialGradient></defs><path d="M60 6C30 6 12 30 12 60v70c0 6 6 8 10 4l9-9 9 11c3 3 6 3 9 0l11-12 11 12c3 3 6 3 9 0l9-11 9 9c4 4 10 2 10-4V60C108 30 90 6 60 6z" fill="url(#gh)"/><ellipse cx="44" cy="58" rx="8" ry="11" fill="#1c2430" opacity=".75"/><ellipse cx="76" cy="58" rx="8" ry="11" fill="#1c2430" opacity=".75"/><ellipse cx="60" cy="86" rx="9" ry="6" fill="#1c2430" opacity=".5"/></svg>';
  const DUMBBELL_GHOST = '<svg viewBox="0 0 160 90" aria-hidden="true"><g fill="#e8eef5"><rect x="12" y="18" width="22" height="54" rx="6" opacity=".55"/><rect x="34" y="28" width="12" height="34" rx="4" opacity=".55"/><rect x="46" y="40" width="68" height="10" rx="5" opacity=".5"/><rect x="114" y="28" width="12" height="34" rx="4" opacity=".55"/><rect x="126" y="18" width="22" height="54" rx="6" opacity=".55"/></g></svg>';
  let ghostLayer = null;
  function applyGhosts() {
    const skipped = skippedLegDay();
    document.body.classList.toggle('haunted', !!skipped);
    if (!skipped) { ghostLayer?.remove(); ghostLayer = null; return; }
    if (ghostLayer) return;
    ghostLayer = document.createElement('div');
    ghostLayer.className = 'ghosts';
    let html = '<div class="fog f1"></div><div class="fog f2"></div>';
    for (let k = 0; k < 7; k++) html += `<div class="ghost g${k}">${k % 3 === 2 ? DUMBBELL_GHOST : GHOST}</div>`;
    ghostLayer.innerHTML = html;
    document.body.appendChild(ghostLayer);
  }
  function lift_ghosts() { toast('Les fantômes repartent. Bon legday.'); }

  // ---------------------------------------------------------------
  // Accueil : la journée, les fantômes
  // ---------------------------------------------------------------
  api.hooks.home.push(() => {
    const today = todayISO(), mon = mondayOf(today), i = (parse(today).getDay() + 6) % 7 + 1, d = week(mon).days[i];
    const skipped = skippedLegDay();
    let html = '';
    if (skipped) html += `<div class="ghost-card"><img src="assets/ghost.webp" alt="Un dumbbell fantôme flotte dans un rack vide"><div><b>LEGDAY SAUTÉ</b><p>Le ${esc(fmtShort(skipped))}, tu as skippé tes jambes. Les fantômes rôdent dans l’app jusqu’à ton prochain legday.</p></div></div>`;
    html += `<div class="section-title">Aujourd’hui</div>
      <div class="today-card ${d.done ? 'done' : ''}">
        <a href="#/semaine" class="today-main"><b>${d.blocks.length ? d.blocks.map(b => b.map(esc).join(b.length > 1 ? ' ⇄ ' : '')).join(' · ') : (d.done ? 'Training libre' : 'Repos')}</b><span>${d.done && d.auto ? 'Coché au gym (GPS)' : d.time ? `${esc(d.time)} · Juice O’Clock ${juiceTime(d.time)}` : (d.blocks.length ? 'Pas d’heure fixée' : d.done ? 'Coché' : 'Planifie ta semaine')}</span></a>
        ${d.blocks.length || d.done ? `<label class="check" aria-label="Fait"><input type="checkbox" id="todayDone" ${d.done ? 'checked' : ''}><i></i></label>` : ''}
      </div>`;
    return { where: 'top', html, bind: v => { const c = v.querySelector('#todayDone'); if (c) c.onchange = () => { setDone(mon, i, c.checked); api.router(); }; } };
  });

  api.hooks.settings.push(() => ({ html: `<div class="section-title">Semaine et gym</div><a class="btn btn-ghost btn-sm" href="#/semaine">Plan, Juice O’Clock et position du gym</a>` }));

  async function wake() {
    week(mondayOf(todayISO()));   // la semaine en cours naît du modèle si la récurrence est active
    applyGhosts();
    const a = punishCheck();
    const b = juiceCheck();
    gpsCheck(false);
    return a || b;
  }
  api.hooks.startup.push(wake);
  api.hooks.resume.push(wake);

  api.routes.push([/^#\/semaine$/, render, 'semaine']);
});
