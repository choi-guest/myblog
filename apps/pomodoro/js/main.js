// 진입점: 모듈을 연결하고 화면을 그리며 이벤트·단축키·저장을 처리한다.

import {
  createTimer, breakMinutes, breakBaseOf, formatMMSS, formatKorean,
  todayCount, addCompletion, FOCUS_OPTIONS, FOCUS_MIN, FOCUS_MAX, MINUTE_MS
} from './timer.js';
import * as storage from './storage.js';
import * as sound from './sound.js';
import * as notify from './notify.js';
import * as pip from './pip.js';
import { initInstall, initIosHint, isIOS, isStandalone } from './install.js';

const RING_C = 2 * Math.PI * 52;

const PHASE_INFO = Object.freeze({
  focus: Object.freeze({ icon: '●', label: '집중', kind: 'focus' }),
  short: Object.freeze({ icon: '☕', label: '짧은 휴식', kind: 'break' }),
  long: Object.freeze({ icon: '🌿', label: '긴 휴식', kind: 'break' })
});

const STATUS_TEXT = Object.freeze({ idle: '대기 중', running: '진행 중', paused: '일시정지' });

const $ = (id) => document.getElementById(id);
const el = {
  settingsBtn: $('settings-btn'),
  badge: $('phase-badge'),
  phaseIcon: $('phase-icon'),
  phaseText: $('phase-text'),
  cycle: $('cycle-text'),
  ring: $('ring-progress'),
  time: $('time'),
  status: $('status-text'),
  notice: $('notice'),
  toggle: $('toggle-btn'),
  toggleIcon: $('toggle-icon'),
  toggleText: $('toggle-text'),
  reset: $('reset-btn'),
  skip: $('skip-btn'),
  focusRadios: Array.from(document.querySelectorAll('input[name="focus"]')),
  customRadio: $('focus-custom'),
  customLabel: $('custom-label'),
  customPanel: $('custom-panel'),
  customInput: $('custom-input'),
  customApply: $('custom-apply'),
  customError: $('custom-error'),
  breakSummary: $('break-summary'),
  pending: $('pending-note'),
  todayText: $('today-text'),
  todayDots: $('today-dots'),
  pipBtn: $('pip-btn'),
  pipText: $('pip-text'),
  pipNote: $('pip-note'),
  pipNoteText: $('pip-note-text'),
  pipNewWin: $('pip-newwin'),
  installBtn: $('install-btn'),
  iosHint: $('ios-hint'),
  iosHintClose: $('ios-hint-close'),
  live: $('live'),
  dialog: $('settings-dialog'),
  form: $('settings-form'),
  breakModeRadios: Array.from(document.querySelectorAll('input[name="breakMode"]')),
  shortInput: $('short-input'),
  longInput: $('long-input'),
  intervalInput: $('interval-input'),
  shortError: $('short-error'),
  longError: $('long-error'),
  intervalError: $('interval-error'),
  autoStartInput: $('autostart-input'),
  wakeField: $('wakelock-field'),
  wakeInput: $('wakelock-input'),
  soundInput: $('sound-input'),
  volumeInput: $('volume-input'),
  previewSoundBtn: $('preview-sound-btn'),
  notifyInput: $('notify-input'),
  notifyNote: $('notify-note'),
  themeInput: $('theme-input'),
  restartBtn: $('restart-cycle-btn'),
  cancelBtn: $('cancel-btn')
};

const now = () => Date.now();

let settings = storage.loadSettings();
let today = storage.loadToday();
let theme = storage.loadTheme();
const timer = createTimer({ now, settings, state: storage.loadState() });
settings = timer.getSettings();

const shown = {}; // 마지막으로 그린 값(바뀔 때만 다시 그림)
let customOpen = false; // [기타] 입력 칸이 열려 있는지

// ---------- 화면 정보 ----------

