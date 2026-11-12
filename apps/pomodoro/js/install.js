// [앱으로 설치] 버튼과 아이폰 "홈 화면에 추가" 안내.

export function isStandalone() {
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
  } catch {
    // matchMedia 없음
  }
  return navigator.standalone === true;
}

// 아이폰·아이패드 판정. 아이패드 사파리는 맥처럼 보고하므로 터치 지점 수로 구분한다.
export function isIOS() {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

export function initInstall(button) {
  let deferred = null;
  button.hidden = true;
  if (isStandalone()) return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    button.hidden = false;
  });

  button.addEventListener('click', async () => {
    if (!deferred) return;
    const p = deferred;
    deferred = null;
    try {
      await p.prompt();
      await p.userChoice;
    } catch {
      // 사용자가 닫음 등
    }
    button.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    deferred = null;
    button.hidden = true;
  });
}

// 아이폰 사파리이고 홈 화면 앱이 아닐 때만 안내를 보인다.
export function initIosHint(box, closeButton, { isClosed, onClose }) {
  box.hidden = true;
  if (!isIOS() || navigator.standalone === true || isStandalone() || isClosed()) return;
  box.hidden = false;
  closeButton.addEventListener('click', () => {
    box.hidden = true;
    onClose();
  });
}
