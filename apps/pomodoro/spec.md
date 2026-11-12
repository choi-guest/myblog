# 포모도로 타이머 (pomodoro) 계획서

## 1. 소개

집중과 휴식을 번갈아 재는 생산성 타이머다. 집중 시간은 **10·20·30·50분** 네 가지 큰 버튼 중에서 고르고, 집중이 끝나면 짧은 휴식, 정해진 횟수(기본 4회)마다 긴 휴식을 갖는다. 화면은 **옅은 노란 바탕에 보색인 남보라 숫자·버튼**으로 꾸민다.

이 앱의 특징은 세 가지다.

1. **정확한 시간**: `setInterval` 횟수를 세지 않고 "끝나는 시각(타임스탬프)"을 기준으로 남은 시간을 계산한다. 탭을 숨기거나 절전 모드에 들어갔다 와도 시간이 밀리지 않는다.
2. **항상 위 창**: 버튼 하나로 다른 프로그램 위에 늘 떠 있는 작은 창(Document Picture-in-Picture)을 열어 남은 시간과 시작/일시정지·건너뛰기를 보여 준다.
3. **설치형 앱(PWA)**: 크롬·엣지에서 "앱 설치"를 누르면 윈도우 시작 메뉴와 바탕화면에서 바로 열린다. 인터넷이 끊겨도 열린다.

범위 밖: 브라우저 확장 프로그램, 일렉트론 같은 설치형 프로그램, 서버 기능, 계정·동기화.

## 2. 상세 규칙·수치

### 2.1 단계와 순서

- 단계는 `focus`(집중), `short`(짧은 휴식), `long`(긴 휴식) 세 가지.
- 순서: 집중 → 짧은 휴식 → 집중 → … 집중을 **완료**한 횟수가 긴 휴식 주기 N의 배수가 되면 그 뒤는 긴 휴식. 긴 휴식이 끝나면 주기 카운터를 0으로 되돌린다.
  - 기본값 N = 4일 때: 집중·짧은·집중·짧은·집중·짧은·집중·**긴** → 처음으로.
- 화면에 "이번 주기 3/4" 같은 표시를 둔다.

### 2.2 집중 시간 선택

- 고를 수 있는 값은 **10, 20, 30, 50분**과 **[기타]**다(원래의 "기본 25분"을 대체).
- 메인 화면에 큰 선택 버튼 5개를 둔다(라디오 그룹, 각 44×44px 이상, 320px에서 한 줄이 좁으면 3+2 줄바꿈).
- **[기타] 버튼 (사용자 추가 요구)**: 누르면 바로 아래에 분 입력 칸(`type="number"`, `inputmode="numeric"`, 정수 1~120분, 글자 16px 이상)과 [적용] 버튼이 나타난다. 적용하면 [기타] 버튼 글자가 "기타 45분"처럼 바뀐다. 범위 밖·소수·빈 값이면 입력 옆에 오류 문구를 띄우고 적용하지 않는다. 값은 `pomodoro:settings`의 `focus`(1~120 정수)와 `customFocus`(마지막 기타 값, 기본 25)로 저장하고 검증한다. 단축키 `5` = [기타] 선택(입력 칸에 포커스).
- 기타 시간의 "집중에 맞춤" 휴식: 1~14분 → 짧은 2/긴 10, 15~39분 → 5/15, 40분 이상 → 10/20(네 버튼의 표와 같은 구간).
- **기본값: 30분.** 고전 포모도로 25분에서 20분과 30분이 똑같이 5분 차이인데, 30분이 일반적인 공부·업무 한 덩어리에 더 가깝고 짧은 휴식 5분을 그대로 쓸 수 있어 고전 방식과 가장 비슷하다. **(사용자 확인 완료: 30분)**
- 선택을 바꾸는 시점:
  - 현재 단계가 **대기(idle)** 상태인 집중이면 즉시 적용한다.
  - 진행 중이거나 일시정지 중이면 지금 단계는 그대로 두고 **다음 집중부터** 적용한다. "다음 집중부터 50분" 안내를 보여 준다.

### 2.3 휴식 시간 정하는 방법 — **사용자 확인 완료: 안 B**

"시간은 10분 20분 30분 50분"이 집중 시간만 말하는지, 휴식도 거기에 맞춰야 한다는 뜻인지 애매하다. 세 가지 안 가운데 **안 B를 기본으로 제안한다.**

| 집중 | 안 A: 고정 | 안 B: 집중에 맞춤 (제안) | 안 C: 비례(1/5, 긴 휴식 ×3) |
| --- | --- | --- | --- |
| 10분 | 짧은 5 / 긴 15 | 짧은 **2** / 긴 **10** | 짧은 2 / 긴 6 |
| 20분 | 짧은 5 / 긴 15 | 짧은 **5** / 긴 **15** | 짧은 4 / 긴 12 |
| 30분 | 짧은 5 / 긴 15 | 짧은 **5** / 긴 **15** | 짧은 6 / 긴 18 |
| 50분 | 짧은 5 / 긴 15 | 짧은 **10** / 긴 **20** | 짧은 10 / 긴 30 |

- 안 A는 단순하지만 10분 집중 뒤 5분 휴식은 비율이 크고, 50분 뒤 5분은 너무 짧다.
- 안 C는 숫자가 어중간하고, 50분 집중 뒤 긴 휴식 30분은 너무 길다.
- 안 B는 기본 30분에서 고전 포모도로(5/15)와 같고, 양 끝만 자연스럽게 조정한다. 표는 `timer.js`의 상수 `BREAK_PRESETS`로 둔다.
- 설정 대화상자에 "휴식 시간: ○ 집중 시간에 맞춤(기본) ○ 직접 정하기"를 둔다. "직접 정하기"를 고르면 짧은 휴식(1~30분)과 긴 휴식(5~60분)을 숫자로 입력하고, 집중 시간을 바꿔도 휴식은 바뀌지 않는다.

### 2.4 설정 항목과 범위

| 항목 | 기본값 | 허용 값 | 저장 위치 |
| --- | --- | --- | --- |
| 집중 시간(분) | 30 | 10, 20, 30, 50 | `pomodoro:settings`.`focus` |
| 휴식 방식 | `auto` | `auto`, `custom` | `breakMode` |
| 짧은 휴식(분, custom) | 5 | 정수 1~30 | `short` |
| 긴 휴식(분, custom) | 15 | 정수 5~60 | `long` |
| 긴 휴식 주기(회) | 4 | 정수 2~8 | `interval` |
| 다음 단계 자동 시작 | 끔 | 켬/끔 | `autoStart` |
| 소리 | **켬** | 켬/끔 | `sound` |
| 소리 크기 | 보통 | 작게/보통/크게 | `volume` |
| 브라우저 알림 | 끔 | 켬/끔(권한 필요) | `notify` |
| 테마 | 시스템 | 시스템/라이트/다크 | `pomodoro:theme` |