function buildView() {
  const st = timer.getState();
  const rem = timer.remaining();
  const info = PHASE_INFO[st.phase];
  return {
    phase: st.phase,
    phaseIcon: info.icon,
    phaseLabel: info.label,
    status: st.status,
    running: st.status === 'running',
    time: formatMMSS(rem),
    timeLong: formatMMSS(rem).length > 5, // 100분 이상
    timeLabel: info.label + ' 남은 시간 ' + formatKorean(rem),
    progress: st.durationMs > 0 ? rem / st.durationMs : 0,
    cycle: st.cycleCount,
    pendingFocus: st.pendingFocus
  };
}

function setText(node, key, value) {
  if (shown[key] === value) return;
  shown[key] = value;
  node.textContent = value;
}

// 매 tick마다 부른다. 바뀐 부분만 다시 그린다.
function render() {
  const v = buildView();
  const st = timer.getState();

  if (shown.phase !== v.phase) {
    shown.phase = v.phase;
    el.badge.setAttribute('data-phase', PHASE_INFO[v.phase].kind);
    el.phaseIcon.textContent = v.phaseIcon;
    el.phaseText.textContent = v.phaseLabel;
  }
  setText(el.cycle, 'cycle', '이번 주기 ' + v.cycle + '/' + settings.interval);

  // 진행 링(장식)
  const offset = (RING_C * (1 - Math.max(0, Math.min(1, v.progress)))).toFixed(2);
  if (shown.offset !== offset) {
    shown.offset = offset;
    el.ring.style.strokeDasharray = RING_C.toFixed(2);
    el.ring.style.strokeDashoffset = offset;
  }

  // 시간과 탭 제목은 보이는 초가 바뀔 때만
  if (shown.time !== v.time || shown.titleStatus !== v.status) {
    setText(el.time, 'time', v.time);
    el.time.classList.toggle('time-long', v.timeLong);
    shown.titleStatus = v.status;
    let title = '포모도로 타이머';
    if (v.status === 'running') title = v.time + ' ' + v.phaseLabel + ' · 포모도로';
    else if (v.status === 'paused') title = '⏸ ' + v.time + ' ' + v.phaseLabel + ' · 포모도로';
    document.title = title;
  }

  setText(el.status, 'status', STATUS_TEXT[v.status]);

  setText(el.toggleIcon, 'toggleIcon', v.running ? '⏸' : '▶');
  setText(el.toggleText, 'toggleText', v.running ? '일시정지' : (v.status === 'paused' ? '재개' : '시작'));

  // 집중 시간 선택(네 버튼에 없는 값이면 [기타])
  const isCustomFocus = !FOCUS_OPTIONS.includes(settings.focus);
  const customChecked = customOpen || isCustomFocus;
  el.focusRadios.forEach((r) => {
    const checked = r.value === 'custom' ? customChecked : (!customChecked && Number(r.value) === settings.focus);
    if (r.checked !== checked) r.checked = checked;
  });
  setText(el.customLabel, 'customLabel', isCustomFocus ? '기타 ' + settings.focus + '분' : '기타');
  // 휴식 요약은 지금 단계 기준(집중 중이면 지금 집중, 휴식 중이면 방금 끝난 집중)
  const b = breakMinutes(settings, breakBaseOf(st, settings));
  setText(el.breakSummary, 'summary', '휴식: 짧은 ' + b.short + '분 · 긴 ' + b.long + '분');
  let pendingText = '';
  if (st.pendingFocus !== null) {
    const nb = breakMinutes(settings, st.pendingFocus);
    pendingText = '다음 집중부터 ' + st.pendingFocus + '분 (휴식 ' + nb.short + '/' + nb.long + ')';
  }
  if (shown.pending !== pendingText) {
    shown.pending = pendingText;
    el.pending.textContent = pendingText;
    el.pending.hidden = pendingText === '';
  }

  // 오늘 기록(자정이 지나면 0)
  const count = todayCount(today, now());
  if (shown.today !== count) {
    shown.today = count;
    el.todayText.textContent = '오늘 완료한 집중 ' + count + '회';
    el.todayDots.textContent = count > 0 && count <= 10 ? '●'.repeat(count) : '';
  }

  pip.update(v);
}

