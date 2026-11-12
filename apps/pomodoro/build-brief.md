# Build 서브에이전트 지침

## 역할
승인된 계획서 `apps/pomodoro/spec.md`대로 구현한다. 사용자가 확정한 것: 집중 기본 30분, 휴식은 안 B(집중에 맞춤), Pretendard CDN 사용 허락.

## 수정 범위
- 만들 파일 (spec.md 7장 그대로), 모두 `C:\Users\초이\Desktop\myblog\apps\pomodoro\` 아래:
  - `index.html`, `style.css`, `manifest.json`, `sw.js`, `preview.svg`
  - `js/main.js`, `js/timer.js`, `js/pip.js`, `js/sound.js`, `js/notify.js`, `js/install.js`, `js/storage.js`
- 위 목록 밖의 파일은 만들거나 고치지 않는다. spec.md, 지침 파일(*-brief.md), 다른 앱, 블로그 파일(index.html, css/, js/, posts/, serve.mjs), CLAUDE.md, .claude/ 수정 금지.
- git 커밋하지 않는다. 서버를 띄우지 않는다(브라우저 검증은 Review가 한다).
- 임시 테스트 스크립트는 스크래치 폴더 `C:\Users\초이\AppData\Local\Temp\claude\6f061d6ede1711a1\cacdb29a-d46d-43cb-a813-b00ff5267a11\scratchpad`에만 둔다.

## 구현 기준
- spec.md의 모든 항목 반영. spec과 다르게 해야 하면 임의로 바꾸지 말고 보고에 적는다.
- 색값은 spec 5.4.2·5.4.3 표 그대로. 글꼴 순서·Pretendard 주소는 5.4.4 그대로(버전 고정 `v1.3.9`). 주소가 실제로 열리는지 확인할 수 있으면 확인하고, 못 하면 보고에 적는다.
- 순수 HTML/CSS/JS(ES 모듈), 빌드 도구·npm·package.json 없음. 외부 의존은 Pretendard CSS 하나.
- `const`/`let`, 세미콜론, 2칸 들여쓰기, UTF-8. `innerHTML` 금지(`textContent`·`createElement`). `parseInt` 금지.
- localStorage 접근은 전부 try/catch, 읽은 값은 하나씩 형식·범위 검증, 손상 시 그 항목만 기본값.
- `timer.js`는 DOM·window·localStorage·`Date.now` 직접 접근 없는 순수 모듈(now 주입). Node에서 import할 수 있어야 한다.
- `<html lang="ko">`, charset, viewport. 색은 `:root` 변수, 다크는 `prefers-color-scheme` + `data-theme`. 375px 가로 스크롤 없음, 375×600·320×568 잘림 없음, 터치 대상 44px 이상.
- 시맨틱 태그, `aria-label`, `:focus-visible`(offset 3px), `<dialog>` 포커스 이동·복귀, `aria-live`는 사건 때만, `prefers-reduced-motion`, `word-break: keep-all`.
- 단축키는 대화상자 열림·버튼/입력 포커스·조합키·repeat일 때 가로채지 않는다.
- 서비스 워커는 범위 `./`, 캐시 이름 `pomodoro-` 접두사만 관리, 앱 파일 목록을 실제 만든 파일과 일치시킨다.
- preview.svg: 정사각 viewBox 0 0 512 512, `#FFF6CC` 꽉 찬 바탕 + `#2E3192` 굵은 링, 글자 없음.

## 자체 점검 (서버 없이)
- 모든 JS 파일에 `node --check`.
- Node에서 `js/timer.js`를 import해 가짜 시계로 확인: 기본 30분·휴식 표(10→2/10, 20→5/15, 30→5/15, 50→10/20), 4회마다 긴 휴식 후 주기 0, 일시정지·재개 정확도, 끝 시각을 한참 지나 tick해도 완료 1회, 60초 넘게 늦은 감지 시 자동 시작 안 함, 건너뛴 집중은 횟수 미포함, 진행 중 집중 시간 변경은 다음 집중부터, 23:50 시작 30분 집중이 다음 날 1회.
- storage 검증 함수에 깨진 값(`"abc"`, `-1`, `"10.5"`, `999999`, 잘린 JSON)을 넣어 기본값이 나오는지(가능하면 localStorage 가짜 객체로).
- `manifest.json`이 올바른 JSON인지.

## 보고
만든 파일 목록, spec과 달라진 점, 자체 점검 결과, Review에서 특히 봐야 할 부분.