- 소리 기본 켬: 끝났다고 알려 주는 것이 타이머의 핵심이다. 첫 [시작] 클릭이 사용자 동작이라 AudioContext를 정상적으로 만들 수 있고, 설정에서 끌 수 있다.
- 알림 기본 끔: 권한 요청은 사용자가 직접 켤 때만 한다.
- 저장 형식은 JSON 한 개. 값마다 따로 검증한다. 정수는 `Number.isInteger` 또는 문자열이면 `/^\d+$/` + `Number()`, 그다음 범위를 확인한다. `parseInt`는 쓰지 않는다. 잘못된 항목만 기본값으로 바꾼다.

### 2.5 조작 규칙

| 조작 | 동작 |
| --- | --- |
| 시작 | 대기 → 진행. `endAt = now + 남은 시간` |
| 일시정지 | 진행 → 일시정지. `remainingMs = endAt − now`, `endAt` 지움 |
| 재개 | `endAt = now + remainingMs` |
| 초기화 | 현재 단계를 처음 길이로 되돌리고 대기. 단계·주기 카운터는 유지 |
| 건너뛰기 | 다음 단계로(대기). **완료로 치지 않는다**: 집중을 건너뛰면 오늘 횟수·주기가 늘지 않고 다음은 항상 짧은 휴식. 휴식을 건너뛰면 집중 |
| 주기 처음으로 | 설정 대화상자 안의 버튼. 주기 0, 집중 대기 |

- 단계가 자연스럽게 끝나면: 집중이면 오늘 횟수 +1, 주기 +1 → 다음 단계 결정 → 알림(소리·브라우저 알림·aria-live) → `autoStart`가 꺼져 있으면 대기, 켜져 있으면 바로 진행.
- **자동 시작 기본값은 끔**(자리를 비웠을 때 아무도 모르게 집중이 "완료"로 쌓이는 것을 막음).

## 3. 타이머 정확도 설계

### 3.1 상태 모델 (`timer.js`, DOM 없음)

```
state = {
  phase: 'focus' | 'short' | 'long',
  status: 'idle' | 'running' | 'paused',
  endAt: number | null,        // 진행 중일 때만, ms
  remainingMs: number,         // idle/paused일 때의 남은 시간
  durationMs: number,          // 이번 단계 전체 길이
  cycleCount: number,          // 이번 주기에 완료한 집중 수
  pendingFocus: number | null  // 다음 집중부터 적용할 분
}
```

- 모든 함수는 `now`를 인자로 받는 순수 함수다: `start(state, now)`, `pause(state, now)`, `reset(state)`, `skip(state, settings)`, `tick(state, settings, now) → { state, events }`, `remaining(state, now)`, `formatMMSS(ms)`, `nextPhase(...)`.
- 브라우저 쪽 래퍼는 `createTimer({ now = () => Date.now(), settings })`로 시간 소스를 주입받는다. Node 테스트는 가짜 시계 `now: () => t`를 넣고 `t`만 움직인다(`node --test` 또는 `assert` 스크립트, Review 단계 산출물).
- 남은 시간 = `max(0, endAt − now)`. 표시는 `Math.ceil(ms / 1000)`초로 해서 "00:00"은 정확히 끝났을 때만 보인다.

### 3.2 화면 갱신 주기

- 진행 중에는 `setInterval(250ms)`로 `tick`을 부른다. 매번 `now`에서 다시 계산하므로 오차가 쌓이지 않는다. 표시와 탭 제목은 보이는 초가 바뀔 때만 다시 그린다.
- `visibilitychange`(보이게 될 때), `focus`, `pageshow`, 그리고 PiP 창이 열려 있으면 그 창의 `setInterval`에서도 즉시 `tick`한다.
- **탭을 숨겨도 자동으로 일시정지하지 않는다.**

### 3.3 탭 숨김·절전 후 돌아왔을 때

- 숨긴 탭은 크롬이 타이머를 1초 간격으로 늦추고, 5분 넘게 숨겨 두면 최대 1분 간격까지 늦춘다. 남은 시간 계산은 영향이 없고, "끝났다"를 알아채는 시점만 늦어진다. 다음처럼 보완한다.
  1. **끝 소리를 미리 예약**: 시작·재개할 때 Web Audio로 `ctx.currentTime + 남은 초` 시각에 소리를 예약하고, 일시정지·초기화·건너뛰기·설정 변경 때 `stop()`으로 취소한다. 예약할 수 없으면 감지 시점에 울린다.
  2. **PiP 창이 열려 있으면** 그 창은 보이는 문서라 늦춰지지 않는다. 그 창의 `setInterval`로 tick한다.
  3. 전환 기록에는 **실제로 끝난 시각(`endAt`)**을 쓴다. 자동 시작일 때 다음 단계의 `endAt = 이전 endAt + 다음 단계 길이`로 이어 붙인다.
- **60초 넘게 늦게 감지된 경우**(`now − endAt > 60초`, 예: 절전): 끝난 단계는 완료로 기록하되, `autoStart`가 켜져 있어도 다음 단계를 **대기**로 둔다. 한 번에 단계를 하나만 처리한다. "자리를 비운 사이 집중이 끝났습니다" 안내를 띄운다.
- 시스템 시계가 뒤로 바뀌어서 `endAt − now > durationMs`가 되면 남은 시간을 `durationMs`로 제한한다.

### 3.4 새로고침·창 닫힘 후 복원

- 상태를 시작·일시정지·전환 때마다 `pomodoro:state`에 저장한다. 다시 열면 검증한 뒤 복원하고 즉시 `tick`한다. 검증에 실패하면 집중 대기 상태로 시작한다.
- 다른 탭과는 `storage` 이벤트로 상태를 다시 읽는다(마지막에 저장한 쪽 기준). 여러 탭을 동시에 조작하는 상황까지 완벽히 맞추는 것은 범위 밖이다.

### 3.5 오늘 완료한 집중 횟수와 자정

- `pomodoro:today = { date: 'YYYY-MM-DD'(로컬), count }`. 날짜는 로컬 연·월·일로 만든다(UTC 아님).
- 완료한 집중은 **끝난 시각(`endAt`)의 로컬 날짜**로 센다. 날짜가 다르면 0부터 다시 센다.
- tick·`visibilitychange` 때 오늘 날짜를 다시 계산해서 자정이 지나면 표시가 0이 된다. 진행 중인 집중은 끊지 않는다(23:50에 시작해 00:20에 끝나면 새 날의 1회).
- `count`는 정수 0~999만 받고, 그 밖의 값은 0으로 본다.

## 4. 항상 위 창(PiP) 설계와 미지원 환경 처리

### 4.1 원리

일반 웹페이지와 설치된 PWA 창은 스스로 다른 프로그램 위에 고정될 수 없다. 순수 웹 기술로 항상 위를 만드는 실용적인 방법은 운영체제 차원에서 항상 위에 뜨는 **Picture-in-Picture 창**이다.

### 4.2 1순위: Document Picture-in-Picture API