function updateTimerLabel() {
  const v = buildView();
  el.time.setAttribute('aria-label', v.timeLabel);
}

// ---------- 알림 영역 ----------

let liveTimer = null;
function announce(text) {
  el.live.textContent = '';
  if (liveTimer !== null) clearTimeout(liveTimer);
  liveTimer = setTimeout(() => {
    el.live.textContent = text;
    liveTimer = null;
  }, 60);
}

function showNotice(text) {
  el.notice.textContent = text;
  el.notice.hidden = text === '';
}

// ---------- 소리 예약 ----------

function soundKind(phase) {
  return phase === 'focus' ? 'focus' : 'break';
}

function rescheduleSound() {
  sound.cancel();
  const st = timer.getState();
  if (!settings.sound || st.status !== 'running') return;
  sound.schedule(() => timer.remaining() / 1000, soundKind(st.phase), settings.volume);
}

// ---------- 화면 켜두기(Wake Lock) ----------

const wakeSupported = 'wakeLock' in navigator;
let wakeSentinel = null;
let wakeRequesting = false;

async function syncWakeLock() {
  const want = wakeSupported && settings.wakeLock && timer.getState().status === 'running' &&
    document.visibilityState === 'visible';
  if (want && !wakeSentinel && !wakeRequesting) {
    wakeRequesting = true;
    try {
      const s = await navigator.wakeLock.request('screen');
      wakeSentinel = s;
      s.addEventListener('release', () => {
        if (wakeSentinel === s) wakeSentinel = null;
      });
      // 요청하는 사이 상태가 바뀌었을 수 있다
      if (!(settings.wakeLock && timer.getState().status === 'running')) {
        wakeSentinel = null;
        s.release().catch(() => {});
      }
    } catch {
      wakeSentinel = null;
    } finally {
      wakeRequesting = false;
    }
  } else if (!want && wakeSentinel) {
    const s = wakeSentinel;
    wakeSentinel = null;
    s.release().catch(() => {});
  }
}

// ---------- 이벤트 처리 ----------

// 지금(전환 뒤) 단계의 길이(분)
function currentMinutes() {
  return Math.round(timer.getState().durationMs / MINUTE_MS);
}

