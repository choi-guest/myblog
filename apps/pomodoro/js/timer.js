// 포모도로 타이머의 순수 상태·규칙 모듈.
// 화면(DOM)·브라우저 전역·저장소·현재 시각에 직접 접근하지 않는다. 시각(now)은 항상 인자로 받는다.
// Node에서도 import해서 가짜 시계로 시험할 수 있다.

export const MINUTE_MS = 60 * 1000;
export const LATE_LIMIT_MS = 60 * 1000;
export const FOCUS_OPTIONS = Object.freeze([10, 20, 30, 50]);
export const DEFAULT_FOCUS = 30;
// [기타] 집중 시간: 정수 1~120분. 마지막으로 쓴 기타 값의 기본은 25분.
export const FOCUS_MIN = 1;
export const FOCUS_MAX = 120;
export const DEFAULT_CUSTOM_FOCUS = 25;
export const PHASES = Object.freeze(['focus', 'short', 'long']);
export const STATUSES = Object.freeze(['idle', 'running', 'paused']);

// 휴식 방식 "집중 시간에 맞춤"(안 B)의 표. 단위는 분.
export const BREAK_PRESETS = Object.freeze({
  10: Object.freeze({ short: 2, long: 10 }),
  20: Object.freeze({ short: 5, long: 15 }),
  30: Object.freeze({ short: 5, long: 15 }),
  50: Object.freeze({ short: 10, long: 20 })
});

// 표에 없는 [기타] 집중 시간의 맞춤 휴식 구간(네 버튼의 표와 같은 구간)
export const BREAK_RANGES = Object.freeze([
  Object.freeze({ max: 14, short: 2, long: 10 }),
  Object.freeze({ max: 39, short: 5, long: 15 }),
  Object.freeze({ max: Infinity, short: 10, long: 20 })
]);

export function isValidFocus(minutes) {
  return Number.isInteger(minutes) && minutes >= FOCUS_MIN && minutes <= FOCUS_MAX;
}

// 집중 시간(분)에 맞춘 휴식(분)
export function autoBreakFor(focusMin) {
  const f = isValidFocus(focusMin) ? focusMin : DEFAULT_FOCUS;
  if (BREAK_PRESETS[f]) return BREAK_PRESETS[f];
  const r = BREAK_RANGES.find((x) => f <= x.max);
  return { short: r.short, long: r.long };
}

export const DEFAULT_SETTINGS = Object.freeze({
  focus: DEFAULT_FOCUS,
  customFocus: DEFAULT_CUSTOM_FOCUS,
  breakMode: 'auto',
  short: 5,
  long: 15,
  interval: 4,
  autoStart: false,
  sound: true,
  volume: 'normal',
  notify: false,
  wakeLock: false
});

// 휴식 길이(분). focusMin은 휴식의 기준이 되는 집중 시간(생략하면 설정의 집중 시간).
export function breakMinutes(settings, focusMin = settings.focus) {
  if (settings.breakMode === 'custom') {
    return { short: settings.short, long: settings.long };
  }
  return autoBreakFor(focusMin);
}

export function phaseMinutes(phase, settings, focusMin = settings.focus) {
  if (phase === 'focus') return settings.focus;
  const b = breakMinutes(settings, focusMin);
  return phase === 'long' ? b.long : b.short;
}

export function phaseDurationMs(phase, settings, focusMin = settings.focus) {
  return phaseMinutes(phase, settings, focusMin) * MINUTE_MS;
}

// 지금 집중 단계의 길이(분)
export function focusMinutesOf(state) {
  return Math.max(FOCUS_MIN, Math.round(state.durationMs / MINUTE_MS));
}

// 휴식 단계가 기준으로 삼는 집중 시간(분). 집중 단계면 지금 집중의 길이.
export function breakBaseOf(state, settings) {
  if (state.phase === 'focus') return focusMinutesOf(state);
  return state.breakFocus !== null && state.breakFocus !== undefined ? state.breakFocus : settings.focus;
}

// breakFocus: 휴식 단계일 때 방금 끝난 집중의 길이(분). 집중 단계는 null.
function idleState(phase, cycleCount, pendingFocus, settings, breakFocus = null) {
  const base = phase === 'focus' ? null : (breakFocus !== null ? breakFocus : settings.focus);
  const d = phase === 'focus' ? phaseDurationMs('focus', settings) : phaseDurationMs(phase, settings, base);
  return {
    phase,
    status: 'idle',
    endAt: null,
    remainingMs: d,
    durationMs: d,
    cycleCount,
    pendingFocus,
    breakFocus: base
  };
}

export function createState(settings) {
  return idleState('focus', 0, null, settings);
}