- 지원 확인: `'documentPictureInPicture' in window`, `window.isSecureContext`, 최상위 문서(`window.top === window`). 브라우저 이름으로 판단하지 않는다.
- 지원 범위(작성 시점): **데스크톱 크롬·엣지 116 이상**(크로미움 계열 데스크톱 포함), 설치한 PWA 창에서도 동작. **파이어폭스, 사파리, 안드로이드·iOS 모바일은 미지원.**
- 열기: [항상 위에 띄우기] **클릭 처리기 안에서만** `await documentPictureInPicture.requestWindow({ width: 260, height: 180 })`을 부른다. 열려 있으면 같은 버튼이 [항상 위 창 닫기]가 되어 `pipWindow.close()`를 부른다.
- **스타일·글꼴 복사**: PiP 문서의 `<head>`에 `<meta charset>`, 그리고 메인과 같은 **Pretendard CDN `<link>`**(5.4.3)와 `<link rel="stylesheet" href="new URL('style.css', location.href)">`를 만들어 넣는다. `<html lang="ko">`와 `data-theme` 값도 복사하고, 테마가 바뀌면 함께 바꾼다. PiP 전용 스타일은 `style.css`의 `.pip` 범위에 두고 **메인과 같은 색 변수**를 쓴다.
- **내용**: `pip.js`가 PiP 문서 안에 작은 화면을 새로 만든다(`pipWindow.document.createElement`, `textContent`). 단계 배지(아이콘+글자), 큰 MM:SS, 진행 막대, [시작/일시정지]·[건너뛰기] 버튼(44px 이상, `aria-label`).
- **상태 동기화**: 상태는 메인 페이지 타이머 객체 **한 곳에만** 있다. 상태가 바뀌면 `main.js`가 메인 화면을 그리고 `pip.update(view)`도 부른다. PiP 버튼은 메인과 같은 `actions.toggle()` / `actions.skip()`을 부른다. PiP가 열려 있는 동안 `pipWindow.setInterval(tick, 250)`도 돌린다.
- **닫힘 처리**: `pipWindow`의 `pagehide`에서 interval을 해제하고 참조를 비우고, 메인 버튼을 원래대로 되돌린다. 메인 탭을 닫거나 새로고침하면 PiP도 닫힌다(안내 문구에 적음).
- PiP 안 키보드: 스페이스 = 시작/일시정지(버튼에 포커스가 있으면 버튼에 맡김).
- 창 크기는 사용자가 바꿀 수 있으므로 글자 크기는 `clamp()`와 `vmin`으로 맞춘다.

### 4.3 지원하지 않는 환경

- 버튼을 숨기지 않고 **비활성 표시**(`aria-disabled="true"`)로 둔다. 바로 아래에 "이 브라우저는 항상 위 창을 지원하지 않아요. 윈도우·맥의 크롬 또는 엣지(116 이상)에서 열어 주세요."를 보여 주고 `aria-describedby`로 연결한다. 눌러도 같은 안내만 `aria-live`로 알린다.
- iframe 안(최상위가 아님)에서도 같은 안내 + "새 창에서 열기" 링크(`target="_blank"`)를 둔다.

### 4.4 대안 검토: 캔버스 + 비디오 PiP — **채택하지 않음**

- 새로 지원되는 곳은 사실상 맥 사파리뿐이다. 파이어폭스는 `requestPictureInPicture` JS API가 없다. **윈도우에서는 얻는 것이 없다.**
- 창 안에 버튼을 둘 수 없고(Media Session 재생/일시정지 정도), 화면 읽기 프로그램에는 그림일 뿐이다.
- 숨긴 탭에서는 `requestAnimationFrame`이 멈추고 타이머가 늦춰져서 표시가 멈춰 보일 수 있다.
- 결론: Document PiP만 구현한다. 사파리 지원이 꼭 필요해지면 별도 작업으로 검토한다.

### 4.5 범위 밖

브라우저 확장 프로그램, 일렉트론·네이티브 설치 프로그램, 운영체제의 "항상 위" 도구는 범위 밖이며, 앱 안에서 외부 프로그램 설치를 권하지 않는다.

## 4-1. 설치형 앱(PWA) 설계

### 4-1.1 매니페스트

- 파일 이름: **`manifest.json`**(지침의 `.webmanifest`에서 조정). 이유: 범위 밖이라 고칠 수 없는 로컬 서버 `serve.mjs`가 `.webmanifest`를 `application/octet-stream`으로 내보낸다. `.json`은 `application/json`으로 나가서 로컬과 GitHub Pages 모두 문제가 없다.
- `index.html`: `<link rel="manifest" href="manifest.json">`, `<meta name="theme-color" content="#FFF6CC" media="(prefers-color-scheme: light)">`, `<meta name="theme-color" content="#1C1A0F" media="(prefers-color-scheme: dark)">`.
- 내용(모든 경로는 매니페스트 기준 상대 경로):

```json
{
  "id": "./",
  "name": "포모도로 타이머",
  "short_name": "포모도로",
  "description": "10·20·30·50분 집중과 휴식을 번갈아 재는 타이머",
  "lang": "ko",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#FFF6CC",
  "theme_color": "#FFF6CC",
  "icons": [
    { "src": "preview.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any" }
  ]
}
```

### 4-1.2 아이콘 — 이미지 규칙 예외가 필요 없게 설계

- 블로그 카드 썸네일이 이미 **96×96 정사각형**(`index.html`의 `app-card-thumb`)이다. 그래서 `preview.svg`를 **정사각형(viewBox `0 0 512 512`) 아이콘 겸 카드 이미지**로 만든다.
- 데스크톱 크롬·엣지는 `sizes: "any"`인 SVG 아이콘으로 설치할 수 있고, 시작 메뉴·바탕화면용 크기로 알아서 변환한다. 그러므로 **192·512px PNG는 꼭 필요하지 않다.**
- 디자인: 바탕 `#FFF6CC`를 꽉 채우고(투명 금지), 남보라 `#2E3192` 굵은 원형 링, 가장자리 10% 안쪽에 배치, 글자 없음.
- **조건부 예외(사용자 승인 대상)**: Review에서 설치 제안이 뜨지 않거나 아이콘이 깨질 때만 `icon-192.png`·`icon-512.png` 추가를 요청한다. iOS `apple-touch-icon`(PNG)은 범위 밖이다.

### 4-1.3 서비스 워커 `sw.js`

- 등록: `'serviceWorker' in navigator && isSecureContext`일 때만 `navigator.serviceWorker.register('./sw.js', { scope: './' })`. 스크립트가 `apps/pomodoro/`에 있으므로 범위가 그 밖으로 나가지 않는다. `file://`이면 건너뛴다.
- 캐시 두 개(둘 다 `pomodoro-` 접두사, 블로그의 다른 캐시와 섞이지 않음):
  - `pomodoro-app-v1`: 앱 파일. `install`에서 `./`, `index.html`, `style.css`, `manifest.json`, `preview.svg`, `js/*.js`(목록 명시)를 `addAll`하고 `skipWaiting()`. `../../index.html`과 `*.md`는 캐시하지 않는다.
  - `pomodoro-font-v1`: Pretendard 글꼴(5.4.4). 미리 받지 않고 **처음 쓸 때 저장**한다.
- `activate`: `pomodoro-`로 시작하면서 현재 두 이름이 아닌 캐시만 지우고 `clients.claim()`. 다른 접두사는 건드리지 않는다.
- `fetch`:
  - 같은 출처 GET, 범위 안: 캐시 우선, 없으면 네트워크. navigate 요청이 실패하면 캐시의 `index.html`.
  - `https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/`로 시작하는 GET만: 캐시 우선, 없으면 네트워크로 받아 `response.ok`(CORS 응답)일 때 `pomodoro-font-v1`에 저장. 실패하면 그대로 실패시킨다(대체 글꼴로 표시됨).
  - 그 밖의 요청은 가로채지 않는다.