function handleEvents(events, { quiet = false, save = true } = {}) {
  if (events.length === 0) return;
  let changedSchedule = false;

  events.forEach((e) => {
    switch (e.type) {
      case 'complete': {
        if (e.phase === 'focus') {
          // 다른 탭이 같은 집중을 이미 기록했으면 다시 세지 않는다(끝난 시각으로 구분)
          const fresh = storage.loadToday();
          if (fresh.last !== e.endedAt) {
            today = { ...addCompletion(fresh, e.endedAt), last: e.endedAt };
            storage.saveToday(today);
          } else {
            today = fresh;
          }
        }
        const next = PHASE_INFO[e.next].label;
        const nextMin = currentMinutes();
        let msg;
        if (e.phase === 'focus') {
          msg = '집중 끝. 오늘 ' + todayCount(today, now()) + '회 완료. ' + next + ' ' + nextMin + '분';
        } else {
          msg = PHASE_INFO[e.phase].label + ' 끝. ' + next + ' ' + nextMin + '분';
        }
        if (e.autoStarted) msg += ' 시작';
        announce(msg);
        if (e.late) {
          showNotice(e.phase === 'focus' ? '자리를 비운 사이 집중이 끝났습니다' : '자리를 비운 사이 휴식이 끝났습니다');
        }
        if (!quiet) {
          if (settings.sound) sound.onComplete(soundKind(e.phase), settings.volume);
          if (settings.notify && (document.hidden || !pip.isOpen())) {
            const body = e.phase === 'focus'
              ? '집중 끝! ' + nextMin + '분 쉬어요'
              : '휴식 끝! 다시 집중할 시간이에요';
            notify.send('포모도로 타이머', body);
          }
        }
        changedSchedule = true;
        break;
      }
      case 'start':
        showNotice('');
        announce(PHASE_INFO[timer.getState().phase].label + ' 시작. ' + formatKorean(timer.remaining()));
        changedSchedule = true;
        break;
      case 'resume':
        showNotice('');
        announce('다시 시작. ' + formatKorean(timer.remaining()) + ' 남음');
        changedSchedule = true;
        break;
      case 'pause':
        announce('일시정지. ' + formatKorean(e.remainingMs) + ' 남음');
        changedSchedule = true;
        break;
      case 'reset': {
        showNotice('');
        const st = timer.getState();
        announce('초기화. ' + PHASE_INFO[st.phase].label + ' ' + formatKorean(st.durationMs));
        changedSchedule = true;
        break;
      }
      case 'skip':
        showNotice('');
        announce(PHASE_INFO[e.from].label + ' 건너뜀. 다음은 ' + PHASE_INFO[e.next].label + ' ' + currentMinutes() + '분');
        changedSchedule = true;
        break;
      case 'focus-select':
        announce(e.applied ? '집중 ' + e.minutes + '분으로 바꿨어요' : '다음 집중부터 ' + e.minutes + '분');
        break;
      case 'restart':
        showNotice('');
        announce('주기를 처음으로 되돌렸어요');
        changedSchedule = true;
        break;
      case 'settings':
      case 'restore':
        changedSchedule = true;
        break;
      default:
        break;
    }
  });

  settings = timer.getSettings();
  // 다른 탭에서 받은 상태는 다시 저장하지 않는다(완료로 바뀐 경우만 저장)
  if (save || events.some((ev) => ev.type === 'complete')) storage.saveState(timer.getState());
  if (changedSchedule) rescheduleSound();
  updateTimerLabel();
  syncWakeLock();
}

function run(events) {
  handleEvents(events);
  render();
}

function loop() {
  const events = timer.tick();
  if (events.length > 0) handleEvents(events);
  render();
}

// ---------- 조작 ----------

function userGesture() {
  if (settings.sound) {
    const hadCtx = sound.ensure();
    hadCtx.then((ok) => {
      if (ok && timer.getState().status === 'running') rescheduleSound();
    });
  }
}

const actions = {
  toggle() {
    userGesture();
    run(timer.toggle());
  },
  reset() {
    run(timer.reset());
  },
  skip() {
    run(timer.skip());
  },
  selectFocus(minutes, opts) {
    run(timer.selectFocus(minutes, opts));
    storage.saveSettings(settings);
  }
};

el.toggle.addEventListener('click', actions.toggle);
el.reset.addEventListener('click', actions.reset);
el.skip.addEventListener('click', actions.skip);
el.focusRadios.forEach((r) => {
  r.addEventListener('change', () => {
    if (!r.checked) return;
    if (r.value === 'custom') {
      openCustom(false);
    } else {
      closeCustom();
      actions.selectFocus(Number(r.value));
    }
  });
});

// ---------- [기타] 집중 시간 ----------

function openCustom(focusInput) {
  if (!customOpen) {
    customOpen = true;
    el.customPanel.hidden = false;
    el.customInput.value = String(settings.customFocus);
    setError(el.customInput, el.customError, '');
    render();
  }
  if (focusInput) {
    el.customInput.focus();
    el.customInput.select();
  }
}

function closeCustom() {
  if (!customOpen) return;
  customOpen = false;
  el.customPanel.hidden = true;
  setError(el.customInput, el.customError, '');
  render();
}

function applyCustom() {
  const n = readInt(el.customInput, FOCUS_MIN, FOCUS_MAX);
  if (n === null) {
    setError(el.customInput, el.customError, FOCUS_MIN + '부터 ' + FOCUS_MAX + ' 사이의 정수를 넣어 주세요');
    el.customInput.focus();
    return;
  }
  closeCustom();
  actions.selectFocus(n, { custom: true });
  el.customRadio.focus();
}

