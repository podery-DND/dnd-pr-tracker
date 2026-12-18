/* Dumb n' Dumbbell — Badges : l'évolution des PR, des exercices et de l'assiduité */
(window.DND_EXT ||= []).push(api => {
  'use strict';
  const { settings, $, esc, view, setChrome, sermonHTML, todayISO, clang, pick, Store, annotate, fromKg, fmtNum, fmtRatio, unitLabel, fmtDate } = api;
  const KEY = 'dnd.badges';
  const LB = 0.45359237;
  const B = Object.assign({ got: {}, seeded: false }, api.safeParse(localStorage.getItem(KEY)));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(B)); } catch (e) {} };

  // ---------------------------------------------------------------
  // Le catalogue. v(ctx) donne la valeur atteinte, goal la cible : progrès = v / goal
  // ---------------------------------------------------------------
  const plates = (ex, short, list) => list.map(([lbs, name]) => ({
    id: `${short.toLowerCase()}-${lbs}`, cat: short, mark: String(lbs), name, goal: lbs, unit: 'lbs',
    desc: `${short} à ${lbs} lbs ou plus.`, v: c => c.bestLbs[ex] || 0,
  }));
  const ratio = (ex, short, list) => list.map(([x, name]) => ({
    id: `${short.toLowerCase()}-x${x}`, cat: 'Ratio', mark: '×' + String(x).replace('.', ','), name, goal: x, ratio: true,
    desc: `${short} à ${String(x).replace('.', ',')} fois ton poids.`, v: c => c.bestRatio[ex] || 0,
  }));
  const CATALOG = [
    { id: 'premier-sceau', cat: 'Sceaux', mark: '1', name: 'Premier sceau', desc: 'Sceller ton premier PR.', goal: 1, v: c => c.prs },
    { id: 'dix-sceaux', cat: 'Sceaux', mark: '10', name: 'Dix sceaux', desc: 'Sceller 10 PR.', goal: 10, v: c => c.prs },
    { id: 'cinquante-sceaux', cat: 'Sceaux', mark: '50', name: 'La cire coule', desc: 'Sceller 50 PR.', goal: 50, v: c => c.prs },
    { id: 'mois-de-feu', cat: 'Sceaux', mark: '3', name: 'Mois de feu', desc: '3 PR en 30 jours.', goal: 3, v: c => c.prs30 },
    { id: 'touche-a-tout', cat: 'Sceaux', mark: '8', name: 'Touche-à-tout', desc: 'Un PR dans 8 exercices différents.', goal: 8, v: c => c.exercises },
    ...plates('Bench Press', 'Bench', [[135, 'Une plate'], [225, 'Deux plates'], [315, 'Trois plates'], [405, 'Quatre plates'], [495, 'Cinq plates']]),
    ...plates('Squat', 'Squat', [[225, 'Deux plates'], [315, 'Trois plates'], [405, 'Quatre plates'], [495, 'Cinq plates'], [585, 'Six plates']]),
    ...plates('Deadlift', 'Deadlift', [[315, 'Trois plates'], [405, 'Quatre plates'], [495, 'Cinq plates'], [585, 'Six plates'], [675, 'Sept plates']]),
    { id: 'club-1000', cat: 'RAW Total', mark: '1000', name: 'Club des 1000', desc: 'RAW Total de 1000 lbs.', goal: 1000, unit: 'lbs', v: c => c.totalLbs },
    { id: 'club-1200', cat: 'RAW Total', mark: '1200', name: 'Club des 1200', desc: 'RAW Total de 1200 lbs.', goal: 1200, unit: 'lbs', v: c => c.totalLbs },
    { id: 'club-1500', cat: 'RAW Total', mark: '1500', name: 'Club des 1500', desc: 'RAW Total de 1500 lbs.', goal: 1500, unit: 'lbs', v: c => c.totalLbs },
    ...ratio('Bench Press', 'Bench', [[1, 'Son propre poids'], [1.5, 'Bench et demi']]),
    ...ratio('Squat', 'Squat', [[1.5, 'Cuisses de bronze'], [2, 'Double squat']]),
    ...ratio('Deadlift', 'Deadlift', [[2, 'Double soulevé'], [2.5, 'Arracheur de sol']]),
    { id: 'total-x5', cat: 'Ratio', mark: '×5', name: 'Cinq fois toi', desc: 'RAW Total à 5 fois ton poids.', goal: 5, ratio: true, v: c => c.totalRatio },
    { id: 'premiere-case', cat: 'Assiduité', mark: '✓', name: 'Première case', desc: 'Cocher ton premier training.', goal: 1, v: c => c.trainings },
    { id: 'trainings-25', cat: 'Assiduité', mark: '25', name: 'Habitué', desc: '25 trainings cochés.', goal: 25, v: c => c.trainings },
    { id: 'trainings-100', cat: 'Assiduité', mark: '100', name: 'Pilier de la Chapelle', desc: '100 trainings cochés.', goal: 100, v: c => c.trainings },
    { id: 'semaine-parfaite', cat: 'Assiduité', mark: '7', name: 'Semaine parfaite', desc: 'Tous les trainings prévus d’une semaine, cochés.', goal: 1, v: c => c.perfect },
    { id: 'mois-parfait', cat: 'Assiduité', mark: '4', name: 'Mois sans faille', desc: '4 semaines parfaites d’affilée.', goal: 4, v: c => c.streak },
    { id: 'legday-10', cat: 'Assiduité', mark: 'L', name: 'Fidèle du legday', desc: '10 legdays cochés.', goal: 10, v: c => c.legs },
    { id: 'pelerin-10', cat: 'Assiduité', mark: 'GPS', name: 'Pèlerin', desc: '10 présences au gym cochées par GPS.', goal: 10, v: c => c.checkins },
  ];
  const CATS = ['Sceaux', 'Bench', 'Squat', 'Deadlift', 'RAW Total', 'Ratio', 'Assiduité'];
  const COLORS = { Sceaux: 'var(--accent)', Bench: 'var(--yellow)', Squat: 'var(--red)', Deadlift: 'var(--purple)', 'RAW Total': 'var(--yellow)', Ratio: 'var(--purple)', 'Assiduité': '#3FA34D' };

  // ---------------------------------------------------------------
  // Contexte calculé à partir des records et de la semaine
  // ---------------------------------------------------------------
  async function context() {
    const recs = annotate(await Store.all());
    const c = { bestLbs: {}, bestRatio: {}, prs: 0, prs30: 0, exercises: 0, totalLbs: 0, totalRatio: 0 };
    const today = todayISO(), d30 = new Date(); d30.setDate(d30.getDate() - 30);
    const iso30 = d30.toISOString().slice(0, 10);
    const exSet = new Set(), single = {}, e1 = {};
    for (const r of recs) {
      const lbs = r.weightKg / LB;
      c.bestLbs[r.exercise] = Math.max(c.bestLbs[r.exercise] || 0, lbs + 1e-6);
      const ra = api.ratioOf(r); if (ra) c.bestRatio[r.exercise] = Math.max(c.bestRatio[r.exercise] || 0, ra + 1e-9);
      if (r._isPR) { c.prs++; exSet.add(r.exercise); if (r.date >= iso30 && r.date <= today) c.prs30++; }
      if (r.reps === 1) single[r.exercise] = Math.max(single[r.exercise] || 0, r.weightKg);
      e1[r.exercise] = Math.max(e1[r.exercise] || 0, api.e1rmKg(r));
    }
    c.exercises = exSet.size;
    let tot = 0, n = 0;
    for (const ex of api.BIG3) { const v = single[ex] || e1[ex]; if (v) { tot += v; n++; } }
    if (n === 3) { c.totalLbs = tot / LB + 1e-6; c.totalRatio = settings.bodyKg ? tot / settings.bodyKg + 1e-9 : 0; }
    const P = api.plan;
    c.trainings = P ? P.doneDates().filter(x => x <= today).length : 0;
    c.legs = P ? P.legDoneDates().length : 0;
    c.checkins = P ? P.checkins().length : 0;
    c.streak = P ? P.streakWeeks() : 0;
    c.perfect = c.streak >= 1 ? 1 : 0;
    return c;
  }

  // ---------------------------------------------------------------
  // Débloquer, célébrer
  // ---------------------------------------------------------------
  async function check({ celebrate = true } = {}) {
    const c = await context(), fresh = [];
    for (const b of CATALOG) if (!B.got[b.id] && b.v(c) >= b.goal - 1e-9) { B.got[b.id] = todayISO(); fresh.push(b); }
    if (fresh.length) save();
    if (celebrate && fresh.length) await show(fresh);
    return fresh;
  }
  const BLESS = ['Que ce badge brille plus que ta ceinture.', 'Le fer te reconnaît, disciple.', 'Accroche-le au mur de la Chapelle.', 'Même Dumbbelldore applaudit. Lentement, mais il applaudit.'];

  function medal(b, got, big = false) {
    return `<div class="medal ${got ? 'got' : 'locked'} ${big ? 'big' : ''}" style="--mc:${COLORS[b.cat] || 'var(--yellow)'}"><span>${esc(b.mark)}</span></div>`;
  }
  // Une seule célébration, même quand plusieurs badges tombent d'un coup
  function show(list) {
    return new Promise(resolve => {
      if (settings.sfx) clang();
      const b = list[list.length - 1], more = list.slice(0, -1);
      const el = document.createElement('div');
      el.className = 'celebrate badge-cel';
      el.innerHTML = `<div class="stage">${medal(b, true, true)}<div class="pow" style="font-size:46px">${list.length > 1 ? list.length + ' BADGES!' : 'BADGE DÉBLOQUÉ!'}</div>
        <div class="what">${esc(b.name)}<small>${esc(b.desc)}</small></div>
        ${more.length ? `<div class="cel-more">${more.map(x => `<div>${medal(x, true)}<span>${esc(x.name)}</span></div>`).join('')}</div>` : ''}
        ${sermonHTML(pick(BLESS), 'Monseigneur Dropset')}<div class="tap">Touche pour continuer</div></div>`;
      document.body.appendChild(el);
      let closed = false; const done = () => { if (closed) return; closed = true; el.remove(); resolve(); };
      setTimeout(() => el.addEventListener('click', done), 500);
      setTimeout(done, 5000);
    });
  }

  // ---------------------------------------------------------------
  // Vue : tous les badges
  // ---------------------------------------------------------------
  async function render(_, tab) {
    setChrome({ title: 'Badges', back: true, tab: 'home' });
    const c = await context();
    const n = CATALOG.filter(b => B.got[b.id]).length;
    const fmtGoal = b => b.ratio ? fmtRatio(b.goal) : b.unit === 'lbs' ? (settings.unit === 'kg' ? fmtNum(fromKg(b.goal * LB, 'kg')) + ' kg' : b.goal + ' lbs') : b.goal;
    const fmtVal = b => { const v = b.v(c); return b.ratio ? fmtRatio(v || 0) : b.unit === 'lbs' ? (settings.unit === 'kg' ? fmtNum(fromKg(v * LB, 'kg')) : fmtNum(v)) : Math.floor(v); };
    view.innerHTML = `
      <div class="badge-count"><b>${n}</b> sur ${CATALOG.length} badges</div>
      ${CATS.map(cat => `
        <div class="section-title">${esc(cat)}</div>
        <div class="badge-grid">${CATALOG.filter(b => b.cat === cat).map(b => {
          const got = B.got[b.id], p = Math.min(1, (b.v(c) || 0) / b.goal);
          return `<div class="badge ${got ? 'got' : ''}">${medal(b, got)}<b>${esc(b.name)}</b><small>${esc(b.desc)}</small>
            ${got ? `<em>Débloqué le ${esc(fmtDate(got))}</em>` : `<div class="bar"><i style="width:${(p * 100).toFixed(1)}%"></i></div><em>${fmtVal(b)} / ${fmtGoal(b)}</em>`}</div>`;
        }).join('')}</div>`).join('')}`;
  }

  // Accueil : les derniers badges et le lien
  api.hooks.home.push(async () => {
    const got = CATALOG.filter(b => B.got[b.id]).sort((a, b) => B.got[b.id].localeCompare(B.got[a.id])).slice(0, 4);
    return { where: 'bottom', html: `<div class="section-title">Badges</div>
      <a class="badge-strip" href="#/badges">${got.length ? got.map(b => `<div class="bs">${medal(b, true)}<span>${esc(b.name)}</span></div>`).join('') : '<p class="muted" style="margin:0">Aucun badge encore. Le premier sceau t’attend.</p>'}<span class="bs-more">${Object.keys(B.got).length}/${CATALOG.length} ›</span></a>` };
  });

  api.hooks.afterSave.push(() => check());
  // Première ouverture avec des données : on débloque sans tambour ni trompette
  api.hooks.startup.push(async () => { if (!B.seeded) { await check({ celebrate: false }); B.seeded = true; save(); return false; } await check(); return false; });
  api.routes.push([/^#\/badges$/, render, 'home']);
  api.badges = { check, CATALOG };
});