- `notificationclick`: `clients.matchAll` → 열린 앱 창 `focus()`, 없으면 `clients.openWindow('./')`.
- 개발 주의: 캐시 우선이라 고친 파일이 늦게 보일 수 있다. 버전을 올리거나 개발자 도구의 "Update on reload"를 쓴다.

### 4-1.4 "앱으로 설치" 버튼

- `beforeinstallprompt`를 `preventDefault()`로 보관하고 [앱으로 설치] 버튼을 보여 준다(기본 `hidden`). 클릭하면 `prompt()` → `userChoice` 후 숨긴다. `appinstalled`이거나 `(display-mode: standalone)`이면 숨긴다.
- 이 이벤트가 없는 브라우저에서는 숨긴 채로 두고, 설정 안 도움말에 수동 설치 방법을 적는다.

### 4-1.5 바탕화면 설치 절차(앱 안 도움말에도 요약)

1. 크롬 또는 엣지로 앱 주소를 연다(4-1.6 권장 주소).
2. [앱으로 설치] 버튼, 또는 주소창 오른쪽 설치 아이콘을 누른다. 메뉴로도 된다: 크롬은 ⋮ → "전송, 저장, 공유" → "페이지를 앱으로 설치", 엣지는 … → "앱" → "이 사이트를 앱으로 설치"(버전에 따라 이름이 조금 다를 수 있음).
3. 독립된 창으로 열리고 **윈도우 시작 메뉴**에 등록된다. 바탕화면 바로가기는 설치할 때 생기거나, `chrome://apps` / `edge://apps`에서 앱 오른쪽 클릭 → "바로가기 만들기"로 만든다. 작업 표시줄 고정도 된다.
4. 설치한 앱 창도 혼자서는 항상 위에 있지 않다. **앱 안의 [항상 위에 띄우기](Document PiP)**를 누른다.

### 4-1.6 어느 주소에서 설치할까 — 결론: **GitHub Pages 주소**

| 기준 | 로컬 `http://localhost:8000/apps/pomodoro/` | GitHub Pages `https://choi-guest.github.io/myblog/apps/pomodoro/` |
| --- | --- | --- |
| 설치 가능 | 가능(localhost는 보안 출처) | 가능(https) |
| 서버가 꺼져 있을 때 | 서비스 워커 캐시에만 기대서 열림. 캐시가 지워지면 서버를 켜기 전까지 안 열림 | 캐시로 열리고, 지워져도 인터넷만 되면 다시 받음 |
| 업데이트 | 서버를 켰을 때만 | 배포 후 다음 실행 때 |
| 저장 데이터 | `localhost:8000` 출처에 묶임. 같은 포트를 쓰는 다른 개발 프로젝트와 섞일 위험, 포트가 바뀌면 기록이 사라짐 | 출처가 고정되어 안정적 |
| 부팅 직후 | `node serve.mjs` 실행 필요 | 필요 없음 |

- 결론: 매일 쓸 앱은 **GitHub Pages에서 설치**하고, 로컬은 개발·Review 확인용으로만 쓴다. 두 주소의 설정·기록은 따로 저장된다.
- **사용자 확인 필요**: 저장소에 GitHub Pages가 켜져 있는지, 실제 주소가 위와 같은지.

### 4-1.7 규칙 예외 요약 — **Pretendard CDN 사용자 승인 완료**

| 항목 | 내용 |
| --- | --- |
| **Pretendard CDN** | 지침 규칙 "외부 라이브러리 없이"와 "`apps/pomodoro/` 밖 파일에 의존하지 않는다"에 대한 **예외**. 사용자 요구("윈도우는 Pretendard를 CDN으로")에 따른 것이고, CLAUDE.md는 CDN을 허용한다. 글꼴 CSS 하나만, 버전 고정(`v1.3.9`). 불러오지 못해도 대체 글꼴로 앱은 정상 동작한다(기능 의존 없음) |
| 이미지 파일 | 추가 없음(`preview.svg` 아이콘 겸용). PNG가 필요하다고 확인되면 그때 요청 |
| 새 파일 `manifest.json`, `sw.js` | 이미지가 아니고 앱 폴더 안이라 규칙 위반은 아님. 지침 목록에 없던 파일이라 함께 확인 |
| 서비스 워커 | 범위 `apps/pomodoro/`, `pomodoro-` 캐시만 관리. 외부 요청은 Pretendard 주소 하나만 처리 |

## 4-2. 아이폰(아이폰 14 프로, iOS 사파리) 지원 — 사용자 추가 요구

- **여는 주소**: 아이폰은 이 컴퓨터의 localhost에 접속할 수 없으므로 GitHub Pages 주소(4-1.6)로 연다.
- **홈 화면에 추가**: 사파리 공유 버튼 → "홈 화면에 추가". `index.html`에 `<meta name="apple-mobile-web-app-capable" content="yes">`, `<meta name="apple-mobile-web-app-title" content="포모도로">`, `<meta name="apple-mobile-web-app-status-bar-style" content="default">`를 넣는다. 매니페스트 `display: standalone`도 iOS가 읽는다.
  - 아이콘: iOS는 SVG 아이콘을 쓰지 않는다. `apple-touch-icon` PNG(180×180)가 있어야 제대로 된 아이콘이 나오며, 없으면 화면 캡처가 아이콘이 된다. **사용자 승인 완료**: `apple-touch-icon.png`(180×180, preview.svg와 같은 디자인: `#FFF6CC` 바탕 + `#2E3192` 굵은 링, 투명 없음)을 추가하고 `<link rel="apple-touch-icon" href="apple-touch-icon.png">`를 넣는다. 외부 도구 없이 Node(zlib)로 PNG를 직접 생성하며, 생성 스크립트는 스크래치 폴더에 둔다. 서비스 워커 캐시 목록에도 넣는다.
  - 아이폰에는 `beforeinstallprompt`가 없으므로 [앱으로 설치] 버튼 대신, iOS 사파리이고 홈 화면 앱이 아닐 때(`navigator.standalone !== true`) "공유 → 홈 화면에 추가로 설치할 수 있어요" 안내 한 줄을 보여 준다(닫기 가능, 닫음 여부 `pomodoro:iosHint` 저장).