// 이미 [기타]가 선택된 상태에서 다시 눌러도 입력 칸을 연다(마우스·터치면 입력 칸으로 포커스)
el.customRadio.addEventListener('click', (e) => openCustom(e.detail > 0));
el.customApply.addEventListener('click', applyCustom);
el.customInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    applyCustom();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closeCustom();
    el.customRadio.focus();
  }
});

// 첫 사용자 동작에서 소리 준비(복원된 진행 상태의 끝 소리 예약용)
const firstGesture = () => {
  userGesture();
  document.removeEventListener('pointerdown', firstGesture, true);
  document.removeEventListener('keydown', firstGesture, true);
};
document.addEventListener('pointerdown', firstGesture, true);
document.addEventListener('keydown', firstGesture, true);

// ---------- 단축키 ----------

document.addEventListener('keydown', (e) => {
  if (el.dialog.open) return;
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  const t = e.target;
  if (t && t.closest && t.closest('button, input, select, textarea, a, [contenteditable]')) return;

  if (e.code === 'Space' || e.key === ' ') {
    e.preventDefault();
    actions.toggle();
    return;
  }
  if (e.code === 'KeyR' || e.key === 'r' || e.key === 'R') {
    actions.reset();
    return;
  }
  if (e.code === 'KeyS' || e.key === 's' || e.key === 'S') {
    actions.skip();
    return;
  }
  const digit = /^(?:Digit|Numpad)([1-5])$/.exec(e.code || '') || /^([1-5])$/.exec(e.key || '');
  if (digit) {
    const n = Number(digit[1]);
    if (n === 5) {
      // 입력 칸으로 포커스를 옮길 때 '5'가 입력되지 않게 막는다
      e.preventDefault();
      openCustom(true);
      return;
    }
    closeCustom();
    actions.selectFocus(FOCUS_OPTIONS[n - 1]);
  }
});

// ---------- 테마 ----------

function applyTheme(next) {
  theme = next;
  const root = document.documentElement;
  if (next === 'light' || next === 'dark') root.setAttribute('data-theme', next);
  else root.removeAttribute('data-theme');
  // 주소창 색도 맞춘다
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  metas.forEach((m) => {
    const isDarkMeta = (m.getAttribute('media') || '').includes('dark');
    let color = isDarkMeta ? '#1C1A0F' : '#FFF6CC';
    if (next === 'light') color = '#FFF6CC';
    if (next === 'dark') color = '#1C1A0F';
    m.setAttribute('content', color);
  });
  pip.setTheme(next);
}

// ---------- 항상 위 창 ----------

const pipStatus = pip.supportStatus();
const ios = isIOS();

function setupPipButton() {
  if (pipStatus === 'ok') {
    el.pipBtn.removeAttribute('aria-disabled');
    el.pipNote.hidden = true;
    return;
  }
  el.pipBtn.setAttribute('aria-disabled', 'true');
  el.pipBtn.setAttribute('aria-describedby', 'pip-note');
  let text = '이 브라우저는 항상 위 창을 지원하지 않아요. 윈도우·맥의 크롬 또는 엣지(116 이상)에서 열어 주세요.';
  if (ios) text = '아이폰에서는 항상 위 창을 쓸 수 없어요. 화면 켜두기를 써 보세요.';
  if (pipStatus === 'iframe') {
    text = '이 화면 안에서는 항상 위 창을 열 수 없어요.';
    el.pipNewWin.hidden = false;
  }
  el.pipNoteText.textContent = text;
  el.pipNote.hidden = false;
}

function setPipButtonOpen(open) {
  el.pipText.textContent = open ? '항상 위 창 닫기' : '항상 위에 띄우기';
}

// 열기에 실패했을 때 버튼 아래 안내 자리에도 보여 준다
function showPipFailure(text) {
  el.pipNoteText.textContent = text;
  el.pipNote.hidden = false;
  el.pipBtn.setAttribute('aria-describedby', 'pip-note');
}

