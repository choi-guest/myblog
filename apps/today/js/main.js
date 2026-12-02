// 초이의 아름다운글 · 오늘
// 블로그의 posts/beautiful-writing.md에 적힌 날짜별 글을 읽어, 글 머리말의 background를 배경으로 쓴다.
// 새 글(posts/beautiful-YYYY-MM-DD.md)을 올리고 목록에 한 줄 추가하면 앱도 그날 저절로 바뀐다.

const BASE = '../../';
const MAX_DAYS = 14;
const BG_ALLOWED = /^https:\/\/(upload|commons)\.wikimedia\.org\/[^\s"'()\\]+$/;
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
const DEPTH = 9;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const app = $('[data-app]');

const state = { days: [], dayIdx: 0, qIdx: 0, view: 'today', fx: 0.3, fy: 0.2, active: false, phase: 0 };

// ---------- 글 읽기 ----------
const clean = (s) => String(s || '')
  .replace(/\*\*(.+?)\*\*/g, '$1')
  .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
  .trim();

function parsePost(raw, slug) {
  const text = raw.replace(/\r\n/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const sub = (sec, name) => clean((sec.match(new RegExp(`### ${name}\\n([\\s\\S]*?)(?=\\n###|\\n---|$)`)) || [])[1]);

  const quotes = m[2].split(/^## /m).slice(1).map((sec) => {
    const lines = sec.split('\n');
    const title = clean(lines[0].replace(/^\d+\.\s*/, ''));
    const q = lines.filter((l) => l.startsWith('>')).map((l) => l.replace(/^>\s?/, '').trim()).filter(Boolean);
    const main = q.find((l) => !/^\(.*\)$/.test(l)) || '';
    const origLine = q.find((l) => /^\(.*\)$/.test(l)) || lines.find((l) => l.startsWith('(원문:')) || '';
    const orig = origLine.replace(/^\((원문:\s*)?/, '').replace(/\)$/, '');
    const by = (lines.find((l) => l.startsWith('—')) || '').replace(/^—\s*/, '');
    const comma = by.indexOf(',');
    return {
      title,
      text: clean(main).split(' / ').join('\n'),
      orig: clean(orig),
      author: clean(comma > 0 ? by.slice(0, comma) : by),
      work: clean(comma > 0 ? by.slice(comma + 1).replace(/\s*중에서$/, '') : ''),
      who: sub(sec, '누가 썼나'),
      meaning: sub(sec, '어떤 뜻인가'),
      take: sub(sec, '오늘 마음에 담기'),
    };
  }).filter((q) => q.text);

  if (!quotes.length) return null;
  const date = String(fm.date || slug.slice(-10));
  return { slug, date, bg: fm.background, credit: fm.background_credit, source: fm.background_source, quotes };
}

async function loadDays() {
  const index = await fetch(`${BASE}posts/beautiful-writing.md`, { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(`beautiful-writing.md (HTTP ${r.status})`);
    return r.text();
  });
  const slugs = [...new Set([...index.matchAll(/slug=(beautiful-\d{4}-\d{2}-\d{2})/g)].map((x) => x[1]))]
    .sort().reverse().slice(0, MAX_DAYS);

  let fallback = null;
  const getFallback = async () => {
    if (fallback) return fallback;
    try { fallback = await fetch(`${BASE}posts/background.json`, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})); }
    catch { fallback = {}; }
    return fallback;
  };

  const days = await Promise.all(slugs.map(async (slug) => {
    try {
      const res = await fetch(`${BASE}posts/${slug}.md`, { cache: 'no-cache' });
      if (!res.ok) return null;
      const day = parsePost(await res.text(), slug);
      if (day && !BG_ALLOWED.test(String(day.bg || ''))) {
        const fb = await getFallback();
        Object.assign(day, { bg: fb.url, credit: fb.credit, source: fb.source });
      }
      return day;
    } catch { return null; }
  }));
  return days.filter(Boolean);
}

// ---------- 날짜 ----------
const todayStr = () => {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
};
const dowOf = (d) => { const [y, m, dd] = d.split('-').map(Number); return DOW[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]; };
const dotDate = (d) => `${d.replace(/-/g, '. ')}.`;

// ---------- 화면 ----------
let toastT;
function toast(msg) {
  const el = $('[data-toast]');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('show'), 1800);
}

function bgUrl(url) { return BG_ALLOWED.test(String(url || '')) ? `url("${url}")` : 'none'; }