- **화면 맞춤**: `viewport-fit=cover`를 추가하고 `env(safe-area-inset-*)`로 다이내믹 아일랜드·홈 막대 영역을 피한다. 393×852(14 프로) 세로에서 스크롤 없이 주요 요소(단계·시간·조작 버튼·집중 시간)가 보이게 한다. 입력 글자 16px 이상(확대 방지), 버튼에 `touch-action: manipulation`.
- **항상 위 창**: 아이폰은 Document PiP를 지원하지 않는다. 버튼은 4.3처럼 비활성 + 안내("아이폰에서는 항상 위 창을 쓸 수 없어요. 화면 켜두기를 써 보세요").
- **대신 "화면 켜두기"**: Screen Wake Lock API(`navigator.wakeLock.request('screen')`, iOS 16.4+)로 진행 중에 화면이 꺼지지 않게 하는 켬/끔 설정(기본 끔, 지원할 때만 보임). 탭이 다시 보이면 다시 요청하고, 일시정지·끝나면 해제한다. 데스크톱에서도 지원하면 같은 설정을 쓴다.
- **잠금·백그라운드 한계(정직하게 안내)**: 아이폰은 화면이 잠기거나 앱을 벗어나면 웹페이지의 소리와 타이머를 멈춘다. 서버 없는 웹앱은 정해진 시각에 알림을 예약할 수 없으므로, **화면이 꺼져 있으면 끝 소리·알림이 나지 않는다.** 다시 열면 타임스탬프 계산으로 시간은 정확히 맞춘다(3.3). 도움말에 "아이폰에서는 화면 켜두기를 켜고 쓰세요"를 적는다.
- **소리**: iOS는 사용자 동작 안에서 AudioContext를 `resume()`해야 하고, 무음 스위치가 켜져 있으면 Web Audio 소리가 나지 않을 수 있다. 진동 API는 iOS에 없다. 도움말에 무음 스위치 안내를 적는다.
- **알림**: 홈 화면 앱(iOS 16.4+)에서만 `Notification` 권한을 받을 수 있다. 사파리 탭에서는 알림 설정을 비활성 + 안내.

## 5. 화면 구성

### 5.1 메인 화면(모바일 우선 한 열, 최대 폭 480px 가운데 정렬)

1. **헤더**: 제목 "포모도로 타이머", [블로그로] 링크(`../../index.html`), [설정] 아이콘 버튼(`aria-label="설정 열기"`).
2. **단계 배지**: 아이콘 + 글자 "● 집중" / "☕ 짧은 휴식" / "🌿 긴 휴식", "이번 주기 2/4". 색(5.4)뿐 아니라 **글자·아이콘으로도 구분**한다.
3. **원형 진행 표시**: `index.html` 안의 인라인 `<svg>`(이미지 파일 아님). 링 트랙 + `stroke-dashoffset`으로 줄어드는 남보라 링, 가운데에 큰 MM:SS(`tabular-nums`, `clamp(3rem, 18vw, 5rem)`, 굵기 700). 아래에 "대기 중 / 진행 중 / 일시정지".
4. **조작 버튼**: [시작]↔[일시정지](▶/⏸ + 글자, 주 버튼), [초기화], [건너뛰기](보조 버튼). 모두 44px 이상.
5. **집중 시간 선택**: `fieldset` "집중 시간" + `10분 · 20분 · 30분 · 50분` 라디오 4개(1×4, 320px에서도 각 44px 이상). 아래에 "휴식: 짧은 5분 · 긴 15분" 요약과 "다음 집중부터 적용" 안내 자리.
6. **오늘 기록**: "오늘 완료한 집중 3회" + 점(●●●) 표시(10개를 넘으면 숫자만).
7. **보조 버튼 줄**: [항상 위에 띄우기](+ 미지원 안내), [앱으로 설치](지원할 때만).
8. **상태 알림 영역**: 화면에 보이지 않는 `aria-live="polite"` 영역.

- 375×600, 320×568에서 잘림이 없어야 한다. 원형 지름은 `min(70vw, 42vh, 280px)`.

### 5.2 PiP 창(260×180 기준)

- 위: 단계 배지. 가운데: MM:SS(창 높이의 약 40%). 아래: 진행 막대 + [▶/⏸] [⏭](`aria-label` "시작"/"일시정지"/"건너뛰기").
- **메인과 같은 색**(옅은 노란 바탕 + 남보라 숫자·버튼, 다크도 동일 규칙)과 같은 글꼴을 쓴다. 작은 창에서 숫자를 최대로 키우려고 링 대신 막대를 쓴다.

### 5.3 설정 대화상자(`<dialog>`, `showModal()`)

- 휴식 방식(맞춤/직접) + 짧은·긴 휴식 입력(`type="number"`, `inputmode="numeric"`, min/max, 직접일 때만 활성)
- 긴 휴식 주기(2~8), 다음 단계 자동 시작
- 소리 켬/끔 + 크기 + [소리 미리 듣기]
- 브라우저 알림 켬/끔(켤 때 권한 요청. 거부되면 안내 후 끔으로)
- 테마(시스템/라이트/다크)
- [주기 처음으로], 도움말(`<details>`: 설치·항상 위 창 사용법)
- [저장] [취소]. 값을 검증하고, 범위 밖이면 입력 옆에 오류 문구(`--error`)를 띄우고 저장하지 않는다. Esc·취소는 변경을 버린다.
- 열 때 첫 입력에 포커스, 닫을 때 [설정] 버튼으로 포커스를 돌려준다. 대화상자 바탕은 `--surface`, 뒤 배경 `::backdrop`은 반투명 남색.

### 5.4 색과 글씨체

#### 5.4.1 색 설계 원칙

- 바탕은 **옅은 노란색**, 남은 시간 숫자와 버튼은 노랑의 보색인 **파랑~남보라**로 한다.
- 단계 구분은 남보라 계열 안에서 배지 색(집중 = 남보라, 휴식 = 파랑)과 **글자·아이콘**으로 한다. 색만으로 구분하지 않는다.
- 모든 색은 `:root` CSS 변수로 둔다. 다크는 `@media (prefers-color-scheme: dark)` 안의 `:root:not([data-theme="light"])`와 `:root[data-theme="dark"]`에 같은 값을 넣는다.
- 대비 값은 WCAG 2.x 상대 휘도 공식으로 계산했다(소수 둘째 자리). 기준: 본문 4.5:1, 큰 숫자(24px 이상 또는 굵게 18.66px 이상) 3:1, 버튼 테두리·포커스 링 같은 비텍스트 3:1.

#### 5.4.2 라이트 테마

| 변수 | 값 | 쓰임 |
| --- | --- | --- |
| `--bg` | `#FFF6CC` | 전체 바탕(옅은 노랑) |
| `--surface` | `#FFFBE6` | 카드·대화상자·보조 버튼 바탕 |
| `--text` | `#2B2A3A` | 본문 글자 |
| `--text-muted` | `#6E6A55` | 보조 글자(상태 안내, 요약) |
| `--primary` | `#2E3192` | **남은 시간 숫자**, 진행 링, 주 버튼 바탕, 보조 버튼 글자·테두리 |
| `--on-primary` | `#FFFFFF` | 주 버튼 글자 |
| `--primary-hover` | `#3B3FB8` | 주 버튼 마우스 올림 |
| `--primary-pressed` | `#22246E` | 주 버튼 눌림(`:active`), 선택된 집중 시간 버튼 |
| `--secondary-pressed-bg` | `#E6E3FA` | 보조 버튼 눌림 바탕 |
| `--focus-ring` | `#4B3BC4` | `:focus-visible` 3px 외곽선, `outline-offset: 3px` |
| `--phase-focus` | `#4B3BC4` | 집중 배지 바탕(글자 `#FFFFFF`) |
| `--phase-break` | `#1F5FA8` | 휴식 배지 바탕(글자 `#FFFFFF`) |
| `--ring-track` | `#E8DCA0` | 링 트랙(장식) |
| `--error` | `#B3261E` | 입력 오류 문구 |

