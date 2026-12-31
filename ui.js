// Page logic shared by the AI Benar choose-your-own-adventure games.
// Needs GAME (game.js), ART (in index.html) and APP (settings in index.html).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let state = null, history = [], hints = false, reveal = null;

  // ---- Saving: this browser only, never sent anywhere ----
  function save() { try { localStorage.setItem(APP.key, JSON.stringify({ state, history, reveal })); } catch (e) { /* storage may be unavailable */ } }
  function load() { try { const s = localStorage.getItem(APP.key); return s ? JSON.parse(s) : null; } catch (e) { return null; } }

  // ---- Pieces ----
  function buildTrack(step) {
    const n = GAME.TIMELINE.length;
    let html = '<span class="fill" style="width:calc(' + (step / (n - 1)) * 100 + '% - 12px)"></span>';
    GAME.TIMELINE.forEach((y, i) => {
      html += '<li class="' + (i < step ? 'done' : i === step ? 'now' : '') + '"' + (i === step ? ' aria-current="step"' : '') + '><span class="dot"></span>' + esc(y) + '</li>';
    });
    $('track').innerHTML = html;
  }
  function buildMeters(deltas) {
    let html = '';
    GAME.METERS.forEach((mt) => {
      const v = state ? state.m[mt.id] : GAME.START[mt.id], d = deltas && deltas[mt.id];
      html += '<div class="meter' + (v < 30 ? ' low' : '') + '" title="' + esc(mt.tip) + '"><span class="lab">' + esc(mt.label) + '</span>' +
        '<span class="barw" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + v + '" aria-label="' + esc(mt.label) + '"><span class="bar" style="width:' + v + '%"></span></span>' +
        '<span class="val">' + v + '</span><span class="d' + (d ? ' show ' + (d > 0 ? 'up' : 'down') : '') + '">' + (d ? (d > 0 ? '+' : '') + d : '') + '</span></div>';
    });
    $('meterRows').innerHTML = html;
  }
  function chips(fx, flags) {
    let o = '';
    GAME.METERS.forEach((mt) => { const d = fx && fx[mt.id]; if (d) o += '<span class="chip ' + (d > 0 ? 'up' : 'down') + '">' + esc(mt.label) + ' ' + (d > 0 ? '+' : '') + d + '</span>'; });
    if (flags) Object.keys(flags).forEach((k) => { if (GAME.FLAGNAMES[k]) o += '<span class="chip flag">' + esc(GAME.FLAGNAMES[k]) + '</span>'; });
    return o;
  }
  function setArt(name, caption) { $('art').innerHTML = (ART[name] ? ART[name]() : '') + (caption ? '<figcaption>' + esc(caption) + '</figcaption>' : ''); }
  function sources(keys) {
    return keys.map((k) => GAME.SRC[k]).filter(Boolean).map((s) => '<a href="' + s.u + '" target="_blank" rel="noopener">' + esc(s.t) + '</a>').join('; ');
  }

  // ---- Screens ----
  function render(focus) {
    $('undoBtn').disabled = history.length === 0;
    const story = $('story');
    if (!state) { renderIntro(story); return finish(focus); }
    if (GAME.isEnd(state)) { renderEnd(story); return finish(focus); }
    const v = GAME.view(state);
    buildTrack(v.step); setArt(v.art, v.caption);
    let html = '<p class="big">' + esc(APP.bigLabel(v)) + '</p><h2 id="sceneTitle" tabindex="-1">' + esc(v.title) + '</h2><div class="prose">';
    v.text.forEach((p) => { html += '<p>' + esc(p) + '</p>'; });
    html += '</div>';
    if (v.phase === 'predict') {
      html += '<div class="predict"><p class="q">' + esc(v.prediction.q) + '</p>' +
        '<label for="pSlider">' + (v.prediction.scored ? 'Your probability that the answer is yes' : 'Your estimate') + ': <output id="pOut">50%</output></label>' +
        '<input type="range" id="pSlider" min="0" max="100" step="5" value="50">' +
        '<div class="ends"><span>Certainly not</span><span>Certainly</span></div>' +
        '<button class="primary" id="lockBtn">Lock in prediction</button></div>';
    } else if (v.phase === 'choose') {
      if (reveal) {
        html += '<div class="reveal"><p class="picked">You said ' + Math.round(reveal.p * 100) + '%' + (reveal.truth === null ? '' : '. The answer was ' + (reveal.truth ? 'yes' : 'no') + '.') + '</p><p>' + esc(reveal.text) + '</p></div>';
      }
      html += '<p class="prompt">' + esc(v.prompt) + '</p><ol class="choices">';
      v.options.forEach((o, i) => {
        html += '<li><button class="choice" data-i="' + o.index + '"><span class="k" aria-hidden="true">' + (i + 1) + '</span><span><strong>' + esc(o.label) + '</strong><span class="desc">' + esc(o.desc) + '</span>' +
          (hints ? '<span class="fx">' + chips(o.fx, o.flags) + '</span>' : '') + '</span></button></li>';
      });
      html += '</ol><p class="kbd">Press 1–' + v.options.length + ' to choose. U to undo.</p>';
    } else {
      const last = state.last;
      html += '<div class="outcome"><p class="picked">You chose: ' + esc(last.label) + '</p><p>' + esc(last.out) + '</p><div class="fx">' + chips(last.delta, last.flags) + '</div></div>' +
        '<button class="primary" id="continueBtn">Continue</button><p class="kbd">Press Enter to continue.</p>';
    }
    html += '<details class="note"><summary>Field note: ' + esc(v.note.t) + '</summary><p>' + esc(v.note.b) + '</p><p class="src">Read more: ' + sources(v.note.src) + '</p></details>';
    story.innerHTML = html;
    story.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => choose(+b.dataset.i)));
    const cb = $('continueBtn'); if (cb) cb.addEventListener('click', advance);
    const sl = $('pSlider');
    if (sl) { sl.addEventListener('input', () => { $('pOut').textContent = sl.value + '%'; }); $('lockBtn').addEventListener('click', () => lock(+sl.value / 100)); }
    finish(focus);
  }
  function finish(focus) {
    if (focus) { const t = focus === 'continue' ? $('continueBtn') : focus === 'lock' ? $('pSlider') : $('sceneTitle'); if (t) t.focus(); }
    save();
  }
  function renderIntro(story) {
    buildTrack(0); setArt(APP.introArt, APP.introCaption); buildMeters();
    const saved = load();
    story.innerHTML = '<p class="big">' + esc(APP.introBig) + '</p><h2 id="sceneTitle" tabindex="-1">' + esc(APP.introTitle) + '</h2><div class="prose">' +
      APP.introParas.map((p) => '<p>' + p + '</p>').join('') + '</div>' +
      '<button class="primary" id="startBtn">' + esc(APP.startLabel) + '</button>' +
      (saved && saved.state ? '<button class="secondary" id="resumeBtn">Resume saved game</button>' : '') +
      '<p class="kbd">Keyboard: number keys choose, Enter continues, U undoes.</p>';
    $('startBtn').addEventListener('click', () => { state = GAME.fresh(); history = []; reveal = null; buildMeters(); render('title'); });
    const rb = $('resumeBtn'); if (rb) rb.addEventListener('click', () => { state = saved.state; history = saved.history || []; reveal = saved.reveal || null; buildMeters(); render('title'); });
  }
  function renderEnd(story) {
    const e = GAME.ending(state);
    buildTrack(e.step); setArt(e.art, null);
    let html = '<p class="big">' + esc(e.when) + '</p><h2 id="sceneTitle" tabindex="-1">' + esc(e.title) + '</h2><div class="prose"><p>' + esc(e.text) + '</p></div>';
    html += '<div class="recap"><h3>What shaped this ending</h3><ul class="factors">' + e.factors.map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul></div>';
    if (e.brier !== null) {
      html += '<div class="recap"><h3>Your predictions</h3><p>Brier score: <strong>' + e.brier.toFixed(2) + '</strong>. Lower is better: 0 is perfect, and always answering 50% scores 0.25.</p><ol>' +
        state.predictions.map((p) => '<li>' + Math.round(p.p * 100) + '%' + (p.truth === null ? ' (no answer key)' : ', answer ' + (p.truth ? 'yes' : 'no')) + '</li>').join('') + '</ol></div>';
    }
    html += '<div class="reflect"><h3>For reflection</h3><p>' + esc(e.q) + '</p></div>';
    html += '<div class="recap"><h3>Your decisions</h3><ol>' + state.log.map((l) => '<li><span class="y">' + esc(l.when) + '</span>' + esc(l.label) + '</li>').join('') + '</ol></div>';
    html += (state.checkpoint ? '<button class="primary" id="replayBtn">' + esc(APP.replayLabel) + '</button>' : '') +
      '<button class="' + (state.checkpoint ? 'secondary' : 'primary') + '" id="againBtn">Start over</button>' +
      '<button class="secondary" id="dlBtn">Download this run (JSON)</button>' +
      '<p class="kbd">The download stays on your device. Nothing is sent anywhere.</p>';
    story.innerHTML = html;
    const rp = $('replayBtn');
    if (rp) rp.addEventListener('click', () => { const cp = JSON.parse(state.checkpoint); cp.checkpoint = state.checkpoint; state = cp; history = []; reveal = null; buildMeters(); render('title'); });
    $('againBtn').addEventListener('click', () => { state = GAME.fresh(); history = []; reveal = null; buildMeters(); render('title'); });
    $('dlBtn').addEventListener('click', download);
  }
  function download() {
    const e = GAME.ending(state);
    const run = { game: GAME.TITLE, version: APP.version, player: 'human', finished_at: new Date().toISOString(), ending: e.id, ending_title: e.title,
      meters: state.m, decisions: state.log, predictions: state.predictions, brier: e.brier };
    const blob = new Blob([JSON.stringify(run, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = APP.key + '-run-' + run.finished_at.replace(/[:.]/g, '-') + '.json';
    document.body.appendChild(a); a.click(); a.remove();
  }

  // ---- Actions ----
  function lock(p) {
    history.push(JSON.stringify({ state, reveal }));
    const r = GAME.predict(state, p);
    state = r.state; reveal = { p, truth: r.truth, text: r.reveal };
    render('title');
  }
  function choose(i) {
    if (!state || state.phase !== 'choose') return;
    history.push(JSON.stringify({ state, reveal }));
    const r = GAME.choose(state, i);
    state = r.state; reveal = null;
    buildMeters(r.outcome.delta); render('continue');
  }
  function advance() {
    if (!state || state.phase !== 'outcome') return;
    const r = GAME.advance(state);
    state = r.state;
    buildMeters(r.delta); render('title');
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function undo() {
    if (!history.length) return;
    const prev = JSON.parse(history.pop());
    state = prev.state; reveal = prev.reveal; buildMeters(); render('title');
  }

  $('hintsBtn').addEventListener('click', function () { hints = !hints; this.setAttribute('aria-pressed', hints); this.textContent = hints ? 'Hide effects' : 'Show effects'; render(); });
  $('undoBtn').addEventListener('click', undo);
  $('restartBtn').addEventListener('click', () => { if (!state) return; state = null; history = []; reveal = null; try { localStorage.removeItem(APP.key); } catch (e) { /* ignore */ } buildMeters(); render('title'); });
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'textarea' || (tag === 'input' && e.target.type !== 'range')) return;
    if (/^[1-9]$/.test(e.key) && state && state.phase === 'choose' && !GAME.isEnd(state)) {
      const btn = document.querySelectorAll('.choice')[+e.key - 1];
      if (btn) { btn.click(); e.preventDefault(); }
    } else if (e.key === 'Enter' && state && state.phase === 'outcome' && document.activeElement.tagName !== 'BUTTON') { advance(); e.preventDefault(); }
    else if (e.key === 'u' || e.key === 'U') undo();
  });

  buildMeters(); render();
})();
