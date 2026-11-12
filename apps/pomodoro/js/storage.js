// localStorage 래퍼. 모든 접근은 try/catch 안에서 하고, 읽은 값은 항목마다 검증한다.
// 손상된 항목만 기본값으로 바꾼다.

import { DEFAULT_SETTINGS, FOCUS_MIN, FOCUS_MAX, normalizeState } from './timer.js';

export const KEYS = Object.freeze({
  settings: 'pomodoro:settings',
  state: 'pomodoro:state',
  today: 'pomodoro:today',
  theme: 'pomodoro:theme',
  iosHint: 'pomodoro:iosHint'
});

export const THEMES = Object.freeze(['system', 'light', 'dark']);
export const VOLUMES = Object.freeze(['low', 'normal', 'high']);

function getStore() {
  return globalThis.localStorage;
}

export function readRaw(key) {
  try {
    const v = getStore().getItem(key);
    return typeof v === 'string' ? v : null;
  } catch {
    return null;
  }
}

export function writeRaw(key, value) {
  try {
    getStore().setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function readJSON(key) {
  const raw = readRaw(key);
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeJSON(key, value) {
  try {
    return writeRaw(key, JSON.stringify(value));
  } catch {
    return false;
  }
}

// 정수만 받는다. 숫자 정수이거나, 숫자로만 된 문자열(정규식 확인 뒤 Number로 바꾼다).
export function toInt(v) {
  if (Number.isInteger(v)) return v;
  if (typeof v === 'string' && /^\d+$/.test(v)) return Number(v);
  return null;
}

function intIn(v, min, max, fallback) {
  const n = toInt(v);
  return n !== null && n >= min && n <= max ? n : fallback;
}

function boolOr(v, fallback) {
  return typeof v === 'boolean' ? v : fallback;
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

// ---- 설정 ----

export function validateSettings(raw) {
  const d = DEFAULT_SETTINGS;
  const o = isPlainObject(raw) ? raw : {};
  return {
    // 네 버튼(10/20/30/50)이나 [기타] 값 모두 정수 1~120분
    focus: intIn(o.focus, FOCUS_MIN, FOCUS_MAX, d.focus),
    customFocus: intIn(o.customFocus, FOCUS_MIN, FOCUS_MAX, d.customFocus),
    breakMode: o.breakMode === 'auto' || o.breakMode === 'custom' ? o.breakMode : d.breakMode,
    short: intIn(o.short, 1, 30, d.short),
    long: intIn(o.long, 5, 60, d.long),
    interval: intIn(o.interval, 2, 8, d.interval),
    autoStart: boolOr(o.autoStart, d.autoStart),
    sound: boolOr(o.sound, d.sound),
    volume: VOLUMES.includes(o.volume) ? o.volume : d.volume,
    notify: boolOr(o.notify, d.notify),
    wakeLock: boolOr(o.wakeLock, d.wakeLock)
  };
}

export function loadSettings() {
  return validateSettings(readJSON(KEYS.settings));
}

export function saveSettings(settings) {
  return writeJSON(KEYS.settings, validateSettings(settings));
}

// ---- 진행 상태 ----

export function loadState() {
  return normalizeState(readJSON(KEYS.state));
}

export function saveState(state) {
  return writeJSON(KEYS.state, state);
}

// ---- 오늘 기록 ----

export function validateToday(raw) {
  const o = isPlainObject(raw) ? raw : {};
  const date = typeof o.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : '';
  // last: 마지막으로 센 집중의 끝 시각(여러 탭이 같은 집중을 두 번 세지 않게)
  const last = typeof o.last === 'number' && Number.isFinite(o.last) && o.last > 0 ? o.last : null;
  return { date, count: intIn(o.count, 0, 999, 0), last };
}

export function loadToday() {
  return validateToday(readJSON(KEYS.today));
}

export function saveToday(today) {
  return writeJSON(KEYS.today, validateToday(today));
}

// ---- 테마 ----

export function validateTheme(raw) {
  return THEMES.includes(raw) ? raw : 'system';
}

export function loadTheme() {
  return validateTheme(readRaw(KEYS.theme));
}

export function saveTheme(theme) {
  return writeRaw(KEYS.theme, validateTheme(theme));
}

// ---- 아이폰 홈 화면 안내 닫음 여부 ----

export function loadIosHintClosed() {
  return readRaw(KEYS.iosHint) === 'closed';
}

export function saveIosHintClosed() {
  return writeRaw(KEYS.iosHint, 'closed');
}