| 조합 | 대비 | 기준 | 결과 |
| --- | --- | --- | --- |
| `--primary` 숫자 on `--bg` | **9.80** | 3:1(큰 숫자) / 4.5:1 | 통과 |
| `--primary` on `--surface` | 10.25 | 4.5:1 | 통과 |
| `--text` on `--bg` | 12.91 | 4.5:1 | 통과 |
| `--text-muted` on `--bg` | 5.01 | 4.5:1 | 통과 |
| 흰 글자 on `--primary` | 10.66 | 4.5:1 | 통과 |
| 흰 글자 on `--primary-hover` | 8.11 | 4.5:1 | 통과 |
| 흰 글자 on `--primary-pressed` | 13.59 | 4.5:1 | 통과 |
| `--primary` on `--secondary-pressed-bg` | 8.49 | 4.5:1 | 통과 |
| 흰 글자 on `--phase-focus` | 7.72 | 4.5:1 | 통과 |
| 흰 글자 on `--phase-break` | 6.44 | 4.5:1 | 통과 |
| `--focus-ring` on `--bg` | 7.09 | 3:1(비텍스트) | 통과 |
| 진행 링 `--primary` on `--ring-track` | 7.70 | 3:1(비텍스트) | 통과 |
| `--error` on `--bg` | 6.01 | 4.5:1 | 통과 |
| `--ring-track` on `--bg` | 1.27 | 장식(기준 없음) | 트랙은 정보 없음, 진행은 링·숫자로 전달 |

- 포커스 링은 주 버튼(`#2E3192`) 바로 옆에서는 대비가 1.38로 낮다. 그래서 `outline-offset: 3px`로 링을 **노란 바탕 위에** 그린다(바탕 대비 7.09).

#### 5.4.3 다크 테마 — "노란 기운 + 보색" 유지

바탕을 검정이 아니라 **노란 기운이 도는 짙은 올리브 갈색**으로 하고, 숫자·버튼은 **밝은 페리윙클(파랑~남보라)**, 포커스 링은 노랑으로 해서 보색 관계를 유지한다.

| 변수 | 값 | 쓰임 |
| --- | --- | --- |
| `--bg` | `#1C1A0F` | 전체 바탕 |
| `--surface` | `#29261A` | 카드·대화상자 |
| `--text` | `#F4EED2` | 본문 |
| `--text-muted` | `#C9C2A0` | 보조 글자 |
| `--primary` | `#B8C0FF` | 남은 시간 숫자, 진행 링, 주 버튼 바탕 |
| `--on-primary` | `#14163D` | 주 버튼 글자 |
| `--primary-hover` | `#D2D7FF` | 마우스 올림 |
| `--primary-pressed` | `#9AA4F5` | 눌림, 선택된 집중 시간 |
| `--focus-ring` | `#FFE27A` | 포커스 외곽선(노랑) |
| `--phase-focus` | `#B8C0FF` | 집중 배지(글자 `#14163D`) |
| `--phase-break` | `#8FD0FF` | 휴식 배지(글자 `#14163D`) |
| `--ring-track` | `#4A4530` | 링 트랙 |
| `--error` | `#FFB4A8` | 오류 문구 |

| 조합 | 대비 | 결과 |
| --- | --- | --- |
| `--primary` 숫자 on `--bg` | **9.98** | 통과 |
| `--primary` on `--surface` | 8.67 | 통과 |
| `--text` on `--bg` | 14.96 | 통과 |
| `--text-muted` on `--bg` | 9.72 | 통과 |
| `#14163D` on `--primary` | 9.92 | 통과 |
| `#14163D` on `--primary-hover` | 12.30 | 통과 |
| `#14163D` on `--primary-pressed` | 7.43 | 통과 |
| `#14163D` on `--phase-break` | 10.43 | 통과 |
| `--focus-ring` on `--bg` | 13.63 | 통과 |
| `--focus-ring` on `--surface` | 11.84 | 통과 |
| 진행 링 on `--ring-track` | 5.50 | 통과 |
| `--error` on `--bg` | 10.25 | 통과 |

- 다크에서도 포커스 링은 `outline-offset: 3px`로 바탕 위에 그린다(주 버튼 위에서는 대비가 1.37로 낮음).
- 비활성 버튼(`aria-disabled`): 불투명도를 낮추는 대신 바탕 `--surface`, 글자 `--text-muted`, 점선 테두리로 표시한다(라이트 5.01 이상, 다크 9.72 이상 유지).
- PiP 창은 같은 변수와 같은 테마 규칙을 쓴다.

#### 5.4.4 글씨체

- **방침**: 애플 기기에서는 시스템 글꼴(산프란시스코 + Apple SD Gothic Neo)을 쓴다. 윈도우 등에서는 그와 비슷한 한글 글꼴 **Pretendard**를 jsDelivr CDN에서 **버전을 고정해** 불러온다.
- 불러오기(`index.html` `<head>`, PiP 문서에도 똑같이 넣음):
  - `<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>`
  - `<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" crossorigin>`
  - "dynamic subset"은 `unicode-range`로 나뉘어 있어서 **화면에 실제로 쓰인 글자 조각만** 내려받는다. 이 CSS는 `font-display: swap`이라 받는 동안 대체 글꼴로 먼저 보여 준다.
  - 정확한 경로는 Build가 jsDelivr에서 실제로 열리는지 확인한다. 열리지 않으면 같은 버전의 `static/pretendard-dynamic-subset.min.css`를 쓴다. `@latest`처럼 고정하지 않는 주소는 쓰지 않는다.
- 글꼴 순서(`--font-sans`):

```
-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo",
"Pretendard Variable", Pretendard,
"Malgun Gothic", "맑은 고딕", "Segoe UI",
system-ui, "Noto Sans KR", sans-serif
```

  - 애플 기기: `-apple-system`/`BlinkMacSystemFont`가 먼저 맞으므로 Pretendard 글꼴 파일은 **내려받지 않는다**(CSS 파일 하나만 받음).
  - 윈도우: 앞의 애플 글꼴이 없으므로 Pretendard를 쓴다. **CDN을 불러오지 못하면**(오프라인, 차단) 맑은 고딕 → Segoe UI(영문·숫자) → `system-ui` → Noto Sans KR → `sans-serif` 순서로 쓴다.
  - 안드로이드 등: Pretendard, 실패하면 `system-ui`/Noto Sans KR.