// 남은 시간(ms). 진행 중이면 끝 시각 기준으로 다시 계산한다.
// 시스템 시계가 뒤로 가서 남은 시간이 단계 길이보다 커지면 단계 길이로 제한한다.
export function remaining(state, now) {
  if (state.status === 'running') {
    return Math.min(state.durationMs, Math.max(0, state.endAt - now));
  }
  return state.remainingMs;
}

export function start(state, now) {
  if (state.status === 'running') return state;
  const rem = state.remainingMs > 0 ? state.remainingMs : state.durationMs;
  return { ...state, status: 'running', endAt: now + rem, remainingMs: rem };
}

export function pause(state, now) {
  if (state.status !== 'running') return state;
  return { ...state, status: 'paused', endAt: null, remainingMs: remaining(state, now) };
}

// 현재 단계를 처음 길이로 되돌리고 대기. 단계·주기 카운터는 유지.
// 집중 단계는 대기가 되므로 지금 고른 집중 시간을 바로 적용한다.
export function reset(state, settings) {
  if (state.phase === 'focus') {
    return idleState('focus', state.cycleCount, null, settings);
  }
  return {
    ...state,
    status: 'idle',
    endAt: null,
    remainingMs: state.durationMs
  };
}

// 다음 단계(대기 상태)를 만든다. completed가 false면 건너뛰기라 횟수·주기를 늘리지 않는다.
// 집중 뒤 휴식은 방금 끝난 집중의 길이로 맞춘다(진행 중에 고른 새 집중 시간은 다음 집중부터).
export function nextPhase(state, settings, completed) {
  if (state.phase === 'focus') {
    const base = focusMinutesOf(state);
    if (!completed) {
      return idleState('short', state.cycleCount, state.pendingFocus, settings, base);
    }
    const count = state.cycleCount + 1;
    const phase = count >= settings.interval ? 'long' : 'short';
    return idleState(phase, count, state.pendingFocus, settings, base);
  }
  const count = state.phase === 'long' ? 0 : state.cycleCount;
  return idleState('focus', count, null, settings);
}

export function skip(state, settings) {
  return nextPhase(state, settings, false);
}

// 집중 시간 선택. 대기 중인 집중이면 즉시, 아니면 다음 집중부터 적용한다.
// settings.focus는 이미 새 값으로 바뀐 것을 받는다.
export function selectFocus(state, settings, minutes) {
  if (state.phase === 'focus' && state.status === 'idle') {
    return idleState('focus', state.cycleCount, null, settings);
  }
  if (state.phase === 'focus' && minutes * MINUTE_MS === state.durationMs) {
    return { ...state, pendingFocus: null };
  }
  return { ...state, pendingFocus: minutes };
}

// 진행 상태를 확인하고 끝났으면 다음 단계로 넘긴다. 한 번에 단계 하나만 처리한다.
export function tick(state, settings, now) {
  if (state.status !== 'running') return { state, events: [] };
  let s = state;
  if (s.endAt - now > s.durationMs) {
    s = { ...s, endAt: now + s.durationMs };
  }
  if (now < s.endAt) return { state: s, events: [] };

  const endedAt = s.endAt;
  const late = now - endedAt > LATE_LIMIT_MS;
  let next = nextPhase(s, settings, true);
  const autoStarted = Boolean(settings.autoStart) && !late;
  if (autoStarted) {
    // 실제로 끝난 시각에 이어 붙인다
    next = { ...next, status: 'running', endAt: endedAt + next.durationMs };
  }
  return {
    state: next,
    events: [{ type: 'complete', phase: s.phase, next: next.phase, endedAt, late, autoStarted }]
  };
}

export function formatMMSS(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
}

// "12분 4초" 같은 읽기용 문구
export function formatKorean(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const sec = total % 60;
  if (m === 0) return sec + '초';
  if (sec === 0) return m + '분';
  return m + '분 ' + sec + '초';
}

// ---- 오늘 기록(로컬 날짜 기준) ----

export function dateKey(ms) {
  const d = new Date(ms);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + mo + '-' + day;
}

export function todayCount(today, now) {
  return today && today.date === dateKey(now) ? today.count : 0;
}

// 완료한 집중을 끝난 시각의 로컬 날짜로 센다
export function addCompletion(today, endedAt) {
  const key = dateKey(endedAt);
  const base = today && today.date === key ? today.count : 0;
  return { date: key, count: Math.min(999, base + 1) };
}

// ---- 저장된 상태 검증 ----

function isInt(v, min, max) {
  return Number.isInteger(v) && v >= min && v <= max;
}

