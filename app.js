/* =========================================================
   Todays Christian English — static learning archive app
   - Hash routing: #/ , #/day/1 , #/preachers
   - localStorage progress, shadowing checklist, streak
   - Web Speech API TTS (0.75x / 1.0x)
   - No build step, no external JS dependency
   ========================================================= */
(() => {
  'use strict';

  const STORAGE = {
    theme: 'tce.theme',
    progress: 'tce.progress.v1',
  };
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const app = document.getElementById('app');
  const toastEl = document.getElementById('toast');

  const state = {
    index: null,
    preachers: null,
    dayCache: new Map(),
    currentDay: null,
    quizAnswers: {},
    activeSpeech: null,
    activeSpeechBtn: null,
    toastTimer: null,
    routeToken: 0,
  };

  /* ---------------- utilities ---------------- */
  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[ch]));
  }
  function rich(value) {
    return esc(value).replace(/`([^`]+)`/g, '<code>$1</code>');
  }
  function pad3(n) { return String(n).padStart(3, '0'); }
  function isoLocalDate(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  function prettyDate(dateStr) {
    if (!dateStr) return '';
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return `${y}년 ${m}월 ${d}일 (${WEEKDAYS[dt.getDay()]})`;
  }
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  /* ---------------- progress / localStorage ---------------- */
  function defaultProgress() {
    return { completedDays: {}, shadowed: {}, streak: { current: 0, best: 0, lastDate: null } };
  }
  function getProgress() {
    try {
      const raw = localStorage.getItem(STORAGE.progress);
      if (!raw) return defaultProgress();
      const parsed = JSON.parse(raw);
      return {
        completedDays: parsed.completedDays && typeof parsed.completedDays === 'object' ? parsed.completedDays : {},
        shadowed: parsed.shadowed && typeof parsed.shadowed === 'object' ? parsed.shadowed : {},
        streak: parsed.streak && typeof parsed.streak === 'object'
          ? { current: Number(parsed.streak.current) || 0, best: Number(parsed.streak.best) || 0, lastDate: parsed.streak.lastDate || null }
          : { current: 0, best: 0, lastDate: null },
      };
    } catch (e) {
      return defaultProgress();
    }
  }
  function saveProgress(progress) {
    try { localStorage.setItem(STORAGE.progress, JSON.stringify(progress)); } catch (e) { /* private mode etc. */ }
  }
  function recordStudy(progress, dateStr = isoLocalDate()) {
    const s = progress.streak;
    if (s.lastDate === dateStr) {
      s.current = Math.max(1, s.current || 1);
    } else if (s.lastDate) {
      const last = new Date(`${s.lastDate}T00:00:00`);
      const today = new Date(`${dateStr}T00:00:00`);
      const diffDays = Math.round((today - last) / 86400000);
      s.current = diffDays === 1 ? Math.max(1, s.current) + 1 : 1;
    } else {
      s.current = 1;
    }
    s.lastDate = dateStr;
    s.best = Math.max(s.best || 0, s.current);
  }
  function markDayComplete(dayId) {
    const progress = getProgress();
    const key = String(dayId);
    const wasCompleted = Boolean(progress.completedDays[key]);
    const today = isoLocalDate();
    progress.completedDays[key] = today;
    recordStudy(progress, today);
    saveProgress(progress);
    return { wasCompleted, progress };
  }
  function isDayCompleted(dayId) {
    const p = getProgress();
    return Boolean(p.completedDays[String(dayId)]);
  }
  function completedCount() {
    return Object.keys(getProgress().completedDays).length;
  }
  function setShadowed(dayId, ids) {
    const progress = getProgress();
    progress.shadowed[String(dayId)] = Array.from(new Set(ids)).sort((a, b) => a - b);
    recordStudy(progress);
    saveProgress(progress);
    return progress;
  }

  /* ---------------- theme ---------------- */
  function applyTheme(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(STORAGE.theme, next); } catch (e) {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#0e171e' : '#f5eee2');
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      const label = next === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
      const icon = btn.querySelector('.theme-icon');
      if (icon) icon.textContent = next === 'dark' ? '☀' : '◐';
    }
  }
  function initTheme() {
    applyTheme(document.documentElement.dataset.theme || 'light');
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', () => {
        applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
      });
    }
  }

  /* ---------------- TTS ---------------- */
  function ttsSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  }
  function stopSpeech() {
    if (ttsSupported()) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    if (state.activeSpeechBtn) {
      state.activeSpeechBtn.classList.remove('is-speaking');
      state.activeSpeechBtn.setAttribute('aria-pressed', 'false');
    }
    state.activeSpeech = null;
    state.activeSpeechBtn = null;
  }
  function pickEnglishVoice() {
    if (!ttsSupported()) return null;
    const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
    const en = voices.filter((v) => /^en([-_]|$)/i.test(v.lang || ''));
    if (!en.length) return null;
    return en.find((v) => /^en[-_]?US/i.test(v.lang) && /Google|Samantha|Alex|Aria|Jenny/i.test(v.name))
      || en.find((v) => /^en[-_]?US/i.test(v.lang))
      || en.find((v) => /^en[-_]?GB/i.test(v.lang))
      || en[0];
  }
  function speakText(text, rate, btn) {
    if (!ttsSupported()) {
      showToast('이 브라우저에서는 음성 읽기를 지원하지 않습니다.');
      return;
    }
    stopSpeech();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = Number(rate) || 1;
    utterance.pitch = 1;
    const voice = pickEnglishVoice();
    if (voice) utterance.voice = voice;
    state.activeSpeech = utterance;
    state.activeSpeechBtn = btn || null;
    if (btn) {
      btn.classList.add('is-speaking');
      btn.setAttribute('aria-pressed', 'true');
    }
    const cleanup = () => {
      if (state.activeSpeech !== utterance) return;
      if (btn) {
        btn.classList.remove('is-speaking');
        btn.setAttribute('aria-pressed', 'false');
      }
      state.activeSpeech = null;
      state.activeSpeechBtn = null;
    };
    utterance.onend = cleanup;
    utterance.onerror = cleanup;
    try {
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      cleanup();
      showToast('음성 읽기를 시작하지 못했습니다.');
    }
  }

  /* ---------------- data loading ---------------- */
  async function fetchJson(url) {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`);
    return res.json();
  }
  async function loadDay(dayId) {
    const key = Number(dayId);
    if (state.dayCache.has(key)) return state.dayCache.get(key);
    const day = await fetchJson(`data/days/${pad3(key)}.json`);
    state.dayCache.set(key, day);
    return day;
  }
  function findIndexDay(dayId) {
    return (state.index?.days || []).find((d) => Number(d.day) === Number(dayId));
  }

  /* ---------------- routing ---------------- */
  function parseRoute() {
    const hash = (location.hash || '').replace(/^#\/?/, '').trim();
    if (!hash) return { view: 'home' };
    const parts = hash.split('/').filter(Boolean);
    if (parts[0] === 'day' && parts[1]) return { view: 'day', dayId: parseInt(parts[1], 10) };
    if (parts[0] === 'preachers') return { view: 'preachers' };
    return { view: 'home' };
  }
  function setActiveNav(view) {
    document.querySelectorAll('.site-nav a[data-nav]').forEach((a) => {
      const target = a.dataset.nav === view || (view === 'day' && a.dataset.nav === 'home');
      if (target) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }
  function setMeta(title, description) {
    document.title = title;
    const meta = document.querySelector('meta[name="description"]');
    if (meta && description) meta.setAttribute('content', description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && description) ogDesc.setAttribute('content', description);
  }
  function setDynamicJsonLd(data) {
    let el = document.getElementById('dynamic-jsonld');
    if (!data) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = 'dynamic-jsonld';
      document.head.appendChild(el);
    }
    el.textContent = JSON.stringify(data, null, 2);
  }
  function scrollTop() {
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { window.scrollTo(0, 0); }
  }
  function route() {
    const token = ++state.routeToken;
    stopSpeech();
    const r = parseRoute();
    if (r.view === 'day' && !Number.isFinite(r.dayId)) {
      renderNotFound();
      return;
    }
    setActiveNav(r.view);
    scrollTop();
    if (r.view === 'preachers') {
      setMeta('공개 도메인 설교자 — Todays Christian English', '스펄전, 무디, 라일 등 사후 70년이 지난 공개 도메인 고전 설교자를 영어 난이도와 원문 아카이브 링크와 함께 소개합니다.');
      setDynamicJsonLd(null);
      renderPreachers();
    } else if (r.view === 'day') {
      renderDay(r.dayId, token);
    } else {
      setMeta('Todays Christian English — 매일 설교로 배우는 크리스천 영어', '매일 영어 공부하고 싶은데 이왕이면 말씀으로 배우고 싶어서 만든 본격 크리스천 영어 채널. 공개 도메인 고전 설교에서 고른 오늘의 10문장으로 발음, 문법, 번역, 섀도잉, 퀴즈까지 매일 학습합니다.');
      setDynamicJsonLd(null);
      renderHome(token);
    }
  }

  /* ---------------- home view ---------------- */
  async function renderHome(token) {
    app.innerHTML = '<div class="loading-state" role="status"><span class="loading-dot"></span><p>오늘의 설교 영어를 불러오는 중…</p></div>';
    try {
      const index = state.index;
      const featuredMeta = index.days.find((d) => Number(d.day) === Number(index.site.featured_day)) || index.days[index.days.length - 1];
      const featuredDay = await loadDay(featuredMeta.day);
      if (token !== state.routeToken) return;
      const progress = getProgress();
      const done = completedCount();
      const total = index.days.length;

      const preacherOptions = index.preachers
        .map((p) => `<option value="${esc(p.id)}">${esc(p.name_ko)} · ${esc(p.name)} (${esc((p.days || []).length)}편)</option>`)
        .join('');
      const difficultyOptions = index.difficulties
        .map((d) => `<option value="${esc(d.level)}">${esc(d.label)}</option>`)
        .join('');

      app.innerHTML = `
        <div class="container home-view">
          <section class="hero" aria-labelledby="hero-title">
            <div class="hero-copy">
              <p class="eyebrow">Today&rsquo;s DAY · DAY ${String(featuredDay.day).padStart(3, '0')}</p>
              <h1 id="hero-title">${esc(featuredDay.title)}</h1>
              <p class="hero-subtitle">${esc(featuredDay.subtitle)} · ${esc(featuredDay.preacher.name)}</p>
              <p class="hero-lead">${esc(featuredDay.summary)}</p>
              <div class="hero-actions">
                <a class="btn btn-primary" href="#/day/${featuredDay.day}">오늘 공부 시작하기 <span aria-hidden="true">→</span></a>
                <button class="btn btn-ghost" type="button" data-scroll-to="archive">아카이브 둘러보기</button>
              </div>
              <div class="hero-meta">
                <span class="meta-pill">${esc(featuredDay.sermon.scripture)} · ${esc(featuredDay.sermon.scripture_translation)}</span>
                <span class="meta-pill">${esc(featuredDay.difficulty.label)} · ${esc(featuredDay.difficulty.study_minutes)}분</span>
                <span class="meta-pill">${esc(featuredDay.public_domain.badge)}</span>
                <span class="meta-pill">10문장 · 10단어 · 퀴즈 3문항</span>
              </div>
            </div>
            <aside class="hero-card" aria-label="오늘의 말씀">
              <div class="hero-card-top">
                <span class="label">TODAY&rsquo;S VERSE</span>
                <span class="badge">${esc(featuredDay.verse.translation)}</span>
              </div>
              <blockquote>&ldquo;${esc(featuredDay.verse.english)}&rdquo;</blockquote>
              <p class="verse-ko">${esc(featuredDay.verse.korean)}</p>
              <div class="hero-card-foot">
                <span>${esc(featuredDay.verse.reference_ko)}</span>
                <a href="#/day/${featuredDay.day}">DAY ${String(featuredDay.day).padStart(3, '0')} 보기 →</a>
              </div>
            </aside>
          </section>

          <section class="stats-strip" aria-label="학습 현황">
            <div class="stat-card">
              <span class="stat-value">${progress.streak.current}<small>일</small></span>
              <span class="stat-label">연속 학습${progress.streak.best ? ` · 최고 ${progress.streak.best}일` : ''}</span>
            </div>
            <div class="stat-card">
              <span class="stat-value">${done}<small>/ ${total} DAY</small></span>
              <span class="stat-label">완료한 DAY</span>
            </div>
            <div class="stat-card">
              <span class="stat-value">${total * 10}<small>문장</small></span>
              <span class="stat-label">문장별 해설 · TTS · 응용</span>
            </div>
            <div class="stat-card">
              <span class="stat-value">${index.preachers.length}<small>명</small></span>
              <span class="stat-label">공개 도메인 고전 설교자</span>
            </div>
          </section>

          <section class="section" id="archive" aria-labelledby="archive-title">
            <div class="section-heading">
              <div>
                <p class="eyebrow">Archive</p>
                <h2 class="section-title" id="archive-title">매일의 설교 영어 <em>10문장</em></h2>
                <p>검색하거나 설교자·난이도·학습 상태로 골라 보세요. 모든 DAY는 같은 형식으로 쌓입니다.</p>
              </div>
              <span class="meta-pill" id="archive-count" aria-live="polite">${total}개 DAY</span>
            </div>

            <div class="filter-bar" role="search" aria-label="아카이브 검색 및 필터">
              <div class="filter-field search-field">
                <label for="search-input">검색</label>
                <input id="search-input" type="search" placeholder="제목·설교자·성경·태그로 검색" autocomplete="off">
              </div>
              <div class="filter-field">
                <label for="preacher-filter">설교자</label>
                <select id="preacher-filter">
                  <option value="">전체 설교자</option>
                  ${preacherOptions}
                </select>
              </div>
              <div class="filter-field">
                <label for="difficulty-filter">난이도</label>
                <select id="difficulty-filter">
                  <option value="">전체 난이도</option>
                  ${difficultyOptions}
                </select>
              </div>
              <div class="filter-field">
                <label for="status-filter">학습 상태</label>
                <select id="status-filter">
                  <option value="">전체 상태</option>
                  <option value="done">학습 완료</option>
                  <option value="todo">미완료</option>
                </select>
              </div>
              <button class="btn-text" id="clear-filters" type="button">필터 초기화</button>
            </div>

            <div class="archive-grid" id="archive-grid"></div>
          </section>

          <section class="section" aria-labelledby="how-title">
            <div class="section-heading">
              <div>
                <p class="eyebrow">How to study</p>
                <h2 class="section-title" id="how-title">하루 <em>25–35분</em>, 이렇게 공부하세요</h2>
                <p>따로 앱을 설치하거나 유료 음성 API를 쓰지 않아도 됩니다. 브라우저의 음성 읽기와 내 기록만으로 충분합니다.</p>
              </div>
            </div>
            <div class="steps-grid">
              <article class="step-card"><span class="step-num">1</span><h3>말씀으로 시작</h3><p>공개 도메인 성경 번역으로 오늘의 절을 읽고, 한 줄 묵상을 봅니다.</p></article>
              <article class="step-card"><span class="step-num">2</span><h3>10문장 해부</h3><p>원문 → 현대어 요약 → 발음·강세 → 구조·문법 → 설교 문맥 → 응용 순서로 익힙니다.</p></article>
              <article class="step-card"><span class="step-num">3</span><h3>듣고 따라 말하기</h3><p>0.75x와 1.0x TTS로 듣고, 섀도잉 체크박스를 하나씩 표시합니다.</p></article>
              <article class="step-card"><span class="step-num">4</span><h3>3문항으로 복습</h3><p>퀴즈로 뜻과 구조를 확인하고, 10문장을 다 체크하면 DAY 완료와 연속 학습일이 기록됩니다.</p></article>
            </div>
          </section>

          <!-- ===================================================== -->
          <!-- ADSENSE_SLOT_HOME_INLINE                              -->
          <!-- AdSense 승인 후 아래 빈 aside 안에 광고 단위 코드를 넣으세요. -->
          <!-- 예: <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-..." data-ad-slot="..." data-ad-format="auto" data-full-width-responsive="true"></ins> -->
          <!-- 비침투적 배치를 위해 아카이브와 학습 안내 사이의 여백 영역만 사용합니다. -->
          <!-- ===================================================== -->
          <aside class="ad-slot" data-ad-slot="home-inline" aria-label="광고 자리"></aside>
        </div>
      `;

      bindHomeEvents();
      updateArchiveGrid();
    } catch (err) {
      if (token !== state.routeToken) return;
      renderError(err);
    }
  }

  function bindHomeEvents() {
    const search = document.getElementById('search-input');
    const preacher = document.getElementById('preacher-filter');
    const difficulty = document.getElementById('difficulty-filter');
    const status = document.getElementById('status-filter');
    const clear = document.getElementById('clear-filters');
    const grid = document.getElementById('archive-grid');

    const onFilter = () => updateArchiveGrid();
    if (search) search.addEventListener('input', onFilter);
    if (preacher) preacher.addEventListener('change', onFilter);
    if (difficulty) difficulty.addEventListener('change', onFilter);
    if (status) status.addEventListener('change', onFilter);
    if (clear) {
      clear.addEventListener('click', () => {
        if (search) search.value = '';
        if (preacher) preacher.value = '';
        if (difficulty) difficulty.value = '';
        if (status) status.value = '';
        updateArchiveGrid();
        if (search) search.focus();
      });
    }
    document.querySelectorAll('[data-scroll-to]').forEach((el) => {
      el.addEventListener('click', () => {
        const target = document.getElementById(el.dataset.scrollTo);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    if (grid) {
      grid.addEventListener('click', (event) => {
        const card = event.target.closest('a.day-card');
        if (card) stopSpeech();
      });
    }
  }

  function updateArchiveGrid() {
    const grid = document.getElementById('archive-grid');
    const countEl = document.getElementById('archive-count');
    if (!grid || !state.index) return;
    const query = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
    const preacherId = document.getElementById('preacher-filter')?.value || '';
    const difficulty = document.getElementById('difficulty-filter')?.value || '';
    const status = document.getElementById('status-filter')?.value || '';

    const filtered = state.index.days.filter((d) => {
      if (preacherId && d.preacher_id !== preacherId) return false;
      if (difficulty && String(d.difficulty) !== String(difficulty)) return false;
      if (status === 'done' && !isDayCompleted(d.day)) return false;
      if (status === 'todo' && isDayCompleted(d.day)) return false;
      if (query) {
        const haystack = [
          d.title, d.subtitle, d.preacher, d.preacher_ko, d.sermon_title,
          d.scripture, d.scripture_ko, d.excerpt, d.excerpt_ko, ...(d.tags || []),
        ].join(' ').toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    if (countEl) countEl.textContent = `${filtered.length}개 DAY${filtered.length !== state.index.days.length ? ` / 전체 ${state.index.days.length}개` : ''}`;

    if (!filtered.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <strong>조건에 맞는 DAY가 없습니다.</strong>
          <p>검색어나 필터를 바꾸거나 <button type="button" class="btn-text" id="empty-clear">전체 보기</button>로 돌아가세요.</p>
        </div>`;
      const btn = document.getElementById('empty-clear');
      if (btn) btn.addEventListener('click', () => document.getElementById('clear-filters')?.click());
      return;
    }

    grid.innerHTML = filtered.map((d, idx) => {
      const done = isDayCompleted(d.day);
      return `
        <a class="day-card ${idx === 0 && filtered.length === state.index.days.length ? 'accent-card' : ''}" href="#/day/${d.day}" aria-label="DAY ${pad3(d.day)} ${esc(d.title)} 학습하기">
          <div class="day-card-top">
            <span class="day-number"><small>DAY</small>${pad3(d.day)}</span>
            ${done ? '<span class="done-badge">✓ 학습 완료</span>' : ''}
          </div>
          <h3>${esc(d.title)}</h3>
          <p class="subtitle">${esc(d.subtitle)}</p>
          <div class="preacher-row"><strong>${esc(d.preacher_ko)}</strong><span>${esc(d.preacher)}</span><span>${esc(d.dates)}</span></div>
          <p class="excerpt">&ldquo;${esc(d.excerpt)}&rdquo;</p>
          <p class="excerpt-ko">${esc(d.excerpt_ko)}</p>
          <div class="day-card-foot">
            <span class="meta-pill">${esc(d.scripture_ko)} · ${esc(d.difficulty_label)} · ${esc(d.study_minutes)}분</span>
            <span class="go">DAY ${pad3(d.day)} 열기 →</span>
          </div>
        </a>`;
    }).join('');
  }

  /* ---------------- preachers view ---------------- */
  function renderPreachers() {
    const preachers = state.preachers?.preachers || [];
    const notice = state.preachers?.selection_note || '';
    app.innerHTML = `
      <div class="container preachers-view">
        <header class="page-intro">
          <p class="eyebrow">Public-domain preachers</p>
          <h1>공개 도메인 고전 설교자</h1>
          <p>${esc(notice)}</p>
          <div class="hero-meta">
            <span class="meta-pill">${preachers.length}명 수록</span>
            <span class="meta-pill">영어 스타일 · 난이도 안내</span>
            <span class="meta-pill">원문 아카이브 링크</span>
          </div>
        </header>

        <div class="preacher-grid">
          ${preachers.map((p, i) => {
            const days = (p.featured_days || []).map((id) => findIndexDay(id)).filter(Boolean);
            return `
              <article class="preacher-card">
                <div class="preacher-top">
                  <span class="preacher-index">${String(i + 1).padStart(2, '0')}</span>
                  <span class="diff-meter" aria-label="영어 난이도 ${esc(p.difficulty_label)}">
                    ${[1, 2, 3, 4].map((n) => `<span class="diff-dot ${n <= p.difficulty ? 'on' : ''}"></span>`).join('')}
                    <span class="diff-text">${esc(p.difficulty_label)}</span>
                  </span>
                </div>
                <h2>${esc(p.name)}</h2>
                <p class="preacher-ko">${esc(p.name_ko)} · ${esc(p.dates)}</p>
                <div class="preacher-facts">
                  <span class="tag accent">${esc(p.tradition)}</span>
                  <span class="tag">${esc(p.era)}</span>
                </div>
                <p class="preacher-style"><strong>영어 스타일</strong> · ${esc(p.language_style)}</p>
                <p class="preacher-note"><strong>읽기 팁</strong> · ${esc(p.study_note)}</p>
                <p class="pd-basis"><strong>공개 도메인 근거</strong> · ${esc(p.pd_basis)}</p>
                <div class="card-links">
                  <a class="btn btn-ghost btn-sm source-link" href="${esc(p.source_url)}" target="_blank" rel="noopener noreferrer">원문 아카이브 ↗</a>
                  ${days.map((d) => `<a class="btn btn-accent btn-sm" href="#/day/${d.day}">DAY ${pad3(d.day)} 학습 →</a>`).join('')}
                </div>
              </article>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  /* ---------------- day view ---------------- */
  async function renderDay(dayId, token) {
    state.currentDay = null;
    state.quizAnswers = {};
    if (!findIndexDay(dayId)) {
      renderNotFound();
      return;
    }
    app.innerHTML = '<div class="loading-state" role="status"><span class="loading-dot"></span><p>DAY를 불러오는 중…</p></div>';
    try {
      const day = await loadDay(dayId);
      if (token !== state.routeToken) return;
      state.currentDay = day;
      const prev = findIndexDay(dayId - 1);
      const next = findIndexDay(dayId + 1);
      const progress = getProgress();
      const shadowSet = new Set(progress.shadowed[String(day.day)] || []);
      const completed = Boolean(progress.completedDays[String(day.day)]);

      setMeta(`${day.title} — DAY ${pad3(day.day)} | Todays Christian English`, `${day.preacher_ko}의 설교 「${day.sermon.title_ko}」로 배우는 오늘의 크리스천 영어 10문장. ${day.verse.reference_ko} (${day.verse.translation}) · ${day.difficulty.label} · ${day.difficulty.study_minutes}분.`);
      setDynamicJsonLd({
        '@context': 'https://schema.org',
        '@type': 'LearningResource',
        name: `DAY ${day.day} · ${day.title}`,
        description: day.summary,
        inLanguage: ['ko', 'en'],
        learningResourceType: '영어 학습 자료',
        educationalLevel: day.difficulty.cefr,
        timeRequired: `PT${day.difficulty.study_minutes}M`,
        isAccessibleForFree: true,
        license: 'https://creativecommons.org/publicdomain/mark/1.0/',
        creator: { '@type': 'Person', name: day.preacher.name },
        citation: day.sermon.source_url,
        keywords: (day.tags || []).join(', '),
      });

      app.innerHTML = `
        <div class="page-shell">
          <article class="study">
            <nav class="breadcrumbs" aria-label="현재 위치">
              <a href="#/">아카이브</a><span aria-hidden="true">/</span><span>DAY ${pad3(day.day)}</span>
            </nav>

            <header class="study-hero" data-day="${pad3(day.day)}">
              <div class="study-kicker">
                <span class="day-chip">DAY ${pad3(day.day)}</span>
                <span class="meta-pill">${esc(day.sermon.preached_label)}</span>
                <span class="meta-pill">${esc(day.difficulty.label)} · ${esc(day.difficulty.study_minutes)}분</span>
              </div>
              <h1>${esc(day.title)}</h1>
              <p class="study-subtitle">${esc(day.subtitle)}</p>
              <p class="study-preacher"><strong>${esc(day.preacher.name)}</strong><span>${esc(day.preacher.name_ko)} · ${esc(day.preacher.dates)}</span><span>${esc(day.preacher.tradition)}</span><span>${esc(day.preacher.era)}</span></p>
              <p class="study-summary">${esc(day.summary)}</p>

              <div class="study-meta-grid">
                <div class="study-meta-item"><span>Sermon · 설교</span><strong>${esc(day.sermon.title)}<br><small style="font-weight:600;color:var(--muted)">${esc(day.sermon.title_ko)}</small></strong></div>
                <div class="study-meta-item"><span>Scripture · 본문</span><strong>${esc(day.sermon.scripture)}<br><small style="font-weight:600;color:var(--muted)">${esc(day.sermon.scripture_ko)} · ${esc(day.sermon.scripture_translation)}</small></strong></div>
                <div class="study-meta-item"><span>Preached / Published</span><strong>${esc(day.sermon.preached_label)}<br><small style="font-weight:600;color:var(--muted)">${esc(day.sermon.published)}</small></strong></div>
                <div class="study-meta-item"><span>Copyright</span><strong><span class="pd-badge">${esc(day.public_domain.badge)}</span><br><small style="font-weight:600;color:var(--muted)">${esc(day.preacher.name)} (d. ${esc(day.preacher.death_year)})</small></strong></div>
              </div>

              <details class="source-box">
                <summary>출처·공개 도메인 근거와 편집 원칙</summary>
                <div class="source-body">
                  <p><strong>공개 도메인 근거</strong> · ${esc(day.public_domain.basis)}</p>
                  <p><strong>원문 출처</strong> · <a href="${esc(day.sermon.source_url)}" target="_blank" rel="noopener noreferrer">${esc(day.sermon.source_label)}</a></p>
                  <p>${esc(day.sermon.source_detail)}</p>
                  <p>성경 인용은 World English Bible (WEB, Public Domain)을 사용했습니다. 한국어 성경 번역·문장 해설·현대어 요약·단어 풀이·퀴즈는 이 사이트를 위해 새로 작성한 저작물입니다.</p>
                </div>
              </details>
            </header>

            <div class="study-toolbar" aria-label="DAY 도구">
              <button class="btn btn-ghost btn-sm" id="copy-day-link" type="button">🔗 링크 복사</button>
              <button class="btn btn-ghost btn-sm" id="copy-blog-md" type="button">📝 블로그용 마크다운 복사</button>
              <p class="toolbar-note">${completed ? '✓ 이 DAY는 학습 완료로 기록되어 있습니다.' : '진도를 체크하면 브라우저에 자동 저장됩니다.'}</p>
            </div>

            <section class="content-section" id="verse" aria-labelledby="verse-title">
              <div class="section-head">
                <span class="section-num" aria-hidden="true">0</span>
                <div><h2 id="verse-title">오늘의 말씀</h2><p>Today&rsquo;s Verse · ${esc(day.verse.reference_ko)} (${esc(day.verse.translation)})</p></div>
              </div>
              <div class="verse-card">
                <div class="verse-ref">
                  <strong>${esc(day.verse.reference)}</strong>
                  <span class="translation">${esc(day.verse.translation)} · PUBLIC DOMAIN</span>
                </div>
                <p class="verse-en">&ldquo;${esc(day.verse.english)}&rdquo;</p>
                <p class="verse-ko">${esc(day.verse.korean)}</p>
                <p class="verse-reflection"><strong>ONE-LINE REFLECTION</strong>${esc(day.verse.reflection)}</p>
              </div>
            </section>

            <section class="content-section" id="sentences" aria-labelledby="sentences-title">
              <div class="section-head">
                <span class="section-num" aria-hidden="true">①</span>
                <div><h2 id="sentences-title">오늘의 설교 핵심 문장 10개</h2><p>원문은 공개 도메인 설교에서 그대로 발췌하고 기계 대조로 검증했습니다. 현대어 요약은 학습용 <em>paraphrase</em>이며 원문 인용이 아닙니다.</p></div>
              </div>
              <div class="sentence-list">
                ${day.key_sentences.map((s) => sentenceCard(s)).join('')}
              </div>
            </section>

            <section class="content-section" id="vocabulary" aria-labelledby="vocab-title">
              <div class="section-head">
                <span class="section-num" aria-hidden="true">②</span>
                <div><h2 id="vocab-title">오늘의 핵심 단어 10개</h2><p>문장 안에서 쓰인 문맥의 뜻과 가까운 영어 힌트, 짧은 예문을 함께 익힙니다.</p></div>
              </div>
              <div class="table-wrap">
                <table class="vocab-table">
                  <thead>
                    <tr><th scope="col">Word · TTS</th><th scope="col">Meaning &amp; Hint</th><th scope="col">Pronunciation &amp; Stress</th><th scope="col">Example</th></tr>
                  </thead>
                  <tbody>
                    ${day.vocabulary.map((v, i) => vocabRow(v, i)).join('')}
                  </tbody>
                </table>
              </div>
            </section>

            <section class="content-section" id="shadowing" aria-labelledby="shadowing-title">
              <div class="section-head">
                <span class="section-num" aria-hidden="true">③</span>
                <div><h2 id="shadowing-title">오늘의 섀도잉 &amp; 체크</h2><p>소리 내어 따라 읽은 문장을 체크하세요. 체크한 날은 연속 학습일로 기록되고, 10문장을 모두 체크하면 DAY가 완료됩니다.</p></div>
              </div>

              <div class="shadowing-top">
                <div class="shadow-progress">
                  <span class="shadow-count" id="shadow-count">0 / ${day.key_sentences.length}</span>
                  <div class="progress-track" role="progressbar" aria-label="섀도잉 진행률" aria-valuemin="0" aria-valuemax="${day.key_sentences.length}" aria-valuenow="0" id="shadow-progressbar"><div class="progress-fill" id="shadow-fill"></div></div>
                </div>
                <button class="btn btn-accent btn-sm" id="complete-day-btn" type="button" ${completed ? 'disabled' : ''}>${completed ? '✓ 오늘 학습 완료' : '오늘 학습 완료로 표시'}</button>
              </div>

              <p class="shadow-tip"><strong>오늘의 팁</strong> · ${rich(day.shadowing.tip)}</p>
              <ol class="shadow-steps">
                ${day.shadowing.steps.map((step) => `<li>${rich(step)}</li>`).join('')}
              </ol>
              <div class="shadow-list">
                ${day.key_sentences.map((s) => `
                  <label class="shadow-item" for="shadow-${s.id}">
                    <input type="checkbox" id="shadow-${s.id}" data-shadow-id="${s.id}" ${shadowSet.has(s.id) ? 'checked' : ''}>
                    <span class="s-num">${String(s.id).padStart(2, '0')}</span>
                    <span class="s-text">${esc(s.english)}</span>
                  </label>`).join('')}
              </div>
              <div class="shadow-footer">
                <p class="shadow-hint" id="shadow-hint">${completed ? '완료된 DAY입니다. 다시 읽어도 기록은 그대로 유지됩니다.' : '브라우저 localStorage에만 저장됩니다. 로그인이나 서버 전송은 없습니다.'}</p>
                <button class="btn-text" id="uncheck-all" type="button">체크 모두 해제</button>
              </div>
            </section>

            <section class="content-section" id="quiz" aria-labelledby="quiz-title">
              <div class="section-head">
                <span class="section-num" aria-hidden="true">④</span>
                <div><h2 id="quiz-title">복습 퀴즈 3문항</h2><p>보기를 고르면 바로 채점되고 해설이 열립니다. 틀려도 괜찮아요—해설을 읽고 다시 풀어 보세요.</p></div>
              </div>
              <div class="quiz-list" id="quiz-container"></div>
              <div class="quiz-footer">
                <p class="quiz-score" id="quiz-score">0 / ${day.quiz.length} 정답 <small>아직 답하지 않은 문항이 있습니다.</small></p>
                <button class="btn btn-ghost btn-sm" id="reset-quiz" type="button">퀴즈 다시 풀기</button>
              </div>
            </section>

            <div class="closing-card"><strong>ONE MORE STEP</strong>${esc(day.closing)}</div>

            <div class="study-toolbar">
              <button class="btn btn-ghost btn-sm" id="copy-day-link-2" type="button">🔗 링크 복사</button>
              <button class="btn btn-ghost btn-sm" id="copy-blog-md-2" type="button">📝 블로그용 마크다운 복사</button>
            </div>

            <nav class="day-nav" aria-label="이전·다음 DAY">
              ${prev ? `<a class="prev" href="#/day/${prev.day}"><span class="nav-label">← PREV · DAY ${pad3(prev.day)}</span><span class="nav-title">${esc(prev.title)}</span></a>` : `<span class="day-nav-placeholder"><span class="nav-label">← PREV</span><span class="nav-title">이전 DAY가 없습니다</span></span>`}
              ${next ? `<a class="next" href="#/day/${next.day}"><span class="nav-label">NEXT · DAY ${pad3(next.day)} →</span><span class="nav-title">${esc(next.title)}</span></a>` : `<span class="day-nav-placeholder next"><span class="nav-label">NEXT →</span><span class="nav-title">다음 DAY가 없습니다</span></span>`}
            </nav>

            <!-- ===================================================== -->
            <!-- ADSENSE_SLOT_DAY_BOTTOM                               -->
            <!-- DAY 학습 글 하단, 이전/다음 링크 아래의 비침투적 자리입니다. -->
            <!-- AdSense 승인 후 아래 빈 aside 안에 광고 단위 코드를 넣으세요. -->
            <!-- ===================================================== -->
            <aside class="ad-slot" data-ad-slot="day-bottom" aria-label="광고 자리"></aside>
          </article>
        </div>
      `;

      bindDayEvents(day);
      renderQuiz(day);
      updateShadowUI(day);
    } catch (err) {
      if (token !== state.routeToken) return;
      if (String(err.message || '').includes('404')) renderNotFound();
      else renderError(err);
    }
  }

  function sentenceCard(s) {
    return `
      <article class="sentence-card" id="sentence-${s.id}">
        <div class="sentence-head">
          <div class="sentence-id">
            <span class="sentence-index">${String(s.id).padStart(2, '0')}</span>
            <span class="sentence-focus">${esc(s.focus || '')}</span>
          </div>
          <div class="tts-controls" aria-label="문장 ${s.id} 듣기">
            <button class="tts-btn" type="button" data-speak-kind="sentence" data-sentence-id="${s.id}" data-rate="0.75" aria-pressed="false" aria-label="문장 ${s.id} 느리게 듣기"><span class="tts-icon" aria-hidden="true">▶</span>0.75x</button>
            <button class="tts-btn" type="button" data-speak-kind="sentence" data-sentence-id="${s.id}" data-rate="1" aria-pressed="false" aria-label="문장 ${s.id} 보통 속도로 듣기"><span class="tts-icon" aria-hidden="true">▶</span>1.0x</button>
          </div>
        </div>
        <p class="sentence-quote">&ldquo;${esc(s.english)}&rdquo;</p>
        <div class="paraphrase"><span class="plabel">MODERN ENGLISH</span><p>${esc(s.paraphrase)}</p></div>
        <p class="sentence-korean">${esc(s.korean)}</p>
        <div class="pronunciation"><span class="plabel">발음·강세</span><span>${esc(s.pronunciation)}</span></div>
        <div class="sentence-analysis">
          <div class="analysis-block"><h4>문장 구조</h4><p>${rich(s.structure)}</p></div>
          <div class="analysis-block"><h4>핵심 문법</h4><p>${rich(s.grammar)}</p></div>
          <div class="analysis-block context-block"><h4>설교 문맥</h4><p>${rich(s.context)}</p></div>
        </div>
        <div class="application">
          <div class="alabel">응용 문장 · APPLICATION</div>
          <p class="app-en">${esc(s.application_en)}</p>
          <p class="app-ko">${esc(s.application_ko)}</p>
        </div>
      </article>`;
  }

  function vocabRow(v, index) {
    const splitAt = v.pronunciation.indexOf(' (');
    const pron = splitAt > -1 ? v.pronunciation.slice(0, splitAt) : v.pronunciation;
    const stress = splitAt > -1 ? v.pronunciation.slice(splitAt + 1) : '';
    return `
      <tr>
        <td data-label="Word · TTS">
          <div class="vocab-word">
            <strong>${esc(v.word)}</strong>
            <span class="pos">${esc(v.pos)}</span>
            <button class="tts-btn" type="button" data-speak-kind="vocab" data-vocab-index="${index}" data-rate="1" aria-pressed="false" aria-label="${esc(v.word)} 듣기"><span class="tts-icon" aria-hidden="true">▶</span>TTS</button>
          </div>
        </td>
        <td data-label="Meaning &amp; Hint">
          <div class="vocab-meaning">${esc(v.meaning)}</div>
          <div class="vocab-hint">≈ ${esc(v.hint)}</div>
        </td>
        <td data-label="Pronunciation &amp; Stress">
          <div class="vocab-pron">${esc(pron)}${stress ? `<span class="stress">${esc(stress)}</span>` : ''}</div>
        </td>
        <td data-label="Example" class="vocab-example">
          <span class="ex-en">${esc(v.example_en)}</span>
          <span class="ex-ko">${esc(v.example_ko)}</span>
        </td>
      </tr>`;
  }

  /* ---------------- day interactions ---------------- */
  function bindDayEvents(day) {
    // TTS clicks are handled once by the delegated listener bound in init().
    // Shadowing checkboxes
    app.querySelectorAll('input[data-shadow-id]').forEach((input) => {
      input.addEventListener('change', () => {
        const ids = Array.from(app.querySelectorAll('input[data-shadow-id]:checked')).map((el) => Number(el.dataset.shadowId));
        setShadowed(day.day, ids);
        updateShadowUI(day);
        if (ids.length === day.key_sentences.length && !isDayCompleted(day.day)) {
          const result = markDayComplete(day.day);
          updateShadowUI(day);
          showToast(result.wasCompleted ? 'DAY 학습을 다시 확인했습니다.' : `DAY ${pad3(day.day)} 완료! 연속 학습 ${result.progress.streak.current}일`);
        }
      });
    });

    const completeBtn = document.getElementById('complete-day-btn');
    if (completeBtn) {
      completeBtn.addEventListener('click', () => {
        const result = markDayComplete(day.day);
        updateShadowUI(day);
        if (!result.wasCompleted) showToast(`DAY ${pad3(day.day)} 완료! 연속 학습 ${result.progress.streak.current}일`);
        else showToast('이미 완료된 DAY입니다.');
      });
    }
    const uncheckAll = document.getElementById('uncheck-all');
    if (uncheckAll) {
      uncheckAll.addEventListener('click', () => {
        app.querySelectorAll('input[data-shadow-id]').forEach((el) => { el.checked = false; });
        setShadowed(day.day, []);
        updateShadowUI(day);
        showToast('섀도잉 체크를 모두 해제했습니다.');
      });
    }

    // Copy buttons
    ['copy-day-link', 'copy-day-link-2'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', () => copyDayLink(day));
    });
    ['copy-blog-md', 'copy-blog-md-2'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener('click', () => copyBlogMarkdown(day));
    });

    // Quiz event delegation
    const quiz = document.getElementById('quiz-container');
    if (quiz) {
      quiz.addEventListener('change', (event) => {
        const input = event.target.closest('input[type="radio"][data-question]');
        if (input) handleQuizAnswer(day, input);
      });
    }
    const reset = document.getElementById('reset-quiz');
    if (reset) {
      reset.addEventListener('click', () => {
        state.quizAnswers = {};
        renderQuiz(day);
      });
    }
  }

  let appClickHandlerBound = false;
  function onAppClick(event) {
    const btn = event.target.closest('button[data-speak-kind]');
    if (!btn) return;
    if (!state.currentDay) return;
    const kind = btn.dataset.speakKind;
    const rate = btn.dataset.rate || '1';
    let text = '';
    if (kind === 'sentence') {
      const id = Number(btn.dataset.sentenceId);
      const s = state.currentDay.key_sentences.find((x) => x.id === id);
      if (s) text = s.english;
    } else if (kind === 'vocab') {
      const idx = Number(btn.dataset.vocabIndex);
      const v = state.currentDay.vocabulary[idx];
      if (v) text = `${v.word}. ${v.example_en}`;
    }
    if (text) speakText(text, rate, btn);
  }
  // Bind the delegated TTS listener once per page load.
  function ensureAppClickBinding() {
    if (appClickHandlerBound) return;
    appClickHandlerBound = true;
    app.addEventListener('click', onAppClick);
  }

  function updateShadowUI(day) {
    const inputs = Array.from(app.querySelectorAll('input[data-shadow-id]'));
    const checked = inputs.filter((el) => el.checked).length;
    const total = day.key_sentences.length;
    const pct = total ? Math.round((checked / total) * 100) : 0;
    const count = document.getElementById('shadow-count');
    const fill = document.getElementById('shadow-fill');
    const bar = document.getElementById('shadow-progressbar');
    const hint = document.getElementById('shadow-hint');
    const completeBtn = document.getElementById('complete-day-btn');
    const completed = isDayCompleted(day.day);
    if (count) count.textContent = `${checked} / ${total}`;
    if (fill) fill.style.width = `${pct}%`;
    if (bar) bar.setAttribute('aria-valuenow', String(checked));
    if (completeBtn) {
      completeBtn.disabled = completed;
      completeBtn.textContent = completed ? '✓ 오늘 학습 완료' : '오늘 학습 완료로 표시';
    }
    if (hint) {
      if (completed) hint.textContent = '완료된 DAY입니다. 다시 읽어도 기록은 그대로 유지됩니다.';
      else if (checked > 0) hint.textContent = '좋아요. 체크한 만큼 오늘의 학습이 기록됩니다.';
      else hint.textContent = '브라우저 localStorage에만 저장됩니다. 로그인이나 서버 전송은 없습니다.';
    }
    const progress = getProgress();
    const note = document.querySelector('.study-toolbar .toolbar-note');
    if (note && completed) note.textContent = '✓ 이 DAY는 학습 완료로 기록되어 있습니다.';
  }

  /* ---------------- quiz ---------------- */
  function renderQuiz(day) {
    const container = document.getElementById('quiz-container');
    if (!container) return;
    state.quizAnswers = {};
    container.innerHTML = day.quiz.map((q, qi) => `
      <fieldset class="quiz-question" data-question-index="${qi}">
        <legend><span class="quiz-qnum">${qi + 1}</span><span>${rich(q.question)}</span></legend>
        <div class="quiz-options">
          ${q.options.map((opt, oi) => `
            <label class="quiz-option" for="quiz-${qi}-${oi}">
              <input type="radio" id="quiz-${qi}-${oi}" name="quiz-${qi}" value="${oi}" data-question="${qi}">
              <span class="opt-letter">${String.fromCharCode(65 + oi)}</span>
              <span>${rich(opt)}</span>
            </label>`).join('')}
        </div>
        <p class="quiz-explanation" id="quiz-explanation-${qi}"><strong>해설</strong> · ${rich(q.explanation)}</p>
      </fieldset>
    `).join('');
    updateQuizScore(day);
  }
  function handleQuizAnswer(day, input) {
    const fieldset = input.closest('.quiz-question');
    if (!fieldset) return;
    const qi = Number(input.dataset.question);
    const q = day.quiz[qi];
    const selected = Number(input.value);
    const isCorrect = selected === q.answer;
    state.quizAnswers[qi] = isCorrect;

    fieldset.querySelectorAll('input[type="radio"]').forEach((radio) => { radio.disabled = true; });
    fieldset.querySelectorAll('.quiz-option').forEach((label) => label.classList.remove('correct', 'wrong'));
    const labels = fieldset.querySelectorAll('.quiz-option');
    if (labels[q.answer]) labels[q.answer].classList.add('correct');
    if (!isCorrect && labels[selected]) labels[selected].classList.add('wrong');
    const exp = document.getElementById(`quiz-explanation-${qi}`);
    if (exp) exp.classList.add('show');
    updateQuizScore(day);
  }
  function updateQuizScore(day) {
    const scoreEl = document.getElementById('quiz-score');
    if (!scoreEl) return;
    const answered = Object.keys(state.quizAnswers).length;
    const correct = Object.keys(state.quizAnswers).filter((k) => state.quizAnswers[k]).length;
    const done = answered === day.quiz.length;
    scoreEl.innerHTML = `${correct} / ${day.quiz.length} 정답 <small>${done ? (correct === day.quiz.length ? '모두 맞혔습니다! 오늘의 문장을 잘 익혔어요.' : '해설을 다시 읽고 한 번 더 풀어 보세요.') : '아직 답하지 않은 문항이 있습니다.'}</small>`;
  }

  /* ---------------- copy helpers ---------------- */
  async function copyText(text, successMessage) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(successMessage);
    } catch (e) {
      showToast('복사에 실패했습니다. 브라우저 권한을 확인해 주세요.');
    }
  }
  function dayUrl(day) {
    const url = new URL(location.href);
    url.hash = `#/day/${day.day}`;
    url.search = '';
    return url.toString();
  }
  function copyDayLink(day) {
    copyText(dayUrl(day), `DAY ${pad3(day.day)} 링크를 복사했습니다.`);
  }
  function copyBlogMarkdown(day) {
    copyText(buildBlogMarkdown(day), '블로그용 마크다운을 복사했습니다.');
  }
  function buildBlogMarkdown(day) {
    const lines = [];
    lines.push(`# ${day.title}`);
    lines.push('');
    lines.push(`> **DAY ${pad3(day.day)}** · ${day.preacher.name_ko} (${day.preacher.name}, ${day.preacher.dates}) · ${day.sermon.title_ko}`);
    lines.push(`> ${day.sermon.preached_label} · ${day.verse.reference_ko} (${day.verse.translation}) · ${day.difficulty.label} · ${day.difficulty.study_minutes}분`);
    lines.push('> 원문·성경: Public Domain / 한국어 번역·해설 fresh 작성');
    lines.push('');
    lines.push('## 0. 오늘의 말씀');
    lines.push('');
    lines.push(`**${day.verse.reference} (${day.verse.translation}, Public Domain)**`);
    lines.push(`> ${day.verse.english}`);
    lines.push('');
    lines.push(`${day.verse.korean}`);
    lines.push('');
    lines.push(`**한 줄 묵상** · ${day.verse.reflection}`);
    lines.push('');
    lines.push('## ① 오늘의 설교 핵심 문장 10개');
    lines.push('');
    day.key_sentences.forEach((s) => {
      lines.push(`### ${s.id}. ${s.english}`);
      lines.push('');
      lines.push(`- **현대어 요약**: ${s.paraphrase}`);
      lines.push(`- **발음·강세**: ${s.pronunciation}`);
      lines.push(`- **한국어 번역**: ${s.korean}`);
      lines.push(`- **문장 구조**: ${s.structure.replace(/`/g, '')}`);
      lines.push(`- **핵심 문법**: ${s.grammar.replace(/`/g, '')}`);
      lines.push(`- **설교 문맥**: ${s.context}`);
      lines.push(`- **응용 문장**: ${s.application_en}`);
      lines.push(`  ${s.application_ko}`);
      lines.push('');
    });
    lines.push('## ② 오늘의 핵심 단어 10개');
    lines.push('');
    lines.push('| 단어 | 품사 | 발음·강세 | 문맥 뜻 | 영어 힌트 | 예문 |');
    lines.push('|---|---|---|---|---|---|');
    day.vocabulary.forEach((v) => {
      lines.push(`| ${v.word} | ${v.pos} | ${v.pronunciation} | ${v.meaning} | ${v.hint} | ${v.example_en} / ${v.example_ko} |`);
    });
    lines.push('');
    lines.push('## ③ 섀도잉 체크리스트');
    lines.push('');
    day.key_sentences.forEach((s) => lines.push(`- [ ] ${s.id}. ${s.english}`));
    lines.push('');
    lines.push('## ④ 복습 퀴즈 3문항');
    lines.push('');
    day.quiz.forEach((q, i) => {
      lines.push(`**Q${i + 1}. ${q.question}**`);
      lines.push('');
      q.options.forEach((opt, oi) => lines.push(`- ${String.fromCharCode(65 + oi)}) ${opt}`));
      lines.push('');
      lines.push(`정답: ${String.fromCharCode(65 + q.answer)} — ${q.explanation}`);
      lines.push('');
    });
    lines.push(`**오늘의 한 걸음** · ${day.closing}`);
    lines.push('');
    lines.push(`원문 출처: ${day.sermon.source_label} — ${day.sermon.source_url}`);
    lines.push(`공개 도메인 근거: ${day.public_domain.basis}`);
    lines.push('');
    return lines.join('\n');
  }

  /* ---------------- fallback views ---------------- */
  function renderNotFound() {
    setMeta('DAY를 찾을 수 없습니다 — Todays Christian English', '요청한 DAY가 아직 없거나 주소가 올바르지 않습니다.');
    app.innerHTML = `
      <div class="page-shell">
        <div class="page-intro">
          <p class="eyebrow">Not found</p>
          <h1>아직 없는 DAY입니다</h1>
          <p>주소를 확인하거나 아카이브로 돌아가세요. 새 DAY가 추가되면 이 페이지에 자동으로 나타납니다.</p>
          <div class="hero-actions" style="margin-top:20px"><a class="btn btn-primary" href="#/">아카이브로 돌아가기</a></div>
        </div>
      </div>`;
  }
  function renderError(err) {
    console.error(err);
    setMeta('불러오기 오류 — Todays Christian English', '데이터를 불러오지 못했습니다.');
    app.innerHTML = `
      <div class="page-shell">
        <div class="page-intro">
          <p class="eyebrow">Load error</p>
          <h1>학습 자료를 불러오지 못했습니다</h1>
          <p>네트워크 연결이나 파일 경로를 확인한 뒤 다시 시도해 주세요. <span class="muted">(${esc(err?.message || '알 수 없는 오류')})</span></p>
          <div class="hero-actions" style="margin-top:20px"><button class="btn btn-primary" type="button" id="retry-load">다시 시도</button><a class="btn btn-ghost" href="#/">아카이브</a></div>
        </div>
      </div>`;
    const btn = document.getElementById('retry-load');
    if (btn) btn.addEventListener('click', () => route());
  }

  /* ---------------- init ---------------- */
  async function init() {
    initTheme();
    ensureAppClickBinding();
    document.getElementById('footer-year').textContent = String(new Date().getFullYear());

    // Support ?day=1 alias in addition to #/day/1.
    const params = new URLSearchParams(location.search);
    const queryDay = params.get('day');
    if (queryDay && /^\d+$/.test(queryDay) && !location.hash) {
      history.replaceState(null, '', `${location.pathname}#/day/${queryDay}`);
    }

    try {
      const [index, preachers] = await Promise.all([
        fetchJson('data/index.json'),
        fetchJson('data/preachers.json'),
      ]);
      state.index = index;
      state.preachers = preachers;
    } catch (err) {
      renderError(err);
      return;
    }

    window.addEventListener('hashchange', route);
    // If the user edits ?day=... while already on the page, handle it once.
    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