function show(view) {
  state.view = view;
  $$('[data-view]').forEach((v) => v.classList.toggle('is-active', v.dataset.view === view));
  $$('[data-tab]').forEach((t) => t.classList.toggle('is-on', t.dataset.tab === view || (view === 'post' && t.dataset.tab === 'today')));
  if (view === 'post') $('[data-view="post"]').scrollTop = 0;
}

function buildStatic() {
  const stack = $('[data-bg-stack]');
  stack.replaceChildren(...state.days.map((d) => {
    const layer = document.createElement('div');
    layer.className = 'bg-layer photo';
    layer.style.backgroundImage = bgUrl(d.bg);
    return layer;
  }));

  const today = todayStr();
  $('[data-strip]').replaceChildren(...state.days.map((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'day';
    b.innerHTML = `<b>${d.date.slice(8)}</b><small>${dowOf(d.date)}${d.date === today ? ' · 오늘' : '요일'}</small>`;
    b.addEventListener('click', () => setDay(i));
    return b;
  }));

  $('[data-archive]').replaceChildren(...state.days.map((d, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tile';
    b.innerHTML = `<span class="photo"></span><span class="scrim"></span>
      <span class="tile-text"><span class="tile-num"></span><span class="tile-meta"><small></small><b></b></span></span>`;
    b.querySelector('.photo').style.backgroundImage = bgUrl(d.bg);
    b.querySelector('.tile-num').textContent = d.date.slice(8);
    b.querySelector('small').textContent = `${dotDate(d.date)} (${dowOf(d.date)})`;
    b.querySelector('b').textContent = d.quotes.map((q) => q.author).join(' · ');
    b.addEventListener('click', () => { setDay(i); show('today'); });
    return b;
  }));
}

function render() {
  const day = state.days[state.dayIdx];
  if (!day) return;
  const q = day.quotes[state.qIdx] || day.quotes[0];
  const other = day.quotes[(state.qIdx + 1) % day.quotes.length];
  const total = day.quotes.length;
  const label = `${dotDate(day.date)} (${dowOf(day.date)})`;

  $$('.bg-layer').forEach((l, i) => l.classList.toggle('on', i === state.dayIdx));
  $$('.day').forEach((d, i) => d.classList.toggle('on', i === state.dayIdx));
  $$('.tile').forEach((t, i) => t.classList.toggle('on', i === state.dayIdx));
  const strip = $('[data-strip]'), on = $('.day.on');
  if (on) strip.scrollLeft = Math.max(0, on.offsetLeft - strip.clientWidth / 2 + on.clientWidth / 2);

  $('[data-date]').textContent = label;
  $('[data-qnum]').textContent = `오늘의 글 ${state.qIdx + 1} / ${total}`;
  $('[data-is-today]').hidden = day.date !== todayStr();
  const quoteEl = $('[data-quote]');
  quoteEl.textContent = q.text;
  quoteEl.classList.toggle('is-long', q.text.length > 26);
  $('[data-author]').textContent = `— ${q.author}`;
  $('[data-work]').textContent = q.work;
  $$('[data-toggle-quote]').forEach((b) => { b.hidden = total < 2; });
  $('.today-actions [data-toggle-quote]').textContent = `다음 구절 ${(state.qIdx + 1) % total + 1}`;

  const credit = $('[data-credit]');
  credit.textContent = day.credit || '';
  if (BG_ALLOWED.test(String(day.source || ''))) credit.href = day.source; else credit.removeAttribute('href');

  $('[data-post-bg]').className = 'post-hero-img photo';
  $('[data-post-bg]').style.backgroundImage = bgUrl(day.bg);
  $('[data-post-kicker]').textContent = `${label} · ${state.qIdx + 1}번째 글`;
  $('[data-post-title]').textContent = q.title;
  $('[data-post-quote]').textContent = q.text;
  $('[data-post-by]').textContent = `— ${q.author}${q.work ? `, ${q.work}` : ''}`;
  $('[data-post-orig]').textContent = q.orig;
  $('[data-post-who]').textContent = q.who;
  $('[data-post-meaning]').textContent = q.meaning;
  $('[data-post-take]').textContent = q.take;
  $('[data-other-num]').textContent = `${(state.qIdx + 1) % total + 1}번째 글`;
  $('[data-other-title]').textContent = other.title;
  $('[data-post-link]').href = `${BASE}post.html?slug=${encodeURIComponent(day.slug)}`;
  $('[data-post-credit]').textContent = day.credit || '';
  $('.post-title').style.textShadow = extrude(0.6, 0.8, 4);
}

function setDay(i) {
  if (i < 0) return toast('가장 최근 글이에요');
  if (i >= state.days.length) return toast('더 지난 글은 아직 없어요');
  state.dayIdx = i;
  state.qIdx = 0;
  render();
}

