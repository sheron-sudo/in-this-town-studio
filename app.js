/* App controller: settings, key tests, progress, generation flow, result cards. */
(function () {
  const $ = (id) => document.getElementById(id);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  const PROVIDERS = ['builtin', 'openrouter', 'groq', 'pollinations'];
  const savedProvider = store.get('itt_provider', 'builtin');

  const state = {
    provider: PROVIDERS.indexOf(savedProvider) >= 0 ? savedProvider : 'builtin',
    imageMode: store.get('itt_image_mode', 'block'),
    music: store.get('itt_music', 'trap'),
    length: Number(store.get('itt_length', '25')) || 25,
    ownVideo: Number(store.get('itt_own_video', '1')) || 1,
    ownImage: null,
    ownImageName: '',
    generating: false,
    cancel: false,
    results: [],
    orModelsLoaded: false
  };

  // ---------- helpers ----------
  function showNotice(text, kind) {
    const n = $('notice');
    if (!text) { n.hidden = true; n.textContent = ''; return; }
    n.hidden = false;
    n.className = 'notice' + (kind === 'err' ? ' err' : kind === 'ok' ? ' ok' : '');
    n.textContent = text;
  }
  let toastTimer = null;
  function toast(text) {
    const t = $('toast');
    t.textContent = text; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 1800);
  }
  function formatEta(sec) {
    sec = Math.max(1, Math.round(sec));
    if (sec < 60) return 'noch ca. ' + sec + ' s';
    const m = Math.floor(sec / 60), s = sec % 60;
    return 'noch ca. ' + m + ' Min' + (s ? ' ' + String(s).padStart(2, '0') + ' s' : '');
  }
  function slugify(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').split('-').slice(0, 5).join('-') || 'story';
  }
  async function copyText(text, btn) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
        ok = document.execCommand('copy'); ta.remove();
      } catch (e2) { ok = false; }
    }
    if (btn) {
      const old = btn.dataset.label || btn.textContent;
      btn.dataset.label = old;
      btn.textContent = ok ? 'Kopiert ✓' : 'Kopieren ging nicht';
      btn.classList.toggle('copied', ok);
      setTimeout(() => { btn.textContent = old; btn.classList.remove('copied'); }, 1600);
    }
    if (ok) toast('Kopiert!');
    else toast('Bitte den Text markieren und kopieren.');
  }

  // ---------- OpenRouter / Groq model lists ----------
  async function loadOpenRouterModels(force) {
    const sel = $('orModel');
    const saved = store.get('itt_or_model', 'openrouter/free');
    const list = await window.InThisTownBrain.openRouterFreeModels(!!force);
    sel.innerHTML = '';
    sel.add(new Option('openrouter/free · Free Models Router (Standard)', 'openrouter/free'));
    (list || []).forEach(m => { if (m.id !== 'openrouter/free') sel.add(new Option(m.name + '  ·  ' + m.id, m.id)); });
    const has = Array.prototype.some.call(sel.options, o => o.value === saved);
    sel.value = has ? saved : 'openrouter/free';
    store.set('itt_or_model', sel.value);
    state.orModelsLoaded = true;
    const note = $('orModelNote');
    if (note) {
      const n = Math.max(0, sel.options.length - 1);
      note.innerHTML = n > 0
        ? 'Live von OpenRouter geladen: ' + n + ' freie Modelle (<code>:free</code>) + Router <code>openrouter/free</code> (Standard). Gratis ca. 20 Anfragen/Minute, 50/Tag. Klappt das gewählte Modell nicht, nimmt die App automatisch den Router <code>openrouter/free</code>.'
        : 'Die Live-Liste von OpenRouter war gerade nicht erreichbar – der Router <code>openrouter/free</code> funktioniert trotzdem (wählt automatisch ein aktuell freies Modell).';
    }
  }
  async function loadGroqModels(key) {
    const sel = $('groqModel');
    const saved = store.get('itt_groq_model', '');
    const list = await window.InThisTownBrain.groqModels(key || '');
    if (!list || !list.length) return [];
    sel.innerHTML = '';
    sel.add(new Option('Automatisch (empfohlen)', ''));
    list.forEach(m => sel.add(new Option(m.id, m.id)));
    if (saved && list.some(m => m.id === saved)) sel.value = saved;
    else { sel.value = ''; if (saved) store.set('itt_groq_model', ''); }
    return list;
  }

  // ---------- settings UI ----------
  function initSettings() {
    document.querySelectorAll('input[name="brain"]').forEach(r => {
      r.checked = r.value === state.provider;
      r.addEventListener('change', () => {
        if (!r.checked) return;
        state.provider = r.value; store.set('itt_provider', state.provider);
        updateKeyBoxes();
      });
    });
    document.querySelectorAll('input[name="imgmode"]').forEach(r => {
      r.checked = r.value === state.imageMode;
      r.addEventListener('change', () => {
        if (!r.checked) return;
        state.imageMode = r.value; store.set('itt_image_mode', state.imageMode);
        const note = $('imgNote');
        if (state.imageMode === 'pollinations') {
          note.innerHTML = 'KI-Bilder über <b>Pollinations.ai</b> (kostenlos, ohne Key). Der Gratis-Zugang erlaubt aktuell nur <b>1 Bild pro 45 Sekunden</b> pro Internet-Anschluss – rechne mit ca. 5 Minuten pro Video (7 Szenen). Schlägt ein Bild fehl, nimmt die App automatisch die Block-Szene. Schneller und ohne Limit: <b>Blockige Szenen</b>.';
        } else {
          note.innerHTML = 'Blockige Szenen werden direkt im Browser gezeichnet (Roblox-Look: Himmel, Häuser, Figuren, Schild). Kein Warten, kein Limit. <b>KI-Bilder</b> probieren es bei Pollinations.ai: der Gratis-Zugang ist aktuell auf 1 Bild pro 45 Sekunden pro Internet-Anschluss begrenzt (7 Szenen = ca. 5 Minuten pro Video). Klappt ein Bild nicht, wird automatisch die Block-Szene genommen.';
        }
      });
    });

    // OpenRouter key + model
    initKeyField({
      inputId: 'keyOpenrouter', statusId: 'statusOpenrouter', storageKey: 'itt_openrouter_key',
      saveId: 'saveOpenrouter', delId: 'delOpenrouter', testId: 'testOpenrouter',
      keyHint: /^sk-or-v1-/i, keyHintText: 'Der Key beginnt normalerweise mit „sk-or-v1-…“',
      test: (key) => window.InThisTownBrain.testOpenRouter(key),
      afterOk: () => loadOpenRouterModels(true)
    });
    $('orModel').addEventListener('change', (e) => { store.set('itt_or_model', e.target.value); });
    loadOpenRouterModels(false);

    // Groq key + model
    initKeyField({
      inputId: 'keyGroq', statusId: 'statusGroq', storageKey: 'itt_groq_key',
      saveId: 'saveGroq', delId: 'delGroq', testId: 'testGroq',
      keyHint: /^gsk_/i, keyHintText: 'Der Key beginnt normalerweise mit „gsk_…“',
      test: (key) => window.InThisTownBrain.testGroq(key),
      afterOk: async (key) => { if (key) await loadGroqModels(key); }
    });
    $('groqModel').addEventListener('change', (e) => { store.set('itt_groq_model', e.target.value); });
    const savedGroq = store.get('itt_groq_key', '');
    if (savedGroq) loadGroqModels(savedGroq);

    updateKeyBoxes();

    $('musicStyle').value = state.music;
    $('musicStyle').addEventListener('change', (e) => { state.music = e.target.value; store.set('itt_music', state.music); });
    $('videoLength').value = String(state.length);
    $('videoLength').addEventListener('change', (e) => { state.length = Number(e.target.value) || 25; store.set('itt_length', String(state.length)); });
    $('ownImageVideo').value = String(state.ownVideo);
    $('ownImageVideo').addEventListener('change', (e) => {
      state.ownVideo = Number(e.target.value) || 1; store.set('itt_own_video', String(state.ownVideo));
      refreshOwnImageStatus();
    });
    $('ownImage').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        const bmp = await createImageBitmap(f);
        state.ownImage = bmp; state.ownImageName = f.name;
        refreshOwnImageStatus();
        toast('Eigenes Bild geladen');
      } catch (err) {
        state.ownImage = null; state.ownImageName = '';
        $('ownImageStatus').textContent = 'Das Bild konnte nicht gelesen werden. Bitte JPG/PNG versuchen.';
      }
    });
    refreshOwnImageStatus();

    document.querySelectorAll('[data-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const inp = $(btn.getAttribute('data-toggle'));
        if (!inp) return;
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        btn.textContent = show ? '🙈' : '👁';
      });
    });

    $('btnGenerate').addEventListener('click', generateAll);
    $('btnCancel').addEventListener('click', () => {
      if (!state.generating) return;
      state.cancel = true;
      $('btnCancel').disabled = true;
      $('btnCancel').textContent = 'Wird abgebrochen…';
    });

    const mime = (window.InThisTownRender && window.InThisTownRender.pickMime) ? window.InThisTownRender.pickMime() : '';
    if (mime) {
      const fmt = mime.indexOf('mp4') >= 0 ? 'MP4' : 'WebM';
      $('formatInfo').textContent = 'Dieser Browser nimmt ' + fmt + ' auf.';
    }
  }

  function refreshOwnImageStatus() {
    const el = $('ownImageStatus');
    if (!el) return;
    if (state.ownImage) el.textContent = 'Eigenes Bild gewählt: „' + state.ownImageName + '“ → wird Szene 1 von Video ' + state.ownVideo + '.';
    else el.textContent = 'Kein eigenes Bild gewählt.';
  }

  function initKeyField(o) {
    const inp = $(o.inputId), st = $(o.statusId);
    const saved = store.get(o.storageKey, '');
    inp.value = saved;
    setKeyStatus(st, saved ? 'ok' : '', saved ? '● Key gespeichert – nur lokal in diesem Browser.' : 'Kein Key gespeichert.');

    $(o.saveId).addEventListener('click', () => {
      const val = inp.value.trim();
      if (!val) { setKeyStatus(st, 'err', 'Bitte zuerst einen Key einfügen.'); inp.focus(); return; }
      store.set(o.storageKey, val);
      if (!o.keyHint.test(val)) setKeyStatus(st, 'ok', 'Gespeichert – sieht aber nicht wie ein üblicher Key aus (' + o.keyHintText + '). Tippe auf „Key testen“.');
      else setKeyStatus(st, 'ok', '● Key gespeichert – nur lokal in diesem Browser. Tippe auf „Key testen“.');
      toast('Key gespeichert');
    });
    $(o.delId).addEventListener('click', () => {
      store.del(o.storageKey);
      inp.value = '';
      setKeyStatus(st, '', 'Key gelöscht.');
      toast('Key gelöscht');
    });
    $(o.testId).addEventListener('click', async () => {
      const btn = $(o.testId);
      const key = inp.value.trim() || store.get(o.storageKey, '');
      if (!key) { setKeyStatus(st, 'err', 'Kein Key da – bitte zuerst einfügen.'); inp.focus(); return; }
      if (key !== store.get(o.storageKey, '') && o.keyHint.test(key)) store.set(o.storageKey, key);
      btn.disabled = true; const old = btn.textContent; btn.textContent = 'Teste…';
      setKeyStatus(st, '', 'Teste Key…');
      try {
        const r = await o.test(key);
        setKeyStatus(st, r.ok ? 'ok' : 'err', r.message);
        if (r.ok) {
          store.set(o.storageKey, key);
          if (key !== inp.value) { /* input keeps value */ }
          try { await o.afterOk(key, r); } catch (e) {}
        }
      } catch (e) {
        setKeyStatus(st, 'err', 'Test fehlgeschlagen – bitte Internet prüfen und nochmal testen.');
      } finally {
        btn.disabled = false; btn.textContent = old;
      }
    });
    inp.addEventListener('input', () => {
      const cur = store.get(o.storageKey, '');
      if (inp.value.trim() !== cur) setKeyStatus(st, '', 'Noch nicht gespeichert – tippe auf „Speichern“.' + (cur ? ' (Es ist noch ein alter Key gespeichert.)' : ''));
    });
  }
  function setKeyStatus(el, cls, text) {
    el.className = 'keystatus' + (cls ? ' ' + cls : '');
    el.textContent = text;
  }
  function updateKeyBoxes() {
    $('keyBoxOpenrouter').hidden = state.provider !== 'openrouter';
    $('keyBoxGroq').hidden = state.provider !== 'groq';
    $('keyBoxPollinations').hidden = state.provider !== 'pollinations';
    if (state.provider === 'openrouter' && !state.orModelsLoaded) loadOpenRouterModels(false);
  }

  // ---------- progress UI ----------
  let lastUi = 0;
  function updateProgress(frac, title, eta) {
    const now = performance.now();
    if (now - lastUi < 70 && frac < 1) return;
    lastUi = now;
    frac = Math.max(0, Math.min(1, frac));
    $('progressBar').style.width = (frac * 100).toFixed(1) + '%';
    $('progressPct').textContent = Math.round(frac * 100) + ' %';
    if (title) $('progressTitle').textContent = title;
    if (eta) $('progressEta').textContent = eta;
  }
  function markStep(i, cls, text) {
    const li = $('progressSteps').querySelector('li[data-i="' + i + '"]');
    if (!li) return;
    li.className = cls || '';
    const em = li.querySelector('em');
    if (em && text) em.textContent = text;
  }
  function remainingEta(videoIdx, videoFrac, waitSec) {
    let recRem = Math.max(0, 1 - Math.min(1, Math.max(0, videoFrac))) * state.length;
    let later = (2 - videoIdx) * (state.length + 1.5);
    let rem = recRem + later + (waitSec || 0) + 1;
    return formatEta(Math.round(rem / 5) * 5);
  }

  // ---------- generation ----------
  async function generateAll() {
    if (state.generating) return;
    state.generating = true; state.cancel = false;
    state.results = [];
    $('results').innerHTML = '';
    $('btnGenerate').disabled = true;
    $('btnGenerate').textContent = '⏳ Videos werden erzeugt…';
    showNotice(null);
    $('progressPanel').hidden = false;
    $('recDot').classList.remove('off');
    $('btnCancel').hidden = false;
    $('btnCancel').disabled = false;
    $('btnCancel').textContent = 'Abbrechen';
    for (let i = 0; i < 3; i++) markStep(i, '', 'wartet');
    updateProgress(0, 'Ideen werden geschrieben…', remainingEta(0, 0));
    $('progressPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    const liveCanvas = $('liveCanvas');
    let extraInfo = '';
    try {
      const brain = await window.InThisTownBrain.generate({
        provider: state.provider,
        openrouterKey: store.get('itt_openrouter_key', ''),
        groqKey: store.get('itt_groq_key', ''),
        orModel: store.get('itt_or_model', 'openrouter/free'),
        groqModel: store.get('itt_groq_model', ''),
        onStatus: (msg) => updateProgress(0, msg, remainingEta(0, 0))
      });
      if (brain.note) { extraInfo = brain.note; showNotice(brain.note, 'warn'); }
      const stories = brain.stories;
      let fallbackImages = 0;

      for (let i = 0; i < stories.length; i++) {
        if (state.cancel) throw new Error('cancelled');
        const story = stories[i];
        markStep(i, 'active', 'Bilder…');
        updateProgress(i / 3, 'Video ' + (i + 1) + '/3 · Bilder werden vorbereitet…', remainingEta(i, 0));

        const own = (state.ownVideo === (i + 1)) ? state.ownImage : null;
        const prep = await window.InThisTownRender.prepareImages(story, {
          imageMode: state.imageMode,
          ownImage: own,
          seedBase: (Date.now() + i * 977) >>> 0,
          isCancelled: () => state.cancel,
          onProgress: (p) => {
            const vf = 0.04 * (p.done / Math.max(1, p.total));
            const title = 'Video ' + (i + 1) + '/3 · ' + (p.phase || ('Bild ' + p.done + '/' + p.total));
            updateProgress((i + vf) / 3, title, remainingEta(i, vf, p.waiting || 0));
          }
        });
        fallbackImages += prep.fallbackCount || 0;
        if (state.cancel) throw new Error('cancelled');

        markStep(i, 'active', 'Aufnahme läuft…');
        const res = await window.InThisTownRender.recordVideo(story, prep.images, {
          canvas: liveCanvas,
          totalDur: state.length,
          musicStyle: state.music,
          isCancelled: () => state.cancel,
          onProgress: (frac, phase) => {
            const vf = 0.04 + 0.96 * frac;
            updateProgress((i + vf) / 3, 'Video ' + (i + 1) + '/3 · ' + phase, remainingEta(i, vf));
          }
        });
        if (state.cancel) throw new Error('cancelled');
        const item = {
          index: i + 1, story, blob: res.blob, mime: res.mime, ext: res.ext,
          duration: res.duration, width: res.width, height: res.height,
          url: URL.createObjectURL(res.blob)
        };
        state.results.push(item);
        renderCard(item);
        markStep(i, 'done', 'fertig ✓');
      }

      if (fallbackImages > 0 && state.imageMode === 'pollinations') {
        const msg = fallbackImages + ' KI-Bild(er) waren nicht verfügbar (Pollinations-Limit) – dafür wurden Block-Szenen genutzt.';
        extraInfo = extraInfo ? extraInfo + ' ' + msg : msg;
        showNotice(extraInfo, 'warn');
      }
      $('recDot').classList.add('off');
      $('btnCancel').hidden = true;
      $('progressTitle').textContent = 'Fertig ✓ – 3 Videos erstellt';
      $('progressEta').textContent = '';
      updateProgress(1, 'Fertig ✓ – 3 Videos erstellt', '');
      if (!extraInfo) showNotice('3 Videos sind fertig: Untertitel sind eingebrannt, Musik ist drin. Tippe auf „Video herunterladen“ und poste es auf TikTok, YouTube Shorts oder Instagram.', 'ok');
      toast('3 Videos fertig! 🎉');
      const firstCard = $('results').querySelector('.video-card');
      if (firstCard) setTimeout(() => firstCard.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
    } catch (e) {
      if (e && e.message === 'cancelled') {
        markStep(0, '', 'abgebrochen');
        showNotice('Abgebrochen. Du kannst es jederzeit nochmal starten.', 'warn');
        $('progressTitle').textContent = 'Abgebrochen';
        $('recDot').classList.add('off');
        $('btnCancel').hidden = true;
        if (!state.results.length) $('progressPanel').hidden = true;
      } else {
        console.error(e);
        showNotice('Fehler: ' + (e && e.message ? e.message : 'Unbekannter Fehler') + ' – bitte nochmal versuchen.', 'err');
        $('recDot').classList.add('off');
        $('btnCancel').hidden = true;
        $('progressTitle').textContent = 'Etwas ist schiefgelaufen';
      }
    } finally {
      state.generating = false; state.cancel = false;
      $('btnGenerate').disabled = false;
      $('btnGenerate').textContent = '▶ 3 neue Videos erzeugen';
    }
  }

  // ---------- results ----------
  function makeCopyBlock(label, text, extraClass) {
    const wrap = document.createElement('div');
    wrap.className = 'copyblock';
    const head = document.createElement('div');
    head.className = 'copyblock-head';
    const sp = document.createElement('span');
    sp.textContent = label;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'copy-btn'; btn.textContent = 'Kopieren';
    btn.addEventListener('click', () => copyText(text, btn));
    head.appendChild(sp); head.appendChild(btn);
    const p = document.createElement('p');
    if (extraClass) p.className = extraClass;
    p.textContent = text;
    wrap.appendChild(head); wrap.appendChild(p);
    return wrap;
  }

  function renderCard(item) {
    const { story, ext, url, index } = item;
    const card = document.createElement('article');
    card.className = 'video-card';
    card.id = 'video-card-' + index;

    const top = document.createElement('div');
    top.className = 'video-card-top';
    const h2 = document.createElement('h2');
    h2.textContent = 'Video ' + index;
    const badges = document.createElement('div');
    badges.className = 'badges';
    const b1 = document.createElement('span'); b1.className = 'badge hot'; b1.textContent = ext.toUpperCase();
    const b2 = document.createElement('span'); b2.className = 'badge'; b2.textContent = '1080×1920 · ' + Math.round(item.duration) + ' s';
    badges.appendChild(b1); badges.appendChild(b2);
    top.appendChild(h2); top.appendChild(badges);

    const video = document.createElement('video');
    video.controls = true; video.playsInline = true; video.preload = 'metadata';
    video.setAttribute('playsinline', ''); video.src = url;

    const dl = document.createElement('a');
    dl.className = 'dl'; dl.href = url;
    dl.download = 'in-this-town-' + index + '-' + slugify(story.rule.replace(/^in this town[,.]?\s*/i, '')) + '.' + ext;
    dl.textContent = '⬇ Video herunterladen (' + ext.toUpperCase() + ')';

    const meta = document.createElement('div');
    meta.className = 'meta-row';
    meta.appendChild(makeCopyBlock('Titel', story.title));
    meta.appendChild(makeCopyBlock('Beschreibung', story.description));
    const tagsText = story.hashtags.join(' ');
    meta.appendChild(makeCopyBlock('Hashtags (' + story.hashtags.length + ')', tagsText, 'tags'));

    const all = document.createElement('button');
    all.type = 'button'; all.className = 'btn-soft copyall'; all.style.width = '100%';
    all.textContent = '📋 Alles zusammen kopieren (Titel + Text + Hashtags)';
    all.addEventListener('click', () => copyText(story.title + '\n\n' + story.description + '\n\n' + tagsText, all));

    card.appendChild(top);
    card.appendChild(video);
    card.appendChild(dl);
    card.appendChild(meta);
    card.appendChild(all);
    $('results').appendChild(card);
  }

  // ---------- start ----------
  function init() {
    initSettings();
    if (document.fonts && document.fonts.load) {
      document.fonts.load('40px Anton').catch(() => {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
