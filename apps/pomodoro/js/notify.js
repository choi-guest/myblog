// 브라우저 알림: 권한 요청과 발송. 서비스 워커가 있으면 그쪽으로 보낸다.

export function isSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function permission() {
  return isSupported() ? Notification.permission : 'denied';
}

// 사용자가 알림을 켤 때만 부른다. 허용되면 true.
export async function request() {
  if (!isSupported()) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const result = await Notification.requestPermission();
    return result === 'granted';
  } catch {
    return false;
  }
}

export async function send(title, body) {
  if (permission() !== 'granted') return false;
  const options = { body, tag: 'pomodoro', icon: 'preview.svg', lang: 'ko' };
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration('./');
      if (reg && reg.active) {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // 아래 일반 알림으로
  }
  try {
    const n = new Notification(title, options);
    n.addEventListener('click', () => {
      window.focus();
      n.close();
    });
    return true;
  } catch {
    return false;
  }
}