- 숫자: 시간 표시와 오늘 기록에 `font-variant-numeric: tabular-nums;`를 쓴다. 대체 글꼴에 고정 폭 숫자가 없을 때를 대비해 시간 표시 칸에 `min-width: 5ch`와 가운데 정렬을 주어 초가 바뀌어도 흔들리지 않게 한다.
- 굵기: 시간 숫자 700, 제목 700, 버튼 600, 본문 400. 한글 줄바꿈은 `word-break: keep-all`.
- **오프라인 설치 앱의 글꼴 캐시: 한다.** 서비스 워커가 Pretendard 주소(`…/pretendard@v1.3.9/` 아래)만 `pomodoro-font-v1`에 **처음 쓸 때 저장**한다(4-1.3). 미리 받지 않는 이유: 조각 파일이 수십 개(합계 수 MB)라 대부분 쓰지 않는다. 앱이 쓰는 글자는 적어서 실제로 저장되는 양은 작다. 한 번도 온라인으로 연 적 없이 오프라인으로 열면 맑은 고딕으로 보이며 기능에는 문제가 없다. 버전을 올릴 때만 `pomodoro-font-vN`을 바꾼다.

### 5.5 움직임

- `prefers-reduced-motion: reduce`이면 링 전환·버튼 애니메이션을 끈다. 그 밖에는 링 `stroke-dashoffset` 0.25s linear, 버튼 눌림 0.1s.

## 6. 조작과 접근성

### 6.1 키보드 단축키

| 키 | 동작 |
| --- | --- |
| 스페이스 | 시작/일시정지 |
| `R` | 초기화 |
| `S` | 건너뛰기 |
| `1`~`4` | 집중 10/20/30/50분 선택 |

- **가로채지 않는 경우**: `<dialog>`가 열려 있을 때, 포커스가 `button`·`input`·`select`·`textarea`·`a`·`[contenteditable]`에 있을 때, Ctrl·Alt·Meta 조합, `event.repeat`.
- 그 밖에서 스페이스를 처리할 때만 `preventDefault()`.
- 탭 순서: 헤더 → 조작 버튼 → 집중 시간 → 보조 버튼. 모든 조작 요소에 `:focus-visible`(5.4).

### 6.2 화면 읽기 프로그램

- 시간 표시는 `role="timer"`, `aria-live="off"`(매초 읽지 않음). `aria-label`은 상태가 바뀔 때만 "집중 남은 시간 24분 30초"처럼 갱신한다.
- `aria-live="polite"` 영역은 사건이 있을 때만 쓴다: 시작, 일시정지("12분 4초 남음"), 단계 전환("집중 끝. 오늘 4회 완료. 짧은 휴식 5분"), 건너뛰기, 설정 저장, PiP 미지원 안내.
- 아이콘 버튼은 모두 `aria-label`. 시작/일시정지는 라벨을 바꾼다.
- 집중 시간은 `<fieldset><legend>` + `input type="radio"`(라벨을 버튼 모양으로). 화살표 키 이동이 기본으로 동작한다.
- 시맨틱 태그: `header`, `main`, `section`(`aria-labelledby`), `footer`.

### 6.3 알림

- **탭 제목**: 진행 "24:30 집중 · 포모도로", 일시정지 "⏸ 12:04 집중 · 포모도로", 대기 "포모도로 타이머". 초가 바뀔 때만 갱신한다.
- **소리(`sound.js`)**: Web Audio 오실레이터로 합성한다(파일 없음). 집중 끝은 올라가는 음 3개(약 660→880→1320Hz, 각 0.15초), 휴식 끝은 음 2개. 짧게 페이드 인/아웃한다. AudioContext는 첫 사용자 동작에서 만들고 `resume()`한다. 미리 예약/취소(3.3).
- **브라우저 알림(`notify.js`)**: 켜져 있고 권한이 `granted`이면, 단계가 끝났을 때 문서가 숨겨져 있거나 PiP가 없을 때 보낸다. 서비스 워커가 활성이면 `registration.showNotification`, 아니면 `new Notification`. `tag: 'pomodoro'`. 문구 예: "집중 끝! 5분 쉬어요" / "휴식 끝! 다시 집중할 시간이에요".

## 7. 파일 구조와 각 역할

`apps/pomodoro/` 안에서 자체 완결한다. 외부 의존은 **Pretendard 글꼴 CSS(CDN, 승인된 예외) 하나**뿐이고, 빌드 도구·`package.json`은 없다.

```
apps/pomodoro/
├── index.html        # lang="ko", charset, viewport, manifest, theme-color(라이트/다크), Pretendard preconnect+link, 테마 선적용 인라인 스크립트, 인라인 진행 SVG, 설정 <dialog>
├── style.css         # :root 색 변수(5.4 표), 다크 덮어쓰기, --font-sans, 레이아웃, 링, 버튼 상태(hover/active/focus-visible/aria-disabled), 대화상자, .pip 범위, reduced-motion
├── manifest.json     # PWA 매니페스트(.webmanifest 대신 .json — 4-1.1)
├── sw.js             # pomodoro-app-vN(사전 캐시) + pomodoro-font-vN(Pretendard 첫 사용 시 저장), 옛 pomodoro- 캐시 정리, notificationclick
├── preview.svg       # 정사각 512 viewBox, 블로그 카드 썸네일 겸 앱 아이콘(#FFF6CC 바탕 + #2E3192 링)
├── js/
│   ├── main.js       # 진입점: 모듈 연결, DOM 그리기, 이벤트·단축키, 탭 제목, aria-live, tick 루프, visibilitychange, SW 등록
│   ├── timer.js      # 순수 상태·규칙: start/pause/reset/skip/tick/remaining/nextPhase/formatMMSS, BREAK_PRESETS, FOCUS_OPTIONS, 날짜 키 — DOM·localStorage·Date.now 직접 접근 금지(now 주입)
│   ├── pip.js        # Document PiP: 지원 판정, 열기/닫기, 글꼴·스타일·테마 복사, PiP DOM, update(view), pagehide
│   ├── sound.js      # Web Audio: 컨텍스트 준비, 합성, 예약/취소, 미리 듣기
│   ├── notify.js     # (추가) 알림 권한·발송, SW/일반 알림 분기
│   ├── install.js    # (추가) beforeinstallprompt / appinstalled / standalone 판정, [앱으로 설치] 버튼
│   └── storage.js    # localStorage 래퍼: 모두 try/catch, 읽기·검증·쓰기, 손상 시 기본값
├── plan-brief.md     # (기존) Plan 지침
└── spec.md           # 이 문서
```

- 지침의 파일 구성에서 바뀐 점과 이유: `manifest.json`·`sw.js`(PWA 필수), `notify.js`·`install.js`(역할 분리로 `main.js` 비대화 방지).
- 코드 규칙: ES 모듈, `const`/`let`, 세미콜론, 2칸 들여쓰기, UTF-8, `innerHTML` 금지(`textContent`·`createElement`), `parseInt` 금지.
- localStorage 키: `pomodoro:settings`, `pomodoro:state`, `pomodoro:today`, `pomodoro:theme`.

## 8. 블로그 카드용 정보

- **제목**: 포모도로 타이머
- **한 줄 설명**: 10·20·30·50분 집중과 휴식을 번갈아 재고, 다른 창 위에 띄워 두거나 바탕화면 앱으로 설치할 수 있는 타이머
- **링크**: `apps/pomodoro/`
- **미리보기**: 정적 이미지 `apps/pomodoro/preview.svg`(정사각, 96×96에서도 알아볼 수 있는 옅은 노란 바탕 + 굵은 남보라 링). iframe은 쓰지 않는다(키 입력·소리·PiP가 iframe 안에서 제대로 동작하지 않음). `alt="옅은 노란 바탕에 남보라 원형 진행 링이 그려진 타이머"`.
- 블로그 카드 추가는 이 계획의 범위 밖이다(Embed 단계에서 사용자 확인 후).