// ---------- 입체 글자 ----------
// 빛(손가락)의 반대쪽으로 글자 두께를 쌓는다. 앞쪽은 빨강, 깊은 쪽은 짙은 빨강, 끝에 그림자.
function extrude(ex, ey, depth) {
  const layers = [];
  for (let i = 1; i <= depth; i++) {
    layers.push(`${(ex * i).toFixed(2)}px ${(ey * i).toFixed(2)}px 0 ${i < depth * 0.6 ? 'var(--accent-600)' : 'var(--accent-800)'}`);
  }
  layers.push(`${(ex * depth * 1.4).toFixed(1)}px ${(ey * depth * 1.4 + 4).toFixed(1)}px ${depth * 1.5}px rgba(20,18,17,.55)`);
  return layers.join(', ');
}

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame() {
  if (state.view === 'today') {
    let { fx, fy } = state;
    if (!state.active) {
      if (!reduceMotion) state.phase += 0.02;
      fx = 0.3 + Math.sin(state.phase) * 0.12;
      fy = 0.22 + Math.cos(state.phase * 0.8) * 0.08;
    }
    const dx = 0.5 - fx, dy = 0.62 - fy;
    const len = Math.hypot(dx, dy) || 1;
    $('[data-quote]').style.textShadow = extrude(dx / len * 0.85, dy / len * 0.85, DEPTH);
    $('[data-tilt]').style.transform = `rotateY(${((fx - 0.5) * 18).toFixed(2)}deg) rotateX(${((0.5 - fy) * 12).toFixed(2)}deg)`;
    $('[data-bg-stack]').style.transform = `translate(${((0.5 - fx) * 16).toFixed(1)}px, ${((0.5 - fy) * 16).toFixed(1)}px) scale(1.04)`;
  }
  requestAnimationFrame(frame);
}

function bindGestures() {
  const view = $('[data-view="today"]');
  let downX = null, downY = null;
  const point = (e) => {
    const r = view.getBoundingClientRect();
    state.fx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    state.fy = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  };
  view.addEventListener('pointermove', (e) => { state.active = true; point(e); });
  view.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; state.active = true; point(e); });
  view.addEventListener('pointerleave', () => { state.active = false; downX = null; });
  view.addEventListener('pointercancel', () => { state.active = false; downX = null; });
  view.addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'mouse') state.active = false;
    if (downX == null) return;
    const dx = e.clientX - downX, dy = e.clientY - downY;
    downX = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) && !e.target.closest('button, a')) setDay(state.dayIdx + (dx < 0 ? 1 : -1));
  });
}

function bindUi() {
  $$('[data-tab]').forEach((t) => t.addEventListener('click', () => show(t.dataset.tab)));
  $('[data-open-post]').addEventListener('click', () => show('post'));
  $('[data-back]').addEventListener('click', () => show('today'));
  $$('[data-toggle-quote]').forEach((b) => b.addEventListener('click', () => {
    const total = state.days[state.dayIdx]?.quotes.length || 1;
    state.qIdx = (state.qIdx + 1) % total;
    render();
    if (state.view === 'post') $('[data-view="post"]').scrollTop = 0;
  }));
  const colorBtn = $('[data-color-toggle]');
  const applyColor = (on) => { app.classList.toggle('is-color', on); colorBtn.setAttribute('aria-pressed', String(on)); };
  try { applyColor(localStorage.getItem('today-color') === '1'); } catch {}
  colorBtn.addEventListener('click', () => {
    const on = !app.classList.contains('is-color');
    applyColor(on);
    try { localStorage.setItem('today-color', on ? '1' : '0'); } catch {}
  });
  document.addEventListener('keydown', (e) => {
    if (state.view !== 'today') return;
    if (e.key === 'ArrowLeft') setDay(state.dayIdx - 1);
    if (e.key === 'ArrowRight') setDay(state.dayIdx + 1);
  });
}

// ---------- 시작 ----------
bindUi();
bindGestures();
try {
  state.days = await loadDays();
  if (!state.days.length) throw new Error('글이 없습니다');
  const t = state.days.findIndex((d) => d.date === todayStr());
  state.dayIdx = t >= 0 ? t : 0;
  buildStatic();
  render();
  requestAnimationFrame(frame);
} catch (err) {
  console.error(err);
  $('[data-quote]').textContent = '글을 불러오지 못했어요.';
  if (location.protocol === 'file:') toast('python -m http.server 8000 으로 열어 주세요');
}
