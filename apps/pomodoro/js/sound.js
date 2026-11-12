// Web Audio로 알림 소리를 합성한다(소리 파일 없음).
// 시작·재개할 때 끝 시각에 소리를 미리 예약하고, 일시정지·초기화·건너뛰기 때 취소한다.

const VOLUME_GAIN = Object.freeze({ low: 0.12, normal: 0.25, high: 0.5 });
const TONES = Object.freeze({
  focus: Object.freeze([660, 880, 1320]), // 집중 끝: 올라가는 음 3개
  break: Object.freeze([880, 660]) // 휴식 끝: 음 2개
});
const TONE_SEC = 0.15;
const GAP_SEC = 0.18;

let ctx = null;
let scheduled = null; // { at, nodes }
let token = 0;

function getCtor() {
  return window.AudioContext || window.webkitAudioContext || null;
}

// 사용자 동작 안에서 부른다. 컨텍스트를 만들고 resume()한다.
export function ensure() {
  try {
    if (!ctx) {
      const Ctor = getCtor();
      if (!Ctor) return Promise.resolve(false);
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') {
      return ctx.resume().then(() => ctx.state === 'running').catch(() => false);
    }
    return Promise.resolve(ctx.state === 'running');
  } catch {
    return Promise.resolve(false);
  }
}

function build(at, kind, volume) {
  const freqs = TONES[kind] || TONES.focus;
  const peak = VOLUME_GAIN[volume] || VOLUME_GAIN.normal;
  const nodes = [];
  freqs.forEach((f, i) => {
    const t = at + i * GAP_SEC;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.02);
    gain.gain.linearRampToValueAtTime(0, t + TONE_SEC);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + TONE_SEC + 0.02);
    nodes.push(osc, gain);
  });
  return nodes;
}

function stopNodes(nodes) {
  nodes.forEach((n) => {
    try {
      if (typeof n.stop === 'function') n.stop();
    } catch {
      // 이미 멈춤
    }
    try {
      n.disconnect();
    } catch {
      // 이미 끊김
    }
  });
}

export function cancel() {
  token += 1;
  if (scheduled) {
    stopNodes(scheduled.nodes);
    scheduled = null;
  }
}

// getDelaySec: 예약하는 순간 다시 계산할 수 있도록 함수로 받는다.
export function schedule(getDelaySec, kind, volume) {
  cancel();
  if (!ctx) return;
  const my = token;
  const doIt = () => {
    if (my !== token || !ctx || ctx.state !== 'running') return;
    try {
      const at = ctx.currentTime + Math.max(0, getDelaySec());
      scheduled = { at, nodes: build(at, kind, volume) };
    } catch {
      scheduled = null;
    }
  };
  if (ctx.state === 'running') {
    doIt();
  } else if (ctx.state === 'suspended') {
    ctx.resume().then(doIt).catch(() => {});
  }
}

// 단계가 끝났음을 알아챘을 때. 예약한 소리가 이미 울렸거나 곧 울리면 그대로 두고,
// 예약이 없었으면 지금 울린다.
export function onComplete(kind, volume) {
  if (scheduled && ctx && scheduled.at <= ctx.currentTime + 1) {
    scheduled = null;
    return;
  }
  cancel();
  playNow(kind, volume);
}

export function playNow(kind, volume) {
  if (!ctx || ctx.state !== 'running') return;
  try {
    build(ctx.currentTime + 0.02, kind, volume);
  } catch {
    // 소리를 낼 수 없음
  }
}

// 설정의 [소리 미리 듣기]
export function preview(kind, volume) {
  ensure().then((ok) => {
    if (ok) playNow(kind, volume);
  });
}
