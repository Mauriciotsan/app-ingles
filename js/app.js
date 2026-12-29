(() => {
  'use strict';

  const STORE_KEY = 'app-ingles.v1';
  const DATA_URL = 'data/texto1.json';

  // Emoção simulada na voz provisória: ritmo (rate) e tom (pitch) relativos ao normal.
  const EMOTIONS = {
    neutral: { rate: 1.0, pitch: 1.0, label: 'neutra' },
    sad: { rate: 0.85, pitch: 0.85, label: 'triste' },
    angry: { rate: 1.12, pitch: 1.1, label: 'brava' },
    calm: { rate: 0.92, pitch: 0.95, label: 'calma' },
    cheerful: { rate: 1.05, pitch: 1.2, label: 'alegre' }
  };
  const SPEAKER_PITCH = { Ana: 0.15, Mike: -0.1 };
  const TYPE_LABEL = { connector: 'conector', slang: 'gíria', idiom: 'expressão', word: 'palavra' };
  const FEMALE = /female|zira|jenny|aria|samantha|sonia|libby|susan|hazel|karen|moira|serena|victoria|natasha|michelle/i;
  const MALE = /male|david|guy|ryan|daniel|george|alex|fred|mark|james|oliver|thomas|brian/i;

  const $ = (id) => document.getElementById(id);
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;

  const state = {
    data: null,
    tokens: [],
    idx: 0,
    runId: 0,
    playing: false,
    loopOne: false,
    accent: 'en-US',
    speed: 1,
    emotionOn: true,
    store: loadStore(),
    popupItem: null,
    audioEl: null
  };

  /* ---------- utilidades ---------- */

  function loadStore() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && Array.isArray(s.learn) && Array.isArray(s.known)) return s;
    } catch (e) { /* sem armazenamento: segue em memória */ }
    return { learn: [], known: [] };
  }

  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.store)); } catch (e) { /* ignora */ }
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const norm = (lang) => (lang || '').replace('_', '-');
  const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  /* ---------- tokens e marcações ---------- */

  function tokenize(text) {
    const re = /[A-Za-z']+|[^A-Za-z']+/g;
    const tokens = [];
    let m;
    while ((m = re.exec(text))) {
      tokens.push({
        t: m[0],
        start: m.index,
        end: m.index + m[0].length,
        word: /[A-Za-z]/.test(m[0]),
        mark: null
      });
    }
    return tokens;
  }

  function applyMarks(text, tokens, marks) {
    marks.forEach((mark, mi) => {
      const re = new RegExp('(^|[^A-Za-z])(' + escapeRe(mark.text) + ')(?![A-Za-z])', 'i');
      const found = re.exec(text);
      if (!found) return;
      const start = found.index + found[1].length;
      const end = start + mark.text.length;
      tokens.forEach((t) => {
        if (t.start < end && t.end > start) t.mark = mi;
      });
    });
  }

  function itemFor(si, ti) {
    const s = state.data.sentences[si];
    const t = state.tokens[si][ti];
    if (t.mark !== null) {
      const m = s.marks[t.mark];
      return { key: m.text.toLowerCase(), text: m.text, pt: m.pt, type: m.type, note: m.note || '' };
    }
    const w = t.t.toLowerCase();
    return { key: w, text: t.t, pt: state.data.glossary[w] || null, type: 'word', note: '' };
  }

  /* ---------- tela ---------- */

  function render() {
    const root = $('text');
    root.textContent = '';
    state.data.sentences.forEach((s, si) => {
      const tokens = tokenize(s.en);
      applyMarks(s.en, tokens, s.marks || []);
      state.tokens[si] = tokens;

      const art = document.createElement('article');
      art.className = 'sentence';
      art.dataset.i = String(si);

      const head = document.createElement('div');
      head.className = 's-head';
      const who = document.createElement('span');
      who.className = 'who';
      who.textContent = s.speaker;
      const emo = document.createElement('span');
      emo.className = 'chip';
      emo.textContent = (EMOTIONS[s.emotion] || EMOTIONS.neutral).label;
      const play = document.createElement('button');
      play.type = 'button';
      play.className = 'play';
      play.textContent = '▶';
      play.setAttribute('aria-label', 'Tocar só esta frase');
      play.addEventListener('click', () => run(si, false));
      head.append(who, emo, play);

      const en = document.createElement('p');
      en.className = 'en';
      en.lang = 'en';
      tokens.forEach((t, ti) => {
        if (!t.word && t.mark === null) {
          en.append(document.createTextNode(t.t));
          return;
        }
        const span = document.createElement('span');
        span.className = 'w';
        if (t.mark !== null) span.classList.add(s.marks[t.mark].type);
        span.textContent = t.t;
        span.dataset.s = String(si);
        span.dataset.t = String(ti);
        span.tabIndex = 0;
        span.setAttribute('role', 'button');
        en.append(span);
      });

      const pt = document.createElement('p');
      pt.className = 'pt';
      pt.lang = 'pt-BR';
      pt.textContent = s.pt;
      pt.hidden = !$('chk-translation').checked;

      art.append(head, en, pt);
      root.append(art);
    });
    refreshMarks();
  }

  function refreshMarks() {
    document.querySelectorAll('.w').forEach((span) => {
      const item = itemFor(Number(span.dataset.s), Number(span.dataset.t));
      span.classList.toggle('learn', state.store.learn.some((x) => x.key === item.key));
      span.classList.toggle('known', state.store.known.includes(item.key));
    });
    renderLearn();
  }

  function renderLearn() {
    const list = $('learn-list');
    list.textContent = '';
    state.store.learn.forEach((it) => {
      const li = document.createElement('li');
      const box = document.createElement('div');
      box.className = 'l-text';
      const strong = document.createElement('strong');
      strong.textContent = it.text;
      const small = document.createElement('small');
      small.textContent = it.pt || 'sem tradução ainda';
      box.append(strong, small);
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.textContent = 'Remover';
      rm.addEventListener('click', () => {
        state.store.learn = state.store.learn.filter((x) => x.key !== it.key);
        saveStore();
        refreshMarks();
      });
      li.append(box, rm);
      list.append(li);
    });
    $('learn-count').textContent = String(state.store.learn.length);
    $('learn-empty').hidden = state.store.learn.length > 0;
  }

  function setActive(i) {
    document.querySelectorAll('.sentence').forEach((el) => {
      el.classList.toggle('active', Number(el.dataset.i) === i);
    });
    const el = document.querySelector('.sentence[data-i="' + i + '"]');
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function clearSpeaking() {
    document.querySelectorAll('.w.speaking').forEach((el) => el.classList.remove('speaking'));
  }

  function highlightAt(si, charIndex) {
    clearSpeaking();
    const tokens = state.tokens[si];
    const ti = tokens.findIndex((t) => t.word && charIndex >= t.start && charIndex < t.end);
    if (ti < 0) return;
    const span = document.querySelector('.w[data-s="' + si + '"][data-t="' + ti + '"]');
    if (span) span.classList.add('speaking');
  }

  function updatePlayBtn() {
    $('btn-play').textContent = state.playing ? '⏹ Parar' : '▶ Tocar tudo';
  }

  /* ---------- vozes ---------- */

  function allVoices() {
    return synth ? synth.getVoices() : [];
  }

  function voiceFor(accent, speaker) {
    const voices = allVoices();
    const exact = voices.filter((v) => norm(v.lang) === accent);
    const pool = exact.length ? exact : voices.filter((v) => norm(v.lang).startsWith('en'));
    if (!pool.length) return null;
    const fem = pool.filter((v) => FEMALE.test(v.name));
    const mal = pool.filter((v) => MALE.test(v.name) && !FEMALE.test(v.name));
    if (speaker === 'Ana') return fem[0] || pool[0];
    return mal[0] || pool.find((v) => v !== (fem[0] || pool[0])) || pool[0];
  }

  function updateVoiceNote() {
    const note = $('voice-note');
    const label = state.accent === 'en-GB' ? 'do Reino Unido' : 'dos EUA';
    if (!synth) {
      note.textContent = 'Este navegador não tem leitura de voz. Tente Chrome, Edge ou Safari.';
      $('btn-play').disabled = true;
      return;
    }
    const voices = allVoices();
    if (!voices.length) {
      note.textContent = state.voiceWait
        ? 'Carregando vozes do aparelho…'
        : 'Nenhuma voz de leitura encontrada neste aparelho. Tente outro navegador.';
      return;
    }
    const english = voices.filter((v) => norm(v.lang).startsWith('en'));
    if (!english.length) {
      note.textContent = 'Nenhuma voz em inglês instalada neste aparelho.';
    } else if (!english.some((v) => norm(v.lang) === state.accent)) {
      note.textContent = 'Este aparelho não tem voz ' + label + '; usando outra voz em inglês. Voz provisória.';
    } else {
      note.textContent = 'Voz provisória do navegador (sotaque ' + label + '). Os áudios finais virão depois.';
    }
  }

  /* ---------- áudio ---------- */

  function stopSound() {
    if (synth) synth.cancel();
    if (state.audioEl) {
      state.audioEl.pause();
      state.audioEl = null;
    }
  }

  function stopAll() {
    state.runId += 1;
    stopSound();
    state.playing = false;
    clearSpeaking();
    updatePlayBtn();
  }

  function playFile(path) {
    return new Promise((resolve) => {
      const audio = new Audio(path);
      state.audioEl = audio;
      audio.playbackRate = state.speed;
      audio.onended = () => resolve(true);
      audio.onerror = () => resolve(false);
      audio.play().catch(() => resolve(false));
    });
  }

  function speakTts(si, id) {
    return new Promise((resolve) => {
      if (!synth) { resolve(); return; }
      const s = state.data.sentences[si];
      const u = new SpeechSynthesisUtterance(s.en);
      const v = voiceFor(state.accent, s.speaker);
      if (v) u.voice = v;
      u.lang = state.accent;
      const emo = state.emotionOn ? (EMOTIONS[s.emotion] || EMOTIONS.neutral) : EMOTIONS.neutral;
      u.rate = clamp(emo.rate * state.speed, 0.1, 2);
      u.pitch = clamp(emo.pitch + (SPEAKER_PITCH[s.speaker] || 0), 0, 2);
      u.onboundary = (e) => {
        if (id !== state.runId) return;
        if (e.name && e.name !== 'word') return;
        highlightAt(si, e.charIndex);
      };
      u.onend = () => { clearSpeaking(); resolve(); };
      u.onerror = () => { clearSpeaking(); resolve(); };
      synth.speak(u);
    });
  }

  async function speakSentence(si, id) {
    const s = state.data.sentences[si];
    const key = state.emotionOn ? 'emotion' : 'neutral';
    const file = s.audio && s.audio[state.accent] && s.audio[state.accent][key];
    if (file) {
      const ok = await playFile(file);
      if (ok || id !== state.runId) return;
    }
    await speakTts(si, id);
  }

  async function run(start, all) {
    stopSound();
    state.runId += 1;
    const id = state.runId;
    state.playing = true;
    updatePlayBtn();
    await sleep(60);
    if (id !== state.runId) return;
    const n = state.data.sentences.length;
    let i = start;
    while (i < n && id === state.runId) {
      state.idx = i;
      setActive(i);
      await speakSentence(i, id);
      if (id !== state.runId) return;
      if (state.loopOne) { await sleep(250); continue; }
      if (!all) break;
      i += 1;
    }
    if (id === state.runId) {
      state.playing = false;
      clearSpeaking();
      updatePlayBtn();
      if (all && i >= n) { state.idx = 0; setActive(-1); }
    }
  }

  function speakWord(text) {
    if (!synth) return;
    stopAll();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = state.accent;
    const v = voiceFor(state.accent, 'Ana');
    if (v) u.voice = v;
    u.rate = clamp(state.speed * 0.9, 0.5, 1.5);
    setTimeout(() => synth.speak(u), 60);
  }

  /* ---------- popup da palavra ---------- */

  function openPopup(item) {
    state.popupItem = item;
    $('pop-word').textContent = item.text;
    const tag = $('pop-tag');
    tag.textContent = TYPE_LABEL[item.type] || 'palavra';
    tag.className = 'chip ' + item.type;
    $('pop-pt').textContent = item.pt || 'Sem tradução ainda neste texto.';
    $('pop-note').textContent = item.note;
    $('pop-note').hidden = !item.note;
    $('popup').hidden = false;
  }

  function closePopup() {
    $('popup').hidden = true;
    state.popupItem = null;
  }

  function markLearn() {
    const it = state.popupItem;
    if (!it) return;
    state.store.known = state.store.known.filter((k) => k !== it.key);
    if (!state.store.learn.some((x) => x.key === it.key)) {
      state.store.learn.push({ key: it.key, text: it.text, pt: it.pt, type: it.type });
    }
    saveStore();
    refreshMarks();
  }

  function markKnown() {
    const it = state.popupItem;
    if (!it) return;
    state.store.learn = state.store.learn.filter((x) => x.key !== it.key);
    if (!state.store.known.includes(it.key)) state.store.known.push(it.key);
    saveStore();
    refreshMarks();
  }

  /* ---------- eventos ---------- */

  function bindEvents() {
    $('text').addEventListener('click', (e) => {
      const span = e.target.closest('.w');
      if (!span) return;
      openPopup(itemFor(Number(span.dataset.s), Number(span.dataset.t)));
    });
    $('text').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const span = e.target.closest('.w');
      if (!span) return;
      e.preventDefault();
      openPopup(itemFor(Number(span.dataset.s), Number(span.dataset.t)));
    });

    $('btn-play').addEventListener('click', () => {
      if (state.playing) stopAll();
      else run(state.idx, true);
    });

    const step = (delta) => {
      const n = state.data.sentences.length;
      const next = clamp(state.idx + delta, 0, n - 1);
      if (state.playing) { run(next, true); return; }
      state.idx = next;
      setActive(next);
    };
    $('btn-prev').addEventListener('click', () => step(-1));
    $('btn-next').addEventListener('click', () => step(1));

    $('btn-repeat').addEventListener('click', (e) => {
      state.loopOne = !state.loopOne;
      e.currentTarget.setAttribute('aria-pressed', String(state.loopOne));
    });

    $('sel-accent').addEventListener('change', (e) => {
      state.accent = e.target.value;
      updateVoiceNote();
    });
    $('sel-speed').addEventListener('change', (e) => { state.speed = Number(e.target.value); });
    $('chk-emotion').addEventListener('change', (e) => { state.emotionOn = e.target.checked; });
    $('chk-translation').addEventListener('change', (e) => {
      document.querySelectorAll('.pt').forEach((el) => { el.hidden = !e.target.checked; });
    });

    $('pop-close').addEventListener('click', closePopup);
    $('pop-listen').addEventListener('click', () => { if (state.popupItem) speakWord(state.popupItem.text); });
    $('pop-known').addEventListener('click', markKnown);
    $('pop-learn').addEventListener('click', markLearn);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePopup(); });
    document.addEventListener('click', (e) => {
      if ($('popup').hidden) return;
      if (e.target.closest('#popup') || e.target.closest('.w')) return;
      closePopup();
    });

    if (synth) synth.onvoiceschanged = updateVoiceNote;
  }

  /* ---------- início ---------- */

  async function init() {
    bindEvents();
    state.voiceWait = true;
    setTimeout(() => { state.voiceWait = false; updateVoiceNote(); }, 2500);
    updateVoiceNote();
    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      state.data = await res.json();
    } catch (err) {
      const box = $('text');
      box.textContent = '';
      const p = document.createElement('p');
      p.className = 'error';
      p.textContent = 'Não consegui carregar o texto. Abra o app por um servidor (veja o README) ou pelo endereço publicado.';
      box.append(p);
      $('title').textContent = 'Erro ao carregar';
      return;
    }
    $('title').textContent = state.data.title;
    $('subtitle').textContent = state.data.subtitle;
    render();
  }

  init();
})();