## 9. Review 체크리스트

### 규칙·시간
- [ ] 집중 시간은 10/20/30/50분만 고를 수 있고 기본은 30분이다(사용자 확인 결과 반영).
- [ ] 휴식이 "맞춤" 표(10→2/10, 20→5/15, 30→5/15, 50→10/20)대로 바뀌고, "직접"이면 입력값이 유지된다(사용자 확인 결과 반영).
- [ ] 집중 N회 완료마다 긴 휴식, 그 뒤 주기가 0으로 돌아간다(N=2~8).
- [ ] 진행 중 집중 시간을 바꾸면 다음 집중부터 적용된다.
- [ ] 건너뛴 집중은 오늘 횟수·주기에 포함되지 않는다.
- [ ] 자동 시작이 꺼져 있으면 대기, 켜져 있으면 이어서 진행한다. 60초 넘게 늦게 감지되면 자동 시작하지 않는다.
- [ ] (Node, 가짜 시계) 시작→10분→일시정지→1시간→재개 후 남은 시간이 정확하다.
- [ ] (Node) 끝 시각을 한참 지나서 tick해도 완료는 한 번만 기록된다.
- [ ] (Node) 23:50에 시작한 30분 집중이 다음 날 1회로 기록되고, 날짜가 바뀌면 표시가 0이 된다.
- [ ] (브라우저) 탭을 5분 넘게 숨겼다 돌아와도 남은 시간이 1초 안으로 맞고, 끝 소리가 제시각에 난다.
- [ ] 진행 중 새로고침해도 흐른 시간이 반영된 채 복원된다.

### 저장
- [ ] 설정·오늘 횟수·상태가 새로고침 후 유지된다.
- [ ] localStorage를 막거나 값이 깨져 있어도(`"abc"`, `-1`, `"10.5"`, `999999`, 잘린 JSON) 기본값으로 동작한다.
- [ ] `parseInt`를 쓰지 않고, 모든 localStorage 접근이 try/catch 안에 있다.

### 색·글씨체
- [ ] 라이트 바탕이 `#FFF6CC`, 남은 시간 숫자·주 버튼이 `#2E3192`이고, 5.4.2 표의 값과 같다.
- [ ] 다크 바탕 `#1C1A0F`, 숫자·버튼 `#B8C0FF`, 포커스 링 `#FFE27A`로 5.4.3 표와 같다. 수동 테마 전환과 시스템 설정 모두 반영된다.
- [ ] 5.4 대비 표의 조합을 도구로 다시 재서 모두 기준을 넘는다(본문 4.5:1, 큰 숫자·비텍스트 3:1).
- [ ] 주 버튼의 기본·hover·active, 보조 버튼 눌림, `:focus-visible`(offset 3px), 비활성 상태가 구분되어 보인다.
- [ ] 윈도우 크롬·엣지에서 계산된 글꼴이 Pretendard이고, 네트워크를 막으면 맑은 고딕으로 바뀌며 화면이 깨지지 않는다.
- [ ] 맥·iOS 사파리에서 시스템 글꼴로 보이고 Pretendard woff2를 받지 않는다(가능할 때 확인).
- [ ] Pretendard 주소에 버전(`@v1.3.9`)이 고정되어 있다.
- [ ] 초가 바뀔 때 시간 숫자 폭이 흔들리지 않는다(`tabular-nums`).
- [ ] 설치 앱을 한 번 온라인으로 연 뒤 오프라인으로 열어도 Pretendard로 보인다(`pomodoro-font-v1` 캐시).

### 항상 위 창
- [ ] 크롬·엣지 데스크톱에서 버튼으로 PiP가 열리고, 다른 프로그램을 클릭해도 위에 떠 있다.
- [ ] PiP의 시간·단계·버튼이 메인과 맞고, 어느 쪽에서 눌러도 양쪽에 반영된다.
- [ ] PiP에 메인과 같은 색(라이트/다크)과 글꼴이 적용된다.
- [ ] PiP를 닫으면 메인 버튼이 원래대로 돌아오고 콘솔 오류가 없다.
- [ ] 파이어폭스(또는 미지원 환경)에서 버튼이 비활성 표시되고 이유가 안내된다.
- [ ] 설치한 앱 창 안에서도 PiP가 동작한다.

### PWA
- [ ] 로컬 주소에서 크롬·엣지가 설치를 제안하고, 설치 후 시작 메뉴에 `preview.svg` 아이콘으로 등록된다(실패하면 PNG 예외 요청).
- [ ] [앱으로 설치] 버튼은 지원할 때만 보이고, 설치 후·standalone에서는 숨겨진다.
- [ ] 서버를 끈 뒤 설치한 앱이 오프라인으로 열리고 타이머가 동작한다.
- [ ] SW 범위가 `/apps/pomodoro/`이고, 블로그 메인 등 범위 밖 요청과 Pretendard 외 외부 요청을 가로채지 않으며, `pomodoro-`로 시작하지 않는 캐시는 지우지 않는다.
- [ ] 캐시 버전을 올리면 옛 `pomodoro-` 캐시가 정리된다.

### 알림
- [ ] 소리 기본 켬, 끄면 나지 않음, 미리 듣기 동작, 일시정지·건너뛰기 뒤 예약된 소리가 울리지 않는다.
- [ ] 알림은 켤 때만 권한을 요청하고, 거부하면 끔으로 돌아간다. 숨긴 탭에서 단계가 끝나면 알림이 뜬다.
- [ ] 탭 제목에 남은 시간과 단계가 표시된다.

### 화면·접근성
- [ ] 375px 폭에서 가로 스크롤이 없고, 375×600·320×568에서 잘림이 없다.
- [ ] 모든 터치 대상이 44×44px 이상이다.
- [ ] 단계가 색 외에 글자·아이콘으로도 구분된다.
- [ ] `aria-live`가 사건이 있을 때만 읽고 매초 읽지 않는다.
- [ ] 설정 `<dialog>`가 열릴 때 포커스가 들어가고, 닫힐 때 [설정] 버튼으로 돌아온다.
- [ ] 스페이스/R/S/1~4가 동작하고, 대화상자가 열렸거나 버튼·입력에 포커스가 있을 때는 가로채지 않는다.
- [ ] `prefers-reduced-motion: reduce`에서 애니메이션이 없다. `word-break: keep-all`.
- [ ] `<html lang="ko">`, charset, viewport가 있다.

### 구조
- [ ] 외부 의존은 Pretendard CDN 하나뿐이고, `package.json`이 없으며, `../../index.html` 링크 말고는 앱 폴더 밖 파일에 의존하지 않는다.
- [ ] 이미지 파일은 `preview.svg`뿐이다(승인된 예외 제외).
- [ ] `timer.js`에 DOM·localStorage·`Date.now` 직접 호출이 없고, `innerHTML`을 어디에서도 쓰지 않는다.
- [ ] 브라우저 콘솔에 오류가 없다.