// 저장된 값을 검사해 올바른 상태로 돌려준다. 하나라도 이상하면 null.
export function normalizeState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (!PHASES.includes(raw.phase) || !STATUSES.includes(raw.status)) return null;
  if (!isInt(raw.durationMs, MINUTE_MS, FOCUS_MAX * MINUTE_MS)) return null;
  if (!isInt(raw.remainingMs, 0, raw.durationMs)) return null;
  if (!isInt(raw.cycleCount, 0, 8)) return null;
  const pending = raw.pendingFocus === null || raw.pendingFocus === undefined ? null : raw.pendingFocus;
  if (pending !== null && !isValidFocus(pending)) return null;
  // 예전에 저장한 상태에는 breakFocus가 없다(그때는 설정의 집중 시간을 쓴다)
  let breakFocus = raw.breakFocus === null || raw.breakFocus === undefined ? null : raw.breakFocus;
  if (breakFocus !== null && !isValidFocus(breakFocus)) return null;
  if (raw.phase === 'focus') breakFocus = null;
  let endAt = null;
  if (raw.status === 'running') {
    if (typeof raw.endAt !== 'number' || !Number.isFinite(raw.endAt) || raw.endAt <= 0) return null;
    endAt = raw.endAt;
  }
  return {
    phase: raw.phase,
    status: raw.status,
    endAt,
    remainingMs: raw.remainingMs,
    durationMs: raw.durationMs,
    cycleCount: raw.cycleCount,
    pendingFocus: pending,
    breakFocus
  };
}

// ---- 시간 소스를 주입받는 래퍼 ----
// now는 반드시 넘겨야 한다(브라우저에서는 main.js가 넘긴다).

export function createTimer({ now, settings, state = null }) {
  if (typeof now !== 'function') throw new TypeError('now 함수가 필요합니다');
  let conf = { ...DEFAULT_SETTINGS, ...settings };
  let cur = state || createState(conf);

  const api = {
    getState: () => cur,
    getSettings: () => conf,
    remaining: () => remaining(cur, now()),
    tick() {
      const r = tick(cur, conf, now());
      cur = r.state;
      return r.events;
    },
    start() {
      const ev = api.tick();
      if (cur.status === 'running') return ev;
      const type = cur.status === 'paused' ? 'resume' : 'start';
      cur = start(cur, now());
      return ev.concat([{ type }]);
    },
    pause() {
      const ev = api.tick();
      if (cur.status !== 'running') return ev;
      cur = pause(cur, now());
      return ev.concat([{ type: 'pause', remainingMs: cur.remainingMs }]);
    },
    toggle() {
      return cur.status === 'running' ? api.pause() : api.start();
    },
    reset() {
      const ev = api.tick();
      cur = reset(cur, conf);
      return ev.concat([{ type: 'reset' }]);
    },
    skip() {
      const ev = api.tick();
      if (ev.length > 0) return ev; // 방금 끝났으면 다음 단계까지 건너뛰지 않는다
      const from = cur.phase;
      cur = skip(cur, conf);
      return [{ type: 'skip', from, next: cur.phase }];
    },
    // custom이 true면 [기타] 값으로 고른 것이라 customFocus도 함께 저장한다.
    selectFocus(minutes, { custom = false } = {}) {
      if (!isValidFocus(minutes)) return [];
      const ev = api.tick();
      conf = custom ? { ...conf, focus: minutes, customFocus: minutes } : { ...conf, focus: minutes };
      cur = selectFocus(cur, conf, minutes);
      return ev.concat([{ type: 'focus-select', minutes, custom, applied: cur.pendingFocus === null }]);
    },
    // 설정 대화상자 저장 등. 대기 중인 단계는 새 길이로 맞춘다.
    setSettings(next) {
      const ev = api.tick();
      conf = { ...DEFAULT_SETTINGS, ...next };
      if (cur.status === 'idle') {
        if (cur.phase === 'focus') {
          cur = idleState('focus', cur.cycleCount, null, conf);
        } else {
          const d = phaseDurationMs(cur.phase, conf, breakBaseOf(cur, conf));
          cur = { ...cur, durationMs: d, remainingMs: d };
        }
      }
      return ev.concat([{ type: 'settings' }]);
    },
    restartCycle() {
      cur = createState(conf);
      return [{ type: 'restart' }];
    },
    // 다른 탭에서 저장한 상태로 바꿀 때
    replace(nextState, nextSettings) {
      if (nextSettings) conf = { ...DEFAULT_SETTINGS, ...nextSettings };
      cur = nextState || createState(conf);
      return api.tick().concat([{ type: 'restore' }]);
    }
  };
  return api;
}
