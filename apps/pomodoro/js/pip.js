// 항상 위 창(Document Picture-in-Picture).
// 상태는 메인 페이지의 타이머 한 곳에만 있고, 이 창은 받은 화면 정보(view)를 그리기만 한다.

export const FONT_URL = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

let pipWin = null;
let opening = false; // 창을 여는 중(빠른 두 번 클릭 방지)
let intervalId = null;
let els = null;
let last = {};

function isTop() {
  try {
    return window.top === window;
  } catch {
    return false;
  }
}

// 'ok' | 'iframe' | 'unsupported'
export function supportStatus() {
  if (!isTop()) return 'iframe';
  if (!('documentPictureInPicture' in window) || !window.isSecureContext) return 'unsupported';
  return 'ok';
}

export function isOpen() {
  return pipWin !== null;
}

function addLink(doc, attrs) {
  const link = doc.createElement('link');
  Object.keys(attrs).forEach((k) => link.setAttribute(k, attrs[k]));
  doc.head.appendChild(link);
}

function button(doc, cls, icon, label, onClick) {
  const b = doc.createElement('button');
  b.type = 'button';
  b.className = 'pip-btn ' + cls;
  b.setAttribute('aria-label', label);
  const span = doc.createElement('span');
  span.setAttribute('aria-hidden', 'true');
  span.textContent = icon;
  b.appendChild(span);
  b.addEventListener('click', onClick);
  return b;
}

function cleanup(onClose) {
  if (pipWin && intervalId !== null) {
    try {
      pipWin.clearInterval(intervalId);
    } catch {
      // 창이 이미 사라짐
    }
  }
  intervalId = null;
  pipWin = null;
  els = null;
  last = {};
  if (onClose) onClose();
}

// 반드시 클릭 처리기 안에서 부른다.
export async function open({ theme, onToggle, onSkip, onTick, onClose, view }) {
  if (pipWin) return true;
  if (opening) return false;
  if (supportStatus() !== 'ok') return false;
  let win;
  opening = true;
  try {
    win = await window.documentPictureInPicture.requestWindow({ width: 260, height: 180 });
  } finally {
    opening = false;
  }
  pipWin = win;
  const doc = win.document;

  doc.documentElement.setAttribute('lang', 'ko');
  setTheme(theme);

  const meta = doc.createElement('meta');
  meta.setAttribute('charset', 'utf-8');
  doc.head.appendChild(meta);
  const title = doc.createElement('title');
  title.textContent = '포모도로 타이머';
  doc.head.appendChild(title);
  addLink(doc, { rel: 'preconnect', href: 'https://cdn.jsdelivr.net', crossorigin: '' });
  addLink(doc, { rel: 'stylesheet', href: FONT_URL, crossorigin: '' });
  addLink(doc, { rel: 'stylesheet', href: new URL('style.css', location.href).href });

  doc.body.className = 'pip';

  const wrap = doc.createElement('div');
  wrap.className = 'pip-wrap';

  const badge = doc.createElement('p');
  badge.className = 'badge';
  const badgeIcon = doc.createElement('span');
  badgeIcon.setAttribute('aria-hidden', 'true');
  const badgeText = doc.createElement('span');
  badge.append(badgeIcon, ' ', badgeText);

  const time = doc.createElement('div');
  time.className = 'pip-time';
  time.setAttribute('role', 'timer');
  time.setAttribute('aria-live', 'off');

  const bar = doc.createElement('div');
  bar.className = 'pip-bar';
  bar.setAttribute('aria-hidden', 'true');
  const fill = doc.createElement('div');
  fill.className = 'pip-bar-fill';
  bar.appendChild(fill);

  const row = doc.createElement('div');
  row.className = 'pip-controls';
  const toggle = button(doc, 'btn-primary', '▶', '시작', () => onToggle());
  const skipBtn = button(doc, 'btn-secondary', '⏭', '건너뛰기', () => onSkip());
  row.append(toggle, skipBtn);

  wrap.append(badge, time, bar, row);
  doc.body.appendChild(wrap);

  els = { badge, badgeIcon, badgeText, time, fill, toggle, toggleIcon: toggle.firstChild };

  doc.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code !== 'Space' && e.key !== ' ') return;
    const t = e.target;
    if (t && t.closest && t.closest('button, input, select, textarea, a, [contenteditable]')) return;
    e.preventDefault();
    onToggle();
  });

  win.addEventListener('pagehide', () => cleanup(onClose), { once: true });
  intervalId = win.setInterval(() => onTick(), 250);

  if (view) update(view);
  return true;
}

export function close() {
  if (pipWin) pipWin.close();
}

export function setTheme(theme) {
  if (!pipWin) return;
  const root = pipWin.document.documentElement;
  if (theme === 'light' || theme === 'dark') {
    root.setAttribute('data-theme', theme);
  } else {
    root.removeAttribute('data-theme');
  }
}

// view: { phase, phaseIcon, phaseLabel, time, timeLabel, progress, running }
export function update(view) {
  if (!els) return;
  if (last.phase !== view.phase) {
    els.badge.setAttribute('data-phase', view.phase === 'focus' ? 'focus' : 'break');
    els.badgeIcon.textContent = view.phaseIcon;
    els.badgeText.textContent = view.phaseLabel;
  }
  if (last.time !== view.time) els.time.textContent = view.time;
  if (last.timeLong !== view.timeLong) els.time.classList.toggle('time-long', Boolean(view.timeLong));
  if (last.timeLabel !== view.timeLabel) els.time.setAttribute('aria-label', view.timeLabel);
  if (last.progress !== view.progress) {
    els.fill.style.width = (Math.max(0, Math.min(1, view.progress)) * 100).toFixed(2) + '%';
  }
  if (last.running !== view.running) {
    els.toggleIcon.textContent = view.running ? '⏸' : '▶';
    els.toggle.setAttribute('aria-label', view.running ? '일시정지' : '시작');
  }
  last = { ...view };
}