function hidePipFailure() {
  if (pipStatus !== 'ok') return;
  el.pipNote.hidden = true;
  el.pipNoteText.textContent = '';
  el.pipBtn.removeAttribute('aria-describedby');
}

el.pipBtn.addEventListener('click', async () => {
  if (pipStatus !== 'ok') {
    announce(el.pipNoteText.textContent);
    return;
  }
  if (pip.isOpen()) {
    pip.close();
    return;
  }
  try {
    const opened = await pip.open({
      theme,
      view: buildView(),
      onToggle: () => actions.toggle(),
      onSkip: () => actions.skip(),
      onTick: () => loop(),
      onClose: () => setPipButtonOpen(false)
    });
    if (opened) {
      hidePipFailure();
      setPipButtonOpen(true);
    }
  } catch {
    const text = '항상 위 창을 열지 못했어요. 크롬 또는 엣지에서 다시 시도해 주세요.';
    showPipFailure(text);
    announce(text);
  }
});

// ---------- 설정 대화상자 ----------

function setError(input, errorEl, message) {
  if (message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
    input.setAttribute('aria-invalid', 'true');
  } else {
    errorEl.textContent = '';
    errorEl.hidden = true;
    input.removeAttribute('aria-invalid');
  }
}

// 입력값을 정수로 읽는다. 범위를 벗어나면 null.
function readInt(input, min, max) {
  const raw = input.value.trim();
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return n >= min && n <= max ? n : null;
}

function syncBreakInputs() {
  const custom = el.breakModeRadios.some((r) => r.checked && r.value === 'custom');
  el.shortInput.disabled = !custom;
  el.longInput.disabled = !custom;
  if (!custom) {
    setError(el.shortInput, el.shortError, '');
    setError(el.longInput, el.longError, '');
  }
}

const notifyAllowedHere = notify.isSupported() && !(ios && !isStandalone());

function setupNotifyField() {
  if (notifyAllowedHere) {
    el.notifyInput.disabled = false;
    if (notify.permission() === 'denied') {
      el.notifyNote.textContent = '알림이 차단되어 있어요. 브라우저 사이트 설정에서 허용할 수 있어요.';
      el.notifyNote.hidden = false;
    } else {
      el.notifyNote.hidden = true;
    }
    return;
  }
  el.notifyInput.disabled = true;
  el.notifyInput.checked = false;
  el.notifyNote.textContent = ios
    ? '아이폰에서는 홈 화면에 추가한 앱에서만 알림을 쓸 수 있어요.'
    : '이 브라우저는 알림을 지원하지 않아요.';
  el.notifyNote.hidden = false;
}

function fillForm() {
  el.breakModeRadios.forEach((r) => {
    r.checked = r.value === settings.breakMode;
  });
  el.shortInput.value = String(settings.short);
  el.longInput.value = String(settings.long);
  el.intervalInput.value = String(settings.interval);
  el.autoStartInput.checked = settings.autoStart;
  el.wakeInput.checked = settings.wakeLock;
  el.soundInput.checked = settings.sound;
  el.volumeInput.value = settings.volume;
  el.notifyInput.checked = settings.notify && notify.permission() === 'granted';
  el.themeInput.value = theme;
  [[el.shortInput, el.shortError], [el.longInput, el.longError], [el.intervalInput, el.intervalError]]
    .forEach(([i, e]) => setError(i, e, ''));
  syncBreakInputs();
  setupNotifyField();
}

function openSettings() {
  fillForm();
  el.dialog.showModal();
  const first = el.breakModeRadios.find((r) => r.checked) || el.breakModeRadios[0];
  first.focus();
}

function closeSettings() {
  if (el.dialog.open) el.dialog.close();
}

el.settingsBtn.addEventListener('click', openSettings);
el.cancelBtn.addEventListener('click', closeSettings);
el.dialog.addEventListener('close', () => {
  el.settingsBtn.focus();
});
el.breakModeRadios.forEach((r) => r.addEventListener('change', syncBreakInputs));

