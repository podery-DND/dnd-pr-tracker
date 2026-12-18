/* Dumb n' Dumbbell — PR Tracker (PWA, données locales) */
(() => {
  'use strict';

  // ---------------------------------------------------------------
  // Exercices
  // ---------------------------------------------------------------
  const BIG3 = ['Bench Press', 'Squat', 'Deadlift'];
  const EXERCISES = {
    'Big 3': BIG3,
    'Poitrine': ['Incline Bench Press', 'Close-Grip Bench Press', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Weighted Dip'],
    'Dos': ['Barbell Row', 'Pendlay Row', 'Weighted Pull-Up', 'Lat Pulldown', 'Seated Cable Row', 'T-Bar Row'],
    'Jambes': ['Front Squat', 'Romanian Deadlift', 'Sumo Deadlift', 'Leg Press', 'Hip Thrust', 'Bulgarian Split Squat', 'Hack Squat'],
    'Épaules': ['Overhead Press', 'Push Press', 'Seated Dumbbell Press'],
    'Bras': ['Barbell Curl', 'EZ-Bar Curl', 'Skull Crusher', 'Dumbbell Curl'],
  };
  const KG_PER_LB = 0.45359237;

  // ---------------------------------------------------------------
  // Paroles de Monseigneur Dropset (tirées de la série + quelques nouvelles)
  // ---------------------------------------------------------------
  // Les grandes citations de Monseigneur
  const GRANDES = [
    'Le cardio est interdit, les cuissards brûlent, pis quiconque prononce “zone 2” devra s’expliquer devant le banc.',
    'Le vendredi, le Seigneur se reposa. Il avait fait jambes le jeudi.',
    'À l’heure du JUICE O’Clock, même ceux qui ne croient en rien se mettent à shaker.',
    'Le seul vélo que je bénis, c’est celui que le concierge pousse vers la sortie.',
    'Y’en a qui voient la lumière au bout du tunnel. Moi, j’ai fermé les yeux en me relevant d’un squat pis j’ai vu des étoiles. J’ai pris ça pour un oui.',
    'Si t’as le souffle pour m’expliquer que t’avais encore deux reps, on va les faire tout de suite.',
    'Le bon spotter a les mains proches et l’ego loin.',
    'Le spotter qui dit “c’était tout toi” après avoir fait un rowing mérite la moitié de ton PR.',
    'Si ta barre rebondit sur ton chest, demande au banc s’il veut compter la rep. Il a participé autant que toi.',
    'Les plaques de chaque bord doivent être égales. J’ai déjà vu un miracle. C’était pas ça.',
    'Si tu prends toute la place devant le rack pour curler, je vais te donner le goût de prier debout.',
    'Range tes plaques. Le prochain fidèle a déjà ses propres péchés à soulever.',
    'Le ciel pardonne. La gravité tient ses dossiers à jour.',
    'À la Chapelle, même le silence fait du bruit quand deux plaques de 45 se touchent.',
    'Le banc peut être partagé. Le gars qui pose sa serviette dessus avant de partir jaser au rack sera partagé lui aussi.',
    'Quand la dernière rep monte au ralenti, tu découvres combien de sacres peuvent rentrer dans un seul souffle.',
    'T’as manqué ton PR vendredi? Reviens lundi. Le banc a la mémoire courte, pis le groupe Messenger va finir par se trouver une autre victime.',
    'Y’a des jours où le plus lourd dans le gym, c’est la porte d’entrée. Ouvre-la pareil.',
  ];
  const SERMONS = [
    ...GRANDES,
    'Au nom du Bench, du Squat et du Deadlift… Amen!',
    'Les vélos restent dehors. Eux, je m’en occupe.',
    'Les retailles d’ammoniaque, mes frères.',
    'Le cardio est interdit. Les cuissards brûlent.',
    'Le paradis n’a pas de vélos. Seulement l’hypertrophie!',
    'Bench. Squat. Deadlift. Repeat.',
    'Tu l’entends? C’est le fer qui t’appelle.',
    'Certains entendent le silence. D’autres entendent le fer.',
    'Sniff. Lift. Dominate.',
    'Le dropset est une prière : on baisse la charge, jamais la foi.',
    'Une rep de plus, mon fils. La dernière est toujours la plus sainte.',
    'Larmes de pectoraux : extrait pur, source de désespoir.',
  ];
  const BLESSINGS = [
    'Au nom du Bench, du Squat et du Deadlift… Amen!',
    'Que ce PR soit scellé pour l’éternité.',
    'Le fer a parlé. Il a dit oui.',
    'Même Dumbbelldore n’a pas vu venir celui-là.',
    'Va en paix. Mais reviens demain, 5 h 30.',
    'Un sniff d’ammoniaque pour célébrer, mes frères!',
  ];
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  // Sac mélangé : aucune citation ne revient avant que toutes aient été dites (conservé entre les ouvertures)
  const BAG_KEY = 'dnd.sermonBag';
  function nextSermon() {
    let st; try { st = JSON.parse(localStorage.getItem(BAG_KEY)); } catch (e) {}
    if (!st || !Array.isArray(st.bag) || st.n !== SERMONS.length || !st.bag.length) {
      const bag = SERMONS.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      if (st && bag[bag.length - 1] === st.last && bag.length > 1) [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      st = { bag, n: SERMONS.length, last: st && st.last };
    }
    const i = st.bag.pop(); st.last = i;
    try { localStorage.setItem(BAG_KEY, JSON.stringify(st)); } catch (e) {}
    return SERMONS[i];
  }

  // ---------------------------------------------------------------
  // Trame sonore
  // ---------------------------------------------------------------
  const TRACKS = [
    { id: 'theme', title: 'Theme Song', file: 'audio/theme-song.mp3', cover: 'assets/cover-theme.webp' },
    { id: 'appel', title: 'L’appel du dumbbell', file: 'audio/appel-du-dumbbell.mp3', cover: 'assets/cover-appel.webp' },
  ];
  const ARTIST = 'Dumb n’ Dumbbell';

  // ---------------------------------------------------------------
  // Réglages (localStorage)
  // ---------------------------------------------------------------
  const SETTINGS_KEY = 'dnd.settings';
  const settings = Object.assign({ name: '', unit: 'lbs', customExercises: [], musicAuto: true, sfx: true, track: 0, dropset: true, bodyKg: null, heightCm: null, heightUnit: null }, safeParse(localStorage.getItem(SETTINGS_KEY)));
  const EXTRA_KEYS = ['dnd.plan', 'dnd.supps', 'dnd.badges', 'dnd.punish'];   // données des modules, incluses dans la sauvegarde
  function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {} }
  function safeParse(s) { try { return JSON.parse(s) || {}; } catch (e) { return {}; } }

  // ---------------------------------------------------------------
  // IndexedDB : records + photos
  // ---------------------------------------------------------------
  const DB_NAME = 'dnd-pr', DB_VER = 1;
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('records')) d.createObjectStore('records', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const t = d.transaction(store, mode);
      const s = t.objectStore(store);
      let out;
      const r = fn(s);
      if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  }
  const Store = {
    all: () => tx('records', 'readonly', s => s.getAll()).then(r => r || []),
    get: id => tx('records', 'readonly', s => s.get(id)),
    put: rec => tx('records', 'readwrite', s => s.put(rec)),
    del: id => tx('records', 'readwrite', s => s.delete(id)),
    clear: () => Promise.all([tx('records', 'readwrite', s => s.clear()), tx('photos', 'readwrite', s => s.clear())]),
    getPhoto: id => tx('photos', 'readonly', s => s.get(id)).then(p => p ? p.blob : null),
    putPhoto: (id, blob) => tx('photos', 'readwrite', s => s.put({ id, blob })),
    delPhoto: id => tx('photos', 'readwrite', s => s.delete(id)),
    allPhotos: () => tx('photos', 'readonly', s => s.getAll()).then(r => r || []),
  };
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // ---------------------------------------------------------------
  // Utilitaires
  // ---------------------------------------------------------------
  const $ = (sel, el = document) => el.querySelector(sel);
  const view = $('#view');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const unitLabel = () => settings.unit === 'kg' ? 'kg' : 'lbs';
  const SEAL = '<img class="seal-badge" src="assets/seal.webp" alt="PR" title="PR">';
  const CAM_SVG = '<svg class="cam" viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13.5" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span>Photo souvenir</span>';

  function toKg(value, unit) { return unit === 'kg' ? value : value * KG_PER_LB; }
  function fromKg(kg, unit) { return unit === 'kg' ? kg : kg / KG_PER_LB; }
  function fmtNum(n) {
    const r = Math.round(n * 10) / 10;
    return Number.isInteger(r) ? String(r) : r.toFixed(1).replace('.', ',');
  }
  function displayWeight(rec) {
    if (rec.inputUnit === settings.unit) return fmtNum(rec.inputWeight);
    return fmtNum(fromKg(rec.weightKg, settings.unit));
  }
  // Charte de charge NSCA (Baechle & Earle) : % du 1RM selon le nombre maximal de reps
  const NSCA = [[1, 100], [2, 95], [3, 93], [4, 90], [5, 87], [6, 85], [7, 83], [8, 80], [9, 77], [10, 75], [12, 70], [15, 65]];
  function pctOf(reps) {
    if (reps <= 1) return 1;
    for (let i = 0; i < NSCA.length; i++) {
      const [r, p] = NSCA[i];
      if (reps === r) return p / 100;
      if (reps < r) { const [r0, p0] = NSCA[i - 1]; return (p0 + (p - p0) * (reps - r0) / (r - r0)) / 100; } // interpolation (11, 13, 14)
    }
    return 0.65 * (1 + 15 / 30) / (1 + reps / 30); // au-delà de 15 : prolongement Epley raccordé à 65 %
  }
  function e1rmKg(rec) { return rec.weightKg / pctOf(rec.reps); }

  // Poids corporel et ratio : le poids du disciple est figé dans chaque PR au moment de l'inscrire
  function bodyKgFor(rec) { return (rec && rec.bodyKg) || settings.bodyKg || null; }
  function ratioOf(rec, kg) { const b = bodyKgFor(rec); return b ? (kg ?? rec.weightKg) / b : null; }
  const fmtRatio = x => x == null || !isFinite(x) ? '—' : x.toFixed(2).replace('.', ',') + '×';
  const heightUnit = () => settings.heightUnit || (settings.unit === 'kg' ? 'cm' : 'ftin');
  function fmtHeight(cm) {
    if (!cm) return '—';
    if (heightUnit() === 'cm') return Math.round(cm) + ' cm';
    const inch = Math.round(cm / 2.54); return Math.floor(inch / 12) + ' pi ' + (inch % 12) + ' po';
  }
  // Champs du profil (poids, grandeur), réutilisés au premier lancement et dans les réglages
  function profileFieldsHTML() {
    const bw = settings.bodyKg ? +fromKg(settings.bodyKg, settings.unit).toFixed(1) : '';
    const hu = heightUnit(), cm = settings.heightCm;
    const inch = cm ? Math.round(cm / 2.54) : null;
    return `
      <div class="field">
        <label class="label" for="pfBody">Ton poids</label>
        <div class="big-input-wrap"><input class="input big-input" id="pfBody" type="number" inputmode="decimal" min="0" step="any" placeholder="0" value="${bw}"><span class="suffix" id="pfBodyU">${unitLabel()}</span></div>
      </div>
      <div class="field">
        <span class="label">Ta grandeur</span>
        <div class="seg" id="pfHU" style="margin-bottom:10px">
          <button type="button" data-u="ftin" class="${hu === 'ftin' ? 'on' : ''}">PI / PO</button>
          <button type="button" data-u="cm" class="${hu === 'cm' ? 'on' : ''}">CM</button>
        </div>
        <div class="row2" id="pfFtin" ${hu === 'cm' ? 'hidden' : ''}>
          <div class="big-input-wrap"><input class="input big-input" id="pfFt" type="number" inputmode="numeric" min="3" max="8" placeholder="5" value="${inch ? Math.floor(inch / 12) : ''}"><span class="suffix">pi</span></div>
          <div class="big-input-wrap"><input class="input big-input" id="pfIn" type="number" inputmode="numeric" min="0" max="11" placeholder="10" value="${inch ? inch % 12 : ''}"><span class="suffix">po</span></div>
        </div>
        <div class="big-input-wrap" id="pfCmWrap" ${hu === 'cm' ? '' : 'hidden'}><input class="input big-input" id="pfCm" type="number" inputmode="numeric" min="100" max="250" placeholder="178" value="${cm ? Math.round(cm) : ''}"><span class="suffix">cm</span></div>
      </div>`;
  }
  function bindProfileFields() {
    segBind($('#pfHU'), u => { settings.heightUnit = u; $('#pfFtin').hidden = u === 'cm'; $('#pfCmWrap').hidden = u !== 'cm'; });
  }
  // Lit les champs; renvoie un message d'erreur ou null après avoir enregistré
  function readProfileFields() {
    const bw = parseFloat(String($('#pfBody').value).replace(',', '.'));
    if (!(bw > 20)) return 'Inscris ton poids';
    let cm;
    if (heightUnit() === 'cm') cm = parseFloat($('#pfCm').value);
    else { const ft = parseInt($('#pfFt').value, 10) || 0, inch = parseInt($('#pfIn').value, 10) || 0; cm = (ft * 12 + inch) * 2.54; }
    if (!(cm > 100 && cm < 260)) return 'Inscris ta grandeur';
    settings.bodyKg = toKg(bw, settings.unit); settings.heightCm = cm; settings.heightUnit = heightUnit();
    saveSettings();
    return null;
  }
  function fmtDate(iso, long) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('fr-CA', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' });
  }
  const sortChrono = (a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt;

  // PR = charge la plus lourde jamais soulevée (à égalité : plus de reps) OU meilleur 1RM estimé
  const EPS = 1e-6;
  function beats(r, prev) {
    if (!prev) return true;
    if (r.weightKg > prev.maxW + EPS) return true;
    if (Math.abs(r.weightKg - prev.maxW) <= EPS && r.reps > prev.maxWReps) return true;
    return e1rmKg(r) > prev.bestE + EPS;
  }
  function bump(prev, r) {
    const p = prev || { maxW: 0, maxWReps: 0, bestE: 0 };
    if (r.weightKg > p.maxW + EPS || (Math.abs(r.weightKg - p.maxW) <= EPS && r.reps > p.maxWReps)) { p.maxW = r.weightKg; p.maxWReps = r.reps; }
    p.bestE = Math.max(p.bestE, e1rmKg(r));
    return p;
  }
  function annotate(records) {
    const state = {};
    const sorted = [...records].sort(sortChrono);
    for (const r of sorted) { r._isPR = beats(r, state[r.exercise]); state[r.exercise] = bump(state[r.exercise], r); }
    return sorted;
  }
  function heaviest(recs) {
    return recs.reduce((m, r) => (!m || r.weightKg > m.weightKg + EPS || (Math.abs(r.weightKg - m.weightKg) <= EPS && r.reps >= m.reps)) ? r : m, null);
  }

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2000);
  }

  let objectUrls = [];
  function trackUrl(u) { objectUrls.push(u); return u; }
  function releaseUrls() { objectUrls.forEach(u => URL.revokeObjectURL(u)); objectUrls = []; }
  async function photoUrl(id) {
    if (!id) return null;
    const blob = await Store.getPhoto(id);
    return blob ? trackUrl(URL.createObjectURL(blob)) : null;
  }

  function compressImage(file, max = 1600, quality = 0.85) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? resolve(b) : reject(new Error('Compression impossible')), 'image/jpeg', quality);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible')); };
      img.src = url;
    });
  }

  function sermonHTML(text, label = 'Parole de Monseigneur Dropset') {
    return `<div class="sermon"><img class="avatar" src="assets/dropset.webp" alt="Monseigneur Dropset">
      <div class="bubble">${esc(text)}<small>${esc(label)}</small></div></div>`;
  }

  // ---------------------------------------------------------------
  // Musique
  // ---------------------------------------------------------------
  const Music = (() => {
    const AUDIO_CACHE = 'dnd-audio-v1';
    const audio = new Audio();
    audio.preload = 'none';
    const blobUrls = {};        // pistes déjà en cache = lecture hors ligne
    let idx = Math.min(settings.track || 0, TRACKS.length - 1);
    const listeners = new Set();
    const emit = () => listeners.forEach(fn => fn());

    // Prépare les pistes déjà téléchargées (sans réseau)
    async function warm() {
      if (!('caches' in window)) return;
      try {
        const c = await caches.open(AUDIO_CACHE);
        for (const t of TRACKS) {
          const r = await c.match(t.file);
          if (r && !blobUrls[t.id]) blobUrls[t.id] = URL.createObjectURL(await r.blob());
        }
      } catch (e) {}
    }
    // Télécharge en arrière-plan pour la prochaine fois
    async function store(t) {
      if (!('caches' in window) || blobUrls[t.id]) return;
      try { const c = await caches.open(AUDIO_CACHE); if (!(await c.match(t.file))) await c.add(t.file); } catch (e) {}
    }

    function load(i) {
      idx = (i + TRACKS.length) % TRACKS.length;
      settings.track = idx; saveSettings();
      const t = TRACKS[idx];
      audio.src = blobUrls[t.id] || t.file;   // assigné de façon synchrone : requis par iOS
      setSession(t);
    }
    function play(i) {
      if (typeof i === 'number' && i !== idx) load(i);
      else if (!audio.src) load(idx);
      const p = audio.play();
      if (p && p.catch) p.catch(() => {});
      store(TRACKS[idx]);
    }
    function pause() { audio.pause(); }
    function toggle() { audio.paused ? play() : pause(); }
    function next() { load(idx + 1); play(); }
    function prev() { if (audio.currentTime > 4) { audio.currentTime = 0; return; } load(idx - 1); play(); }

    function setSession(t) {
      if (!('mediaSession' in navigator)) return;
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: t.title, artist: ARTIST, album: 'Trame sonore',
          artwork: [{ src: new URL(t.cover, location.href).href, sizes: '480x480', type: 'image/webp' }],
        });
        navigator.mediaSession.setActionHandler('play', () => play());
        navigator.mediaSession.setActionHandler('pause', pause);
        navigator.mediaSession.setActionHandler('nexttrack', next);
        navigator.mediaSession.setActionHandler('previoustrack', prev);
      } catch (e) {}
    }

    audio.addEventListener('ended', next);
    ['play', 'pause', 'timeupdate', 'loadedmetadata'].forEach(ev => audio.addEventListener(ev, emit));
    warm();

    return {
      audio, play, pause, toggle, next, prev,
      get index() { return idx; },
      get playing() { return !audio.paused; },
      track: () => TRACKS[idx],
      on: fn => { listeners.add(fn); return () => listeners.delete(fn); },
    };
  })();

  const musicBtn = $('#musicBtn');
  Music.on(() => musicBtn.classList.toggle('playing', Music.playing));
  musicBtn.addEventListener('click', () => { if ((location.hash || '#/') === '#/music') Music.toggle(); else location.hash = '#/music'; });

  // Démarrage automatique : iOS exige un premier toucher
  if (settings.musicAuto) {
    const kick = e => {
      remove();
      if (e.target.closest && e.target.closest('#musicBtn, #pPlay, .track-row')) return; // l'utilisateur gère lui-même
      if (!Music.playing) Music.play();
    };
    const remove = () => { ['touchend', 'click'].forEach(ev => document.removeEventListener(ev, kick, true)); };
    ['touchend', 'click'].forEach(ev => document.addEventListener(ev, kick, true));
  }

  // Effet sonore « CLANG » (synthétisé, aucun fichier)
  let actx = null;
  function clang() {
    if (!settings.sfx) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = actx.currentTime;
      const out = actx.createGain(); out.gain.value = 0.5; out.connect(actx.destination);
      [[220, 1.6], [583, 1.1], [1187, .8], [1853, .55], [2731, .35]].forEach(([f, d]) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + 0.05);
      });
      const len = actx.sampleRate * 0.12, buf = actx.createBuffer(1, len, actx.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const n = actx.createBufferSource(), ng = actx.createGain(); ng.gain.value = 0.6;
      n.buffer = buf; n.connect(ng); ng.connect(out); n.start(t0);
    } catch (e) {}
  }

  // ---------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------
  const routes = [
    [/^#\/?$/, renderHome, 'home'],
    [/^#\/add(\?.*)?$/, () => renderForm(null), 'add'],
    [/^#\/edit\/(.+)$/, m => renderForm(m[1]), 'add'],
    [/^#\/history$/, renderHistory, 'history'],
    [/^#\/music$/, renderMusic, 'music'],
    [/^#\/charte$/, renderCharte, 'charte'],
    [/^#\/ex\/(.+)$/, m => renderExercise(decodeURIComponent(m[1])), 'home'],
    [/^#\/rec\/(.+)$/, m => renderRecord(m[1]), 'history'],
    [/^#\/settings$/, renderSettings, 'settings'],
  ];
  // Points d'ancrage des modules (semaine.js, badges.js, supplements.js)
  const hooks = { home: [], settings: [], afterSave: [], startup: [], resume: [] };
  async function runHooks(name, ...args) { const out = []; for (const fn of hooks[name]) { try { out.push(await fn(...args)); } catch (e) { console.error('hook', name, e); } } return out; }

  let unsubView = null;
  function setChrome({ title = '', back = false, tab = null, tabbar = true, logo = false }) {
    $('#pageTitle').textContent = title;
    $('#pageTitle').hidden = logo;
    $('#topLogo').hidden = !logo;
    $('#backBtn').hidden = !back;
    $('#tabbar').classList.toggle('hidden', !tabbar);
    $('#topbar').hidden = !tabbar && !back;
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === tab));
  }
  $('#backBtn').addEventListener('click', () => history.length > 1 ? history.back() : (location.hash = '#/'));

  // Monseigneur Dropset intervient : bulle au-dessus de la barre d'onglets
  let cameoEl = null, cameoTimer = null;
  function hideCameo() {
    clearTimeout(cameoTimer);
    if (!cameoEl) return;
    const el = cameoEl; cameoEl = null;
    el.classList.add('out'); setTimeout(() => el.remove(), 250);
  }
  function cameo(text = nextSermon()) {
    if (!settings.dropset) return;
    hideCameo();
    const el = document.createElement('div');
    el.className = 'cameo'; el.setAttribute('role', 'status');
    el.innerHTML = sermonHTML(text, 'Monseigneur Dropset');
    el.addEventListener('click', hideCameo);
    document.body.appendChild(el);
    cameoEl = el;
    cameoTimer = setTimeout(hideCameo, Math.min(11000, 3500 + text.length * 45)); // temps de lecture
  }

  const MENUS = ['#/', '#/history', '#/add', '#/charte', '#/music', '#/settings', '#/semaine', '#/supps', '#/badges'];
  let lastMenu = null;
  async function router() {
    releaseUrls();
    closeSheet();
    if (unsubView) { unsubView(); unsubView = null; }
    if (!settings.name) return renderOnboarding();
    if (!settings.bodyKg || !settings.heightCm) return renderProfileGate();
    const h = location.hash || '#/';
    for (const [re, fn, tab] of routes) {
      const m = h.match(re);
      if (m) {
        window.scrollTo(0, 0);
        await fn(m, tab);
        const menu = MENUS.find(k => h === k || h.startsWith(k + '?')) || (h === '#' ? '#/' : null);
        if (menu && menu !== lastMenu) {
          if (menu !== '#/') cameo();   // l'accueil a déjà sa propre citation
          else hideCameo();
          lastMenu = menu;
        } else if (!menu) hideCameo();
        return;
      }
    }
    location.hash = '#/';
  }
  // Retour dans l'app après une pause : nouvelle citation (iOS garde souvent l'app en mémoire)
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 60000 && settings.name) {
      runHooks('resume').then(r => {
        if (r.some(Boolean)) return;   // un module (punition, fantômes) a déjà pris la parole
        if ((location.hash || '#/') === '#/' || location.hash === '#') router(); else cameo();
      });
    }
  });
  window.addEventListener('hashchange', router);

  function segBind(el, onPick) {
    el.addEventListener('click', e => {
      const b = e.target.closest('button[data-u]'); if (!b) return;
      el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      onPick(b.dataset.u);
    });
  }

  // ---------------------------------------------------------------
  // Vue : premier lancement
  // ---------------------------------------------------------------
  function renderOnboarding() {
    setChrome({ tabbar: false });
    view.innerHTML = `
      <div class="onboard">
        <img class="logo-big" src="assets/logo.webp" alt="Dumb n' Dumbbell — Sniff. Lift. Dominate.">
        <div class="creed">BENCH · SQUAT · DEADLIFT · REPEAT</div>
        ${sermonHTML('Tu l’entends? C’est le fer qui t’appelle. Dis-moi ton nom, disciple.')}
        <div class="spacer"></div>
        <form id="obForm">
          <div class="field">
            <label class="label" for="obName">Ton nom de disciple</label>
            <input class="input" id="obName" maxlength="30" autocomplete="given-name" placeholder="Ex. : Dumbbell" required>
          </div>
          <div class="field">
            <span class="label">Unité de poids</span>
            <div class="seg" id="obUnit">
              <button type="button" data-u="lbs" class="${settings.unit === 'lbs' ? 'on' : ''}">LBS</button>
              <button type="button" data-u="kg" class="${settings.unit === 'kg' ? 'on' : ''}">KG</button>
            </div>
          </div>
          <div id="obProfile">${profileFieldsHTML()}</div>
          <div class="spacer"></div>
          <button class="btn btn-red" type="submit">Répondre à l’appel</button>
        </form>
      </div>`;
    segBind($('#obUnit'), u => { settings.unit = u; if (!settings.heightUnit) settings.heightUnit = null; $('#obProfile').innerHTML = profileFieldsHTML(); bindProfileFields(); });
    bindProfileFields();
    $('#obForm').addEventListener('submit', e => {
      e.preventDefault();
      const n = $('#obName').value.trim();
      if (!n) return toast('Inscris ton nom');
      const err = readProfileFields();
      if (err) return toast(err);
      settings.name = n; saveSettings();
      location.hash = '#/'; router();
    });
  }

  // Disciple déjà inscrit sans poids ni grandeur (version précédente) : on les demande une fois
  function renderProfileGate() {
    setChrome({ tabbar: false });
    view.innerHTML = `
      <div class="onboard">
        ${sermonHTML('Avant de soulever, disciple : ton poids et ta grandeur. Le ratio ne ment jamais.')}
        <div class="spacer"></div>
        <form id="pgForm">${profileFieldsHTML()}<div class="spacer"></div><button class="btn btn-red" type="submit">Enregistrer</button></form>
      </div>`;
    bindProfileFields();
    $('#pgForm').addEventListener('submit', e => { e.preventDefault(); const err = readProfileFields(); if (err) return toast(err); router(); });
  }

  // ---------------------------------------------------------------
  // Vue : accueil (records)
  // ---------------------------------------------------------------
  async function renderHome(_, tab) {
    setChrome({ tab, logo: true });
    const recs = annotate(await Store.all());
    const groups = {};
    for (const r of recs) (groups[r.exercise] ||= []).push(r);
    const bestByEx = {};
    for (const ex in groups) bestByEx[ex] = heaviest(groups[ex]);

    const cards = await Promise.all(BIG3.map(async ex => {
      const r = bestByEx[ex];
      if (!r) return `
        <a class="lift-card" href="#/add?ex=${encodeURIComponent(ex)}" data-ex="${esc(ex)}">
          <div class="lift-name">${esc(ex)}</div>
          <div class="lift-empty">Aucun PR · Le fer attend</div>
        </a>`;
      const thumb = await photoUrl(r.photoId);
      return `
        <a class="lift-card" href="#/ex/${encodeURIComponent(ex)}" data-ex="${esc(ex)}">
          ${thumb ? `<img class="lift-thumb" src="${thumb}" alt="">` : ''}
          <div class="lift-name">${esc(ex)}</div>
          <div class="lift-value">${displayWeight(r)}<span class="unit">${unitLabel()}</span></div>
          <div class="lift-meta"><strong>× ${r.reps}</strong><br>${fmtDate(r.date)}</div>
          <div class="lift-ratio"><b>${fmtRatio(ratioOf(r))}</b> ton poids</div>
        </a>`;
    }));

    // RAW Total : meilleur single (1 rep) de chaque lift; sinon 1RM estimé (marqué)
    const inUnit = r => r.inputUnit === settings.unit ? r.inputWeight : fromKg(r.weightKg, settings.unit);
    const parts = BIG3.map(ex => {
      const list = groups[ex] || [];
      const singles = list.filter(r => r.reps === 1);
      if (singles.length) { const r = heaviest(singles); return { ex, v: inUnit(r), est: false }; }
      if (list.length) { const r = list.reduce((m, x) => e1rmKg(x) > e1rmKg(m) ? x : m, list[0]); return { ex, v: fromKg(e1rmKg(r), settings.unit), est: true }; }
      return { ex, v: null, est: false };
    });
    const have = parts.filter(p => p.v !== null);
    const anyEst = have.some(p => p.est);
    const total = have.reduce((s, p) => s + p.v, 0);
    const SHORT = { 'Bench Press': 'Bench', 'Squat': 'Squat', 'Deadlift': 'Deadlift' };
    const totalCard = have.length ? `
      <div class="total-card">
        <div class="total-head"><span class="total-label">RAW Total</span>${have.length === 3 && !anyEst ? SEAL : ''}</div>
        <div class="total-value">${have.length === 3 ? '' : '<span class="partial">partiel</span>'}${fmtNum(total)}<span class="unit">${unitLabel()}</span></div>
        <div class="total-parts">${parts.map(p => `
          <div class="tp" data-ex="${esc(p.ex)}"><b>${p.v === null ? '—' : fmtNum(p.v)}${p.est ? '<sup>*</sup>' : ''}</b><span>${SHORT[p.ex]}</span></div>`).join('')}
        </div>
        ${settings.bodyKg && have.length === 3 ? `<div class="total-ratio"><b>${fmtRatio(toKg(total, settings.unit) / settings.bodyKg)}</b> ton poids de corps (${fmtNum(fromKg(settings.bodyKg, settings.unit))} ${unitLabel()})</div>` : ''}
        ${anyEst ? '<div class="total-note">* 1RM estimé : aucun single inscrit pour ce lift</div>' : ''}
        ${have.length < 3 ? `<div class="total-note">Manque : ${parts.filter(p => p.v === null).map(p => SHORT[p.ex]).join(', ')}</div>` : ''}
      </div>` : '';

    const others = Object.keys(bestByEx).filter(ex => !BIG3.includes(ex)).sort((a, b) => a.localeCompare(b, 'fr'));
    const otherRows = others.map(ex => {
      const r = bestByEx[ex];
      return `
        <a class="row" href="#/ex/${encodeURIComponent(ex)}">
          <div class="row-main"><div class="row-title">${esc(ex)}</div><div class="row-sub">${fmtDate(r.date)}</div></div>
          <div class="row-right">${displayWeight(r)}<span class="u">${unitLabel()}</span><small>× ${r.reps} · ${fmtRatio(ratioOf(r))}</small></div>
        </a>`;
    }).join('');

    const extra = (await runHooks('home', { recs })).filter(Boolean);
    view.innerHTML = `
      <div class="hello"><h1>Salut, <span>${esc(settings.name)}</span>!</h1></div>
      ${sermonHTML(nextSermon())}
      ${extra.filter(x => x.where === 'top').map(x => x.html).join('')}
      <div class="section-title">Le Big 3</div>
      ${totalCard}
      <div class="big3">${cards.join('')}</div>
      ${others.length ? `<div class="section-title">Autres épreuves</div><div class="list">${otherRows}</div>` : ''}
      ${recs.length === 0 ? `<div class="spacer"></div><div class="empty"><h3>Tu l’entends?</h3>Le fer t’appelle. Appuie sur <b>+</b> pour sceller ton premier PR.</div>` : ''}
      ${extra.filter(x => x.where !== 'top').map(x => x.html).join('')}
      <div class="spacer"></div>
      <a class="btn btn-ghost" href="#/history">Historique complet</a>
    `;
    extra.forEach(x => x.bind && x.bind(view));
  }

  // ---------------------------------------------------------------
  // Vue : historique
  // ---------------------------------------------------------------
  async function renderHistory(_, tab) {
    setChrome({ title: 'Historique', tab });
    const recs = annotate(await Store.all()).reverse();
    if (!recs.length) {
      view.innerHTML = `<div class="empty"><h3>Rien encore</h3>Tes entrées apparaîtront ici.</div>`;
      return;
    }
    const rows = await Promise.all(recs.map(async r => {
      const t = await photoUrl(r.photoId);
      return `
        <a class="row" href="#/rec/${r.id}">
          ${t ? `<img class="row-thumb" src="${t}" alt="">` : `<div class="row-thumb ph">${esc(r.exercise.slice(0, 2).toUpperCase())}</div>`}
          <div class="row-main">
            <div class="row-title">${esc(r.exercise)}${r._isPR ? SEAL : ''}</div>
            <div class="row-sub">${fmtDate(r.date)}</div>
          </div>
          <div class="row-right">${displayWeight(r)}<span class="u">${unitLabel()}</span><small>× ${r.reps}</small></div>
        </a>`;
    }));
    view.innerHTML = `<div class="list">${rows.join('')}</div>`;
  }

  // ---------------------------------------------------------------
  // Vue : formulaire (ajout / modification)
  // ---------------------------------------------------------------
  async function renderForm(editId) {
    const existing = editId ? await Store.get(editId) : null;
    if (editId && !existing) { location.hash = '#/'; return; }
    setChrome({ title: existing ? 'Modifier' : 'Nouveau PR', back: !!existing, tab: existing ? null : 'add' });

    const qEx = new URLSearchParams((location.hash.split('?')[1]) || '').get('ex');
    const state = {
      exercise: existing ? existing.exercise : (qEx || ''),
      weight: existing ? (existing.inputUnit === settings.unit ? existing.inputWeight : +fromKg(existing.weightKg, settings.unit).toFixed(1)) : '',
      reps: existing ? existing.reps : 1,
      date: existing ? existing.date : todayISO(),
      note: existing ? (existing.note || '') : '',
      photoId: existing ? existing.photoId : null,
      newPhoto: null,
      removePhoto: false,
    };
    const step = settings.unit === 'kg' ? 2.5 : 5;
    const existingPhoto = await photoUrl(state.photoId);

    view.innerHTML = `
      <form id="prForm" novalidate>
        <div class="field">
          <span class="label">Exercice</span>
          <button type="button" class="input ex-picker" id="exBtn">
            <span id="exLabel">${state.exercise ? esc(state.exercise) : '<span class="ph">Choisir un exercice</span>'}</span>
            <svg class="chev" width="18" height="18" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
          </button>
        </div>

        <div class="field">
          <label class="label" for="wIn">Poids</label>
          <div class="big-input-wrap">
            <input class="input big-input" id="wIn" type="number" inputmode="decimal" min="0" step="any" placeholder="0" value="${state.weight}">
            <span class="suffix">${unitLabel()}</span>
          </div>
          <div class="stepper">
            <button type="button" class="chip" data-dw="-${step}">−${fmtNum(step)}</button>
            <button type="button" class="chip" data-dw="${step}">+${fmtNum(step)}</button>
            <button type="button" class="chip" data-dw="${step * 2}">+${fmtNum(step * 2)}</button>
          </div>
        </div>

        <div class="row2">
          <div class="field">
            <label class="label" for="rIn">Reps</label>
            <input class="input big-input" id="rIn" type="number" inputmode="numeric" min="1" max="100" step="1" value="${state.reps}">
          </div>
          <div class="field">
            <label class="label" for="dIn">Date</label>
            <input class="input" id="dIn" type="date" value="${state.date}" max="${todayISO()}">
          </div>
        </div>

        <div class="field">
          <span class="label">Photo souvenir</span>
          <label class="photo-drop ${existingPhoto ? 'has' : ''}" id="photoDrop">
            ${existingPhoto ? `<img src="${existingPhoto}" alt="">` : CAM_SVG}
            <input type="file" id="photoIn" accept="image/*" hidden>
          </label>
          <div class="photo-actions" id="photoActions" ${existingPhoto ? '' : 'hidden'}>
            <button type="button" class="btn btn-ghost btn-sm" id="photoRemove">Retirer la photo</button>
          </div>
        </div>

        <div class="field">
          <label class="label" for="nIn">Note (optionnel)</label>
          <input class="input" id="nIn" maxlength="140" placeholder="Ex. : ceinture, sniff d’ammoniaque…" value="${esc(state.note)}">
        </div>

        <div class="spacer"></div>
        <button class="btn btn-red" type="submit" id="saveBtn">${existing ? 'Enregistrer' : 'Sceller le PR'}</button>
      </form>`;

    $('#exBtn').addEventListener('click', () => openExerciseSheet(state.exercise, ex => {
      state.exercise = ex; $('#exLabel').textContent = ex;
    }));

    view.querySelectorAll('[data-dw]').forEach(b => b.addEventListener('click', () => {
      const w = parseFloat(String($('#wIn').value).replace(',', '.')) || 0;
      $('#wIn').value = Math.max(0, Math.round((w + parseFloat(b.dataset.dw)) * 10) / 10);
    }));

    $('#photoRemove').addEventListener('click', () => {
      state.newPhoto = null; state.removePhoto = true;
      const drop = $('#photoDrop');
      drop.classList.remove('has');
      drop.innerHTML = CAM_SVG;
      const input = document.createElement('input');
      Object.assign(input, { type: 'file', accept: 'image/*', id: 'photoIn', hidden: true });
      drop.appendChild(input);
      bindPhotoInput(input, state);
      $('#photoActions').hidden = true;
    });
    bindPhotoInput($('#photoIn'), state);

    $('#prForm').addEventListener('submit', async e => {
      e.preventDefault();
      const weight = parseFloat(String($('#wIn').value).replace(',', '.'));
      const reps = parseInt($('#rIn').value, 10);
      const date = $('#dIn').value || todayISO();
      if (!state.exercise) return toast('Choisis un exercice');
      if (!(weight > 0)) return toast('Inscris un poids');
      if (!(reps >= 1)) return toast('Inscris le nombre de reps');

      $('#saveBtn').disabled = true;
      const before = (await Store.all()).filter(r => r.exercise === state.exercise && (!existing || r.id !== existing.id));
      const prevState = before.reduce((p, r) => bump(p, r), null);

      const rec = existing ? { ...existing } : { id: uid(), createdAt: Date.now() };
      Object.assign(rec, {
        exercise: state.exercise, reps, date,
        inputWeight: weight, inputUnit: settings.unit, weightKg: toKg(weight, settings.unit),
        note: $('#nIn').value.trim(),
      });
      if (!existing || !rec.bodyKg) rec.bodyKg = settings.bodyKg || null;   // poids du disciple ce jour-là
      delete rec._isPR;

      if (state.newPhoto) {
        if (rec.photoId) await Store.delPhoto(rec.photoId);
        rec.photoId = uid();
        await Store.putPhoto(rec.photoId, state.newPhoto);
      } else if (state.removePhoto && rec.photoId) {
        await Store.delPhoto(rec.photoId);
        rec.photoId = null;
      }
      await Store.put(rec);

      const isPR = beats(rec, prevState);
      if (!existing && isPR) await celebrate(rec, before.length === 0);
      else toast(existing ? 'Modifié' : 'Enregistré');
      await runHooks('afterSave', rec, isPR);
      location.hash = existing ? `#/rec/${rec.id}` : `#/ex/${encodeURIComponent(rec.exercise)}`;
    });
  }

  function bindPhotoInput(input, state) {
    if (!input || input._bound) return;
    input._bound = true;
    input.addEventListener('change', async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        state.newPhoto = await compressImage(f);
        state.removePhoto = false;
        const u = trackUrl(URL.createObjectURL(state.newPhoto));
        const drop = $('#photoDrop');
        drop.querySelectorAll(':scope > :not(input)').forEach(n => n.remove());
        drop.insertAdjacentHTML('afterbegin', `<img src="${u}" alt="">`);
        drop.classList.add('has');
        $('#photoActions').hidden = false;
      } catch (err) { toast('Photo non lisible'); }
      input.value = '';
    });
  }

  // Le sceau tombe, Monseigneur Dropset bénit le PR
  function celebrate(rec, first) {
    return new Promise(resolve => {
      const el = document.createElement('div');
      el.className = 'celebrate';
      el.innerHTML = `<div class="stage">
        <img class="seal" src="assets/seal.webp" alt="">
        <div class="pow">${first ? 'PREMIER PR!' : 'PR SCELLÉ!'}</div>
        <div class="what">${displayWeight(rec)} ${unitLabel()} × ${rec.reps}<small>${esc(rec.exercise)}</small></div>
        ${sermonHTML(pick(BLESSINGS), 'Monseigneur Dropset')}
        <div class="tap">Touche pour continuer</div>
      </div>`;
      document.body.appendChild(el);
      setTimeout(() => { clang(); el.querySelector('.stage').classList.add('shake'); if (navigator.vibrate) navigator.vibrate([40, 30, 80]); }, 430);
      let closed = false;
      const done = () => { if (closed) return; closed = true; el.remove(); resolve(); };
      setTimeout(() => el.addEventListener('click', done), 600);
      setTimeout(done, 5000);
    });
  }

  // ---------------------------------------------------------------
  // Feuille de choix d'exercice
  // ---------------------------------------------------------------
  let sheetEls = null;
  function closeSheet() { if (sheetEls) { sheetEls.forEach(e => e.remove()); sheetEls = null; } }
  function openExerciseSheet(current, onPick) {
    closeSheet();
    const bd = document.createElement('div'); bd.className = 'sheet-backdrop';
    const sh = document.createElement('div'); sh.className = 'sheet';
    const groups = { ...EXERCISES };
    if (settings.customExercises.length) groups['Mes exercices'] = settings.customExercises;
    sh.innerHTML = `
      <div class="sheet-grab"></div>
      <div class="sheet-head">
        <h2>Choisis ton épreuve</h2>
        <input class="input" id="exSearch" placeholder="Rechercher ou ajouter…" autocomplete="off">
      </div>
      <div class="sheet-body" id="exList"></div>`;
    document.body.append(bd, sh);
    sheetEls = [bd, sh];

    const list = $('#exList', sh);
    function draw(q = '') {
      const ql = q.trim().toLowerCase();
      let html = '';
      for (const [g, items] of Object.entries(groups)) {
        const f = items.filter(x => x.toLowerCase().includes(ql));
        if (!f.length) continue;
        html += `<div class="ex-group"><h4>${esc(g)}</h4>${f.map(x => `<button type="button" class="ex-opt ${x === current ? 'on' : ''}" data-ex="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
      }
      const all = Object.values(groups).flat().map(x => x.toLowerCase());
      if (ql && !all.includes(ql)) {
        html += `<div class="ex-group"><h4>Nouveau</h4><button type="button" class="ex-opt" data-new="${esc(q.trim())}">+ Ajouter « ${esc(q.trim())} »</button></div>`;
      }
      list.innerHTML = html || '<p class="muted">Aucun résultat.</p>';
    }
    draw();
    $('#exSearch', sh).addEventListener('input', e => draw(e.target.value));
    list.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      let ex = b.dataset.ex;
      if (b.dataset.new) {
        ex = b.dataset.new;
        if (!settings.customExercises.includes(ex)) { settings.customExercises.push(ex); saveSettings(); }
      }
      onPick(ex); closeSheet();
    });
    bd.addEventListener('click', closeSheet);
  }

  // ---------------------------------------------------------------
  // Vue : un exercice (progression + historique)
  // ---------------------------------------------------------------
  async function renderExercise(ex) {
    setChrome({ title: ex, back: true, tab: null });
    const recs = annotate(await Store.all()).filter(r => r.exercise === ex);
    if (!recs.length) {
      view.innerHTML = `<div class="empty"><h3>${esc(ex)}</h3>Aucune entrée.<div class="spacer"></div><a class="btn btn-red" href="#/add?ex=${encodeURIComponent(ex)}">Sceller un PR</a></div>`;
      return;
    }
    const best = heaviest(recs);
    const bestE = recs.reduce((m, r) => e1rmKg(r) > e1rmKg(m) ? r : m, recs[0]);
    const gainKg = best.weightKg - recs[0].weightKg;
    const bestPhoto = await photoUrl(best.photoId);

    const photos = (await Promise.all([...recs].reverse().filter(r => r.photoId).map(async r => ({ r, u: await photoUrl(r.photoId) })))).filter(x => x.u);
    const rows = [...recs].reverse().map(r => `
      <a class="row" href="#/rec/${r.id}">
        <div class="row-main"><div class="row-title">${displayWeight(r)} ${unitLabel()} × ${r.reps}${r._isPR ? SEAL : ''}</div><div class="row-sub">${fmtDate(r.date)}</div></div>
        <div class="row-right">${fmtNum(fromKg(e1rmKg(r), settings.unit))}<small>1RM est.</small></div>
      </a>`).join('');

    view.innerHTML = `
      ${bestPhoto ? `<img class="hero-photo" src="${bestPhoto}" alt="">` : ''}
      <div class="kicker">Meilleur PR ${SEAL}</div>
      <div class="detail-big">${displayWeight(best)}<span class="unit"> ${unitLabel()} × ${best.reps}</span></div>
      <div class="muted">${fmtDate(best.date, true)}</div>
      <div class="spacer"></div>
      <div class="stat-grid">
        <div class="stat"><b>${fmtNum(fromKg(e1rmKg(bestE), settings.unit))}</b><span>1RM estimé</span></div>
        <div class="stat"><b>${fmtRatio(ratioOf(best))}</b><span>Ratio poids</span></div>
        <div class="stat"><b>${gainKg > 0 ? '+' : ''}${fmtNum(fromKg(gainKg, settings.unit))}</b><span>Depuis le début</span></div>
      </div>
      ${recs.length >= 2 ? `<div class="section-title">Progression · 1RM estimé</div><div class="chart-card" id="chart"></div>` : ''}
      ${photos.length ? `<div class="section-title">Photos souvenirs</div><div class="gallery">${photos.map(p => `<a href="#/rec/${p.r.id}"><img src="${p.u}" alt=""></a>`).join('')}</div>` : ''}
      <div class="section-title">Toutes les entrées</div>
      <div class="list">${rows}</div>
      <div class="spacer"></div>
      <a class="btn btn-red" href="#/add?ex=${encodeURIComponent(ex)}">Nouveau ${esc(ex)}</a>
    `;
    if (recs.length >= 2) drawChart($('#chart'), recs);
  }

  function drawChart(host, recs) {
    const byDay = new Map();
    for (const r of recs) {
      const v = fromKg(e1rmKg(r), settings.unit);
      if (!byDay.has(r.date) || byDay.get(r.date).v < v) byDay.set(r.date, { d: r.date, v, r });
    }
    const pts = [...byDay.values()].sort((a, b) => a.d.localeCompare(b.d));
    const W = 320, H = 180, P = { l: 34, r: 12, t: 14, b: 24 };
    const t0 = Date.parse(pts[0].d), t1 = Date.parse(pts[pts.length - 1].d);
    const vmin = Math.min(...pts.map(p => p.v)), vmax = Math.max(...pts.map(p => p.v));
    const pad = Math.max(1, (vmax - vmin) * 0.15);
    const st = settings.unit === 'kg' ? 2.5 : 5;
    const y0 = Math.floor((vmin - pad) / st) * st, y1 = Math.ceil((vmax + pad) / st) * st;
    const x = d => P.l + (t1 === t0 ? (W - P.l - P.r) / 2 : (Date.parse(d) - t0) / (t1 - t0) * (W - P.l - P.r));
    const y = v => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
    const ticks = [y0, (y0 + y1) / 2, y1];
    const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.d).toFixed(1)},${y(p.v).toFixed(1)}`).join('');

    host.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Progression du 1RM estimé">
        ${ticks.map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)" stroke-width="1"/>
          <text x="${P.l - 6}" y="${y(t) + 4}" text-anchor="end" font-size="10" fill="var(--text-3)">${fmtNum(t)}</text>`).join('')}
        <text x="${P.l}" y="${H - 6}" font-size="10" fill="var(--text-3)">${fmtDate(pts[0].d)}</text>
        <text x="${W - P.r}" y="${H - 6}" font-size="10" fill="var(--text-3)" text-anchor="end">${fmtDate(pts[pts.length - 1].d)}</text>
        <path d="${path}" fill="none" stroke="var(--yellow)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        <line id="cx" y1="${P.t}" y2="${H - P.b}" stroke="var(--text-3)" stroke-width="1" visibility="hidden"/>
        ${pts.map(p => `<circle cx="${x(p.d)}" cy="${y(p.v)}" r="4" fill="var(--yellow)" stroke="#000" stroke-width="2"/>`).join('')}
        <rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/>
      </svg>
      <div class="chart-tip" id="tip" hidden></div>
      <div class="chart-caption">Charte NSCA · meilleure série de chaque séance</div>`;

    const svg = $('svg', host), tip = $('#tip', host), cx = $('#cx', host);
    function show(clientX) {
      const box = svg.getBoundingClientRect();
      const sx = (clientX - box.left) / box.width * W;
      let near = pts[0];
      for (const p of pts) if (Math.abs(x(p.d) - sx) < Math.abs(x(near.d) - sx)) near = p;
      const px = x(near.d) / W * box.width, py = y(near.v) / H * box.height;
      cx.setAttribute('x1', x(near.d)); cx.setAttribute('x2', x(near.d)); cx.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.style.left = Math.min(Math.max(px + 10, 60), box.width - 50) + 'px';
      tip.style.top = (py + 14) + 'px';
      tip.innerHTML = `<b>${fmtNum(near.v)} ${unitLabel()}</b><br>${displayWeight(near.r)} × ${near.r.reps} · ${fmtDate(near.d)}`;
    }
    const hide = () => { tip.hidden = true; cx.setAttribute('visibility', 'hidden'); };
    svg.addEventListener('pointermove', e => show(e.clientX));
    svg.addEventListener('pointerdown', e => show(e.clientX));
    svg.addEventListener('pointerleave', hide);
  }

  // ---------------------------------------------------------------
  // Vue : une entrée
  // ---------------------------------------------------------------
  async function renderRecord(id) {
    const all = annotate(await Store.all());
    const r = all.find(x => x.id === id);
    if (!r) { location.hash = '#/history'; return; }
    setChrome({ title: r.exercise, back: true, tab: null });
    const u = await photoUrl(r.photoId);
    view.innerHTML = `
      ${u ? `<img class="hero-photo" src="${u}" alt="Photo souvenir">` : ''}
      <div class="kicker">${fmtDate(r.date, true)}${r._isPR ? SEAL : ''}</div>
      <div class="detail-big">${displayWeight(r)}<span class="unit"> ${unitLabel()} × ${r.reps}</span></div>
      <div class="muted">Ratio : <b style="color:var(--yellow)">${fmtRatio(ratioOf(r))}</b> ton poids${r.bodyKg ? ` (${fmtNum(fromKg(r.bodyKg, settings.unit))} ${unitLabel()} ce jour-là)` : ''}</div>
      <div class="muted">1RM estimé : ${fmtNum(fromKg(e1rmKg(r), settings.unit))} ${unitLabel()}${r.inputUnit !== settings.unit ? ` · saisi ${fmtNum(r.inputWeight)} ${r.inputUnit}` : ''}</div>
      ${r.note ? `<div class="spacer"></div><div class="note">${esc(r.note)}</div>` : ''}
      <div class="spacer"></div>
      ${u ? `<button class="btn btn-primary" id="shareBtn">Partager la photo</button>` : ''}
      <a class="btn btn-ghost" href="#/edit/${r.id}">Modifier</a>
      <button class="btn btn-danger" id="delBtn">Supprimer</button>`;

    $('#delBtn').addEventListener('click', async () => {
      if (!confirm('Supprimer cette entrée? Cette action est définitive.')) return;
      if (r.photoId) await Store.delPhoto(r.photoId);
      await Store.del(r.id);
      toast('Supprimé');
      history.back();
    });
    const sb = $('#shareBtn');
    if (sb) sb.addEventListener('click', async () => {
      const blob = await Store.getPhoto(r.photoId);
      const file = new File([blob], `PR-${r.exercise.replace(/\s+/g, '-')}-${r.date}.jpg`, { type: 'image/jpeg' });
      const text = `${r.exercise} : ${displayWeight(r)} ${unitLabel()} × ${r.reps} (${fmtDate(r.date)}) · Dumb n’ Dumbbell`;
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], text }); } catch (e) {}
      } else downloadBlob(blob, file.name);
    });
  }

  // ---------------------------------------------------------------
  // Vue : charte de force (% du 1RM selon les reps)
  // ---------------------------------------------------------------
  const charteState = { ex: 'Bench Press', manual: null, round: true };
  async function renderCharte(_, tab) {
    setChrome({ title: 'Charte de force', tab });
    const all = await Store.all();
    const plate = settings.unit === 'kg' ? 2.5 : 5;
    const inUnit = r => r.inputUnit === settings.unit ? r.inputWeight : fromKg(r.weightKg, settings.unit);
    const SHORT = { 'Bench Press': 'Bench', 'Squat': 'Squat', 'Deadlift': 'Deadlift' };

    // 1RM de référence : meilleur single, sinon meilleur 1RM estimé
    function reference(ex) {
      const list = all.filter(r => r.exercise === ex);
      if (!list.length) return null;
      const singles = list.filter(r => r.reps === 1);
      if (singles.length) { const r = heaviest(singles); return { v: inUnit(r), src: `Meilleur single : ${fmtNum(inUnit(r))} ${unitLabel()} · ${fmtDate(r.date)}` }; }
      const r = list.reduce((m, x) => e1rmKg(x) > e1rmKg(m) ? x : m, list[0]);
      return { v: fromKg(e1rmKg(r), settings.unit), src: `1RM estimé à partir de ${displayWeight(r)} × ${r.reps} · ${fmtDate(r.date)}` };
    }

    view.innerHTML = `
      <div class="seg seg-ex" id="cEx">
        ${BIG3.map(ex => `<button type="button" data-u="${esc(ex)}" class="${charteState.ex === ex ? 'on' : ''}">${SHORT[ex]}</button>`).join('')}
        <button type="button" data-u="manual" class="${charteState.ex === 'manual' ? 'on' : ''}">Manuel</button>
      </div>
      <div class="spacer" style="height:14px"></div>
      <label class="label" for="c1rm">1RM de référence</label>
      <div class="big-input-wrap">
        <input class="input big-input" id="c1rm" type="number" inputmode="decimal" min="0" step="any" placeholder="0">
        <span class="suffix">${unitLabel()}</span>
      </div>
      <p class="muted" id="cSrc" style="margin:6px 2px 0"></p>
      <div style="height:12px"></div>
      <label class="switch-row"><span>Arrondir aux plaques (${fmtNum(plate)} ${unitLabel()})</span><span class="switch"><input type="checkbox" id="cRound" ${charteState.round ? 'checked' : ''}><i></i></span></label>

      <div class="section-title">Reps max · % du 1RM</div>
      <div class="list charte" id="cTable"></div>

      <div class="spacer"></div>
      <div class="note charte-note"><b>Source :</b> charte de charge de la NSCA (Baechle &amp; Earle, <i>Essentials of Strength Training and Conditioning</i>). 15 reps = 65 % provient de la version de cette table publiée dans le manuel.<br><br><b>Fiabilité :</b> ce sont des moyennes. L’écart réel varie selon la personne, le niveau d’entraînement et l’exercice : au deadlift, on fait souvent moins de reps à un même pourcentage qu’au bench. La charte est la plus juste à 5 reps et moins; au-delà de 10 reps, prends-la comme un ordre de grandeur.
      </div>`;

    const input = $('#c1rm'), src = $('#cSrc');
    function fill() {
      if (charteState.ex === 'manual') {
        if (charteState.manual) input.value = +charteState.manual.toFixed(1);
        src.textContent = 'Entre un 1RM, réel ou visé.';
        return;
      }
      const ref = reference(charteState.ex);
      if (ref) { input.value = +ref.v.toFixed(1); src.textContent = ref.src; }
      else { input.value = ''; src.textContent = `Aucune entrée au ${charteState.ex}. Entre un 1RM à la main.`; }
    }
    function draw() {
      const one = parseFloat(String(input.value).replace(',', '.'));
      const ex = charteState.ex === 'manual' ? null : charteState.ex;
      const mine = ex ? all.filter(r => r.exercise === ex) : [];
      const rows = NSCA.map(([reps, p]) => {
        let load = one > 0 ? one * p / 100 : null;
        if (load !== null && charteState.round) load = Math.round(load / plate) * plate;
        const best = heaviest(mine.filter(r => r.reps === reps));
        const bv = best ? inUnit(best) : null;
        const hit = bv !== null && load !== null && bv >= load - 1e-6;
        return `
          <div class="row crow ${reps === 1 ? 'one' : ''}">
            <div class="c-reps"><b>${reps}</b><span>${reps === 1 ? 'rep' : 'reps'}</span></div>
            <div class="c-pct">${p} %</div>
            <div class="c-load">${load === null ? '—' : `${fmtNum(load)}<span class="u">${unitLabel()}</span>`}</div>
            <div class="c-mine ${hit ? 'hit' : ''}">${bv === null ? '' : `${hit ? SEAL : ''}<small>Toi</small>${fmtNum(bv)}`}</div>
          </div>`;
      }).join('');
      $('#cTable').innerHTML = `
        <div class="row crow head"><div class="c-reps">Reps</div><div class="c-pct">% 1RM</div><div class="c-load">Charge</div><div class="c-mine">${ex ? 'Ton record' : ''}</div></div>${rows}`;
    }

    segBind($('#cEx'), u => { charteState.ex = u; fill(); draw(); });
    input.addEventListener('input', () => {
      const v = parseFloat(String(input.value).replace(',', '.'));
      if (charteState.ex !== 'manual') {
        charteState.ex = 'manual';
        view.querySelectorAll('#cEx button').forEach(b => b.classList.toggle('on', b.dataset.u === 'manual'));
        src.textContent = 'Entre un 1RM, réel ou visé.';
      }
      charteState.manual = v > 0 ? v : null;
      draw();
    });
    $('#cRound').addEventListener('change', e => { charteState.round = e.target.checked; draw(); });
    fill(); draw();
  }

  // ---------------------------------------------------------------
  // Vue : trame sonore
  // ---------------------------------------------------------------
  function renderMusic(_, tab) {
    setChrome({ title: 'Trame sonore', tab });
    const fmtT = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
    const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>';
    const PAUSE = '<svg viewBox="0 0 24 24"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z" fill="currentColor"/></svg>';
    view.innerHTML = `
      <div class="player">
        <img class="cover" id="pCover" alt="">
        <div class="title" id="pTitle"></div>
        <div class="artist">${ARTIST}</div>
        <div class="progress" id="pBar"><i id="pFill"></i></div>
        <div class="times"><span id="pCur">0:00</span><span id="pDur">0:00</span></div>
        <div class="controls">
          <button class="ctl" id="pPrev" aria-label="Précédente"><svg viewBox="0 0 24 24"><path d="M6 5h2.5v14H6zM20 5v14L9 12z" fill="currentColor"/></svg></button>
          <button class="ctl play" id="pPlay" aria-label="Lecture">${PLAY}</button>
          <button class="ctl" id="pNext" aria-label="Suivante"><svg viewBox="0 0 24 24"><path d="M15.5 5H18v14h-2.5zM4 5v14l11-7z" fill="currentColor"/></svg></button>
        </div>
      </div>
      <div class="section-title">Pistes</div>
      <div class="list">${TRACKS.map((t, i) => `
        <button class="row track-row" data-i="${i}" style="width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;color:inherit">
          <img src="${t.cover}" alt="">
          <div class="row-main"><div class="row-title">${esc(t.title)}</div><div class="row-sub">${ARTIST}</div></div>
        </button>`).join('')}</div>
      <div class="spacer"></div>
      <p class="muted">La musique joue pendant que l’app est ouverte. Après une première écoute, chaque piste reste disponible hors ligne.</p>`;

    const a = Music.audio;
    function paint() {
      const t = Music.track();
      $('#pCover').src = t.cover; $('#pTitle').textContent = t.title;
      $('#pPlay').innerHTML = Music.playing ? PAUSE : PLAY;
      $('#pCur').textContent = fmtT(a.currentTime); $('#pDur').textContent = fmtT(a.duration);
      $('#pFill').style.width = (a.duration ? a.currentTime / a.duration * 100 : 0) + '%';
      view.querySelectorAll('.track-row').forEach(r => r.classList.toggle('on', +r.dataset.i === Music.index));
    }
    paint();
    unsubView = Music.on(paint);
    $('#pPlay').addEventListener('click', () => Music.toggle());
    $('#pNext').addEventListener('click', () => Music.next());
    $('#pPrev').addEventListener('click', () => Music.prev());
    $('#pBar').addEventListener('click', e => {
      if (!a.duration) return;
      const b = e.currentTarget.getBoundingClientRect();
      a.currentTime = (e.clientX - b.left) / b.width * a.duration;
    });
    view.querySelectorAll('.track-row').forEach(r => r.addEventListener('click', () => Music.play(+r.dataset.i)));
  }

  // ---------------------------------------------------------------
  // Vue : réglages
  // ---------------------------------------------------------------
  async function renderSettings(_, tab) {
    setChrome({ title: 'Réglages', tab });
    const n = (await Store.all()).length;
    view.innerHTML = `
      <div class="field">
        <label class="label" for="sName">Nom de disciple</label>
        <input class="input" id="sName" maxlength="30" value="${esc(settings.name)}">
      </div>
      <div class="field">
        <span class="label">Unité de poids</span>
        <div class="seg" id="sUnit">
          <button type="button" data-u="lbs" class="${settings.unit === 'lbs' ? 'on' : ''}">LBS</button>
          <button type="button" data-u="kg" class="${settings.unit === 'kg' ? 'on' : ''}">KG</button>
        </div>
        <p class="muted">Les entrées existantes sont converties à l’affichage. La valeur saisie d’origine est conservée.</p>
      </div>

      <div class="section-title">Profil</div>
      <form id="sProfile">${profileFieldsHTML()}<button class="btn btn-ghost btn-sm" type="submit">Enregistrer le profil</button></form>
      <p class="muted">Ton poids sert au ratio de chaque PR. Les PR déjà inscrits gardent le poids que tu avais ce jour-là.</p>

      ${(await runHooks('settings')).filter(Boolean).map(x => x.html).join('')}

      <div class="section-title">Son</div>
      <a class="btn btn-ghost btn-sm" href="#/music">Ouvrir la trame sonore</a>
      <div style="height:10px"></div>
      <label class="switch-row"><span>Lancer la trame sonore à l’ouverture</span><span class="switch"><input type="checkbox" id="sAuto" ${settings.musicAuto ? 'checked' : ''}><i></i></span></label>
      <div style="height:10px"></div>
      <label class="switch-row"><span>« CLANG! » quand un PR est scellé</span><span class="switch"><input type="checkbox" id="sSfx" ${settings.sfx ? 'checked' : ''}><i></i></span></label>

      <div style="height:10px"></div>
      <label class="switch-row"><span>Monseigneur Dropset parle à chaque menu</span><span class="switch"><input type="checkbox" id="sDrop" ${settings.dropset ? 'checked' : ''}><i></i></span></label>

      <div class="section-title">Sauvegarde</div>
      <p class="muted">${n} entrée${n > 1 ? 's' : ''} sur ce téléphone. Les données restent sur l’appareil : exporte une copie de temps en temps pour ne rien perdre.</p>
      <button class="btn btn-ghost" id="expBtn">Exporter (photos incluses)</button>
      <label class="btn btn-ghost" style="margin-top:12px">Importer une sauvegarde<input type="file" id="impIn" accept="application/json,.json" hidden></label>

      <div class="section-title">Zone dangereuse</div>
      <button class="btn btn-danger" id="wipeBtn">Effacer toutes les données</button>
      <div class="spacer"></div>
      <div class="about"><img src="assets/seal.webp" alt=""><p class="muted">Dumb n’ Dumbbell · PR Tracker v3.0<br>Sniff. Lift. Dominate.</p></div>`;

    $('#sName').addEventListener('change', e => { const v = e.target.value.trim(); if (v) { settings.name = v; saveSettings(); toast('Nom mis à jour'); } });
    segBind($('#sUnit'), u => { settings.unit = u; saveSettings(); toast(`Unité : ${u}`); renderSettings(null, tab); });
    bindProfileFields();
    $('#sProfile').addEventListener('submit', e => { e.preventDefault(); const err = readProfileFields(); toast(err || 'Profil enregistré'); });
    runHooks('settings').then(list => list.filter(Boolean).forEach(x => x.bind && x.bind(view)));
    $('#sAuto').addEventListener('change', e => { settings.musicAuto = e.target.checked; saveSettings(); });
    $('#sDrop').addEventListener('change', e => { settings.dropset = e.target.checked; saveSettings(); if (settings.dropset) cameo(); else hideCameo(); });
    $('#sSfx').addEventListener('change', e => { settings.sfx = e.target.checked; saveSettings(); if (settings.sfx) clang(); });
    $('#expBtn').addEventListener('click', exportData);
    $('#impIn').addEventListener('change', importData);
    $('#wipeBtn').addEventListener('click', async () => {
      if (!confirm('Effacer tous les PR, les photos, le plan, les badges et les suppléments? Exporte une sauvegarde avant si tu veux les garder.')) return;
      await Store.clear();
      EXTRA_KEYS.forEach(k => localStorage.removeItem(k));
      toast('Données effacées');
      setTimeout(() => location.reload(), 600);
      renderSettings(null, tab);
    });
  }

  function blobToDataURL(b) { return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); }
  async function dataURLToBlob(u) { return (await fetch(u)).blob(); }
  function downloadBlob(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  async function exportData() {
    const records = await Store.all();
    const photos = await Promise.all((await Store.allPhotos()).map(async p => ({ id: p.id, data: await blobToDataURL(p.blob) })));
    const extra = {}; EXTRA_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v) extra[k] = v; });
    const payload = { app: 'dnd-pr-tracker', version: 2, exportedAt: new Date().toISOString(), settings, records, photos, extra };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const name = `DnD-PR-sauvegarde-${todayISO()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    downloadBlob(blob, name);
  }

  async function importData(e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (data.app !== 'dnd-pr-tracker' || !Array.isArray(data.records)) throw new Error('format');
      if (!confirm(`Importer ${data.records.length} entrée(s)? Les entrées portant le même identifiant seront remplacées.`)) return;
      for (const p of data.photos || []) await Store.putPhoto(p.id, await dataURLToBlob(p.data));
      for (const r of data.records) await Store.put(r);
      if (data.settings && Array.isArray(data.settings.customExercises)) {
        settings.customExercises = [...new Set([...settings.customExercises, ...data.settings.customExercises])];
        saveSettings();
      }
      if (data.settings) ['bodyKg', 'heightCm', 'heightUnit', 'gym'].forEach(k => { if (data.settings[k] != null && settings[k] == null) settings[k] = data.settings[k]; });
      saveSettings();
      if (data.extra) Object.entries(data.extra).forEach(([k, v]) => { if (EXTRA_KEYS.includes(k)) localStorage.setItem(k, v); });
      toast('Import terminé');
      router();
    } catch (err) {
      toast('Fichier invalide');
    } finally { e.target.value = ''; }
  }

  // ---------------------------------------------------------------
  // Démarrage
  // ---------------------------------------------------------------
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  // Les modules reçoivent les outils du noyau
  const api = {
    settings, saveSettings, safeParse, $, esc, view, uid, toast, setChrome, router, routes, hooks, runHooks, segBind,
    sermonHTML, nextSermon, cameo, hideCameo, clang, pick, Store, annotate, heaviest, e1rmKg, beats, bump,
    toKg, fromKg, fmtNum, fmtRatio, ratioOf, bodyKgFor, unitLabel, displayWeight, fmtDate, todayISO, BIG3, SEAL,
    closeSheet, downloadBlob, Music,
  };
  window.DND = api;
  (window.DND_EXT || []).forEach(fn => { try { fn(api); } catch (e) { console.error('module', e); } });
  router().then(() => runHooks('startup'));
})();