el.notifyInput.addEventListener('change', async () => {
  if (!el.notifyInput.checked) return;
  const ok = await notify.request();
  if (!ok) {
    el.notifyInput.checked = false;
    el.notifyNote.textContent = '알림이 허용되지 않았어요. 브라우저 사이트 설정에서 허용할 수 있어요.';
    el.notifyNote.hidden = false;
  } else {
    el.notifyNote.hidden = true;
  }
});

el.previewSoundBtn.addEventListener('click', () => {
  sound.preview('focus', el.volumeInput.value);
});

el.restartBtn.addEventListener('click', () => {
  run(timer.restartCycle());
});

el.form.addEventListener('submit', (e) => {
  e.preventDefault();
  const custom = el.breakModeRadios.some((r) => r.checked && r.value === 'custom');
  const invalid = [];

  let short = settings.short;
  let long = settings.long;
  if (custom) {
    short = readInt(el.shortInput, 1, 30);
    long = readInt(el.longInput, 5, 60);
    setError(el.shortInput, el.shortError, short === null ? '1부터 30 사이의 정수를 넣어 주세요' : '');
    setError(el.longInput, el.longError, long === null ? '5부터 60 사이의 정수를 넣어 주세요' : '');
    if (short === null) invalid.push(el.shortInput);
    if (long === null) invalid.push(el.longInput);
  }
  const interval = readInt(el.intervalInput, 2, 8);
  setError(el.intervalInput, el.intervalError, interval === null ? '2부터 8 사이의 정수를 넣어 주세요' : '');
  if (interval === null) invalid.push(el.intervalInput);

  if (invalid.length > 0) {
    invalid[0].focus();
    return;
  }

  const next = {
    ...settings,
    breakMode: custom ? 'custom' : 'auto',
    short,
    long,
    interval,
    autoStart: el.autoStartInput.checked,
    wakeLock: wakeSupported && el.wakeInput.checked,
    sound: el.soundInput.checked,
    volume: storage.VOLUMES.includes(el.volumeInput.value) ? el.volumeInput.value : 'normal',
    notify: notifyAllowedHere && el.notifyInput.checked && notify.permission() === 'granted'
  };
  const nextTheme = storage.validateTheme(el.themeInput.value);

  storage.saveSettings(next);
  storage.saveTheme(nextTheme);
  applyTheme(nextTheme);
  if (next.sound) userGesture();
  run(timer.setSettings(next));
  closeSettings();
  announce('설정을 저장했어요');
});

// ---------- 다른 탭과 맞추기 ----------

window.addEventListener('storage', (e) => {
  if (e.key === storage.KEYS.theme) {
    applyTheme(storage.loadTheme());
    return;
  }
  if (e.key === storage.KEYS.today) {
    today = storage.loadToday();
    render();
    return;
  }
  if (e.key === storage.KEYS.settings || e.key === storage.KEYS.state || e.key === null) {
    const nextSettings = storage.loadSettings();
    const events = timer.replace(storage.loadState(), nextSettings);
    today = storage.loadToday();
    // 완료 기록은 끝난 시각으로 중복을 막는다. 소리·알림은 내지 않는다.
    handleEvents(events, { quiet: true, save: false });
    render();
  }
});

// ---------- 시간 갱신 ----------

setInterval(loop, 250);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    loop();
    syncWakeLock();
  }
});
window.addEventListener('focus', loop);
window.addEventListener('pageshow', loop);

// ---------- 서비스 워커 ----------

if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
}

// ---------- 시작 ----------

applyTheme(theme);
setupPipButton();
el.wakeField.hidden = !wakeSupported;
initInstall(el.installBtn);
initIosHint(el.iosHint, el.iosHintClose, {
  isClosed: storage.loadIosHintClosed,
  onClose: storage.saveIosHintClosed
});

// 저장된 상태 복원 직후: 닫혀 있던 사이에 끝난 단계는 기록만 하고 소리·알림은 내지 않는다
handleEvents(timer.tick().concat([{ type: 'restore' }]), { quiet: true });
render();
