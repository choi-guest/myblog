# Codex 리뷰 지침 – 포모도로 타이머

## 목적
`apps/pomodoro/`의 코드를 ChatGPT(Codex) 관점에서 독립적으로 리뷰하고, 결과를 `apps/pomodoro/chatgpt-review.md`에 작성한다.

## 참고 자료
- `apps/pomodoro/review.md`: Claude가 작성한 기존 리뷰. 이미 지적된 내용은 반복하지 않는다. 기존 지적 중 판단이 틀렸다고 보는 항목이 있으면 근거와 함께 따로 적는다.
- `apps/pomodoro/spec.md`: 요구사항(특히 2장 규칙, 3장 정확도, 4장 항상 위 창, 4-1 PWA, 4-2 아이폰, 5.4 색·글꼴).

## 리뷰 대상
`apps/pomodoro/index.html`, `style.css`, `manifest.json`, `sw.js`, `js/*.js`

## 중점
- 타이머 상태 전이(일시정지·재개·건너뛰기·자동 시작·늦은 감지), 새로고침 복원, 여러 탭 동기화, 자정 처리
- Web Audio 예약/취소, Wake Lock 해제, Document PiP 열기·닫기·리스너 누수
- 서비스 워커: 범위, 캐시 목록과 실제 파일 일치, 옛 캐시 정리, 외부 요청 처리, 업데이트 흐름
- 아이폰 사파리·홈 화면 앱에서의 동작(안전 영역, 판정 방식, 비활성 안내)
- 모바일·터치, 접근성(dialog 포커스, aria-live, 단축키 예외)
- localStorage 예외 처리와 손상된 저장값, 보안(innerHTML 등)
- spec 불일치

## 작성 형식 (chatgpt-review.md, 한국어)
1. 요약: 전체 판정과 핵심 문제
2. 발견한 문제: 심각도(높음/중간/낮음), 위치(`파일:줄`), 설명과 재현 조건, 수정 제안
3. 기존 review.md와 의견이 다른 항목(있으면)

## 수정 범위 (엄수)
- 새로 만들 수 있는 파일은 `apps/pomodoro/chatgpt-review.md` 하나뿐이다.
- 다른 파일은 절대 수정·삭제·생성하지 않는다. 코드는 고치지 말고 리뷰만 한다.
- git 명령으로 커밋, 브랜치 변경, 되돌리기를 하지 않는다.
- 필요하면 `node`로 모듈을 import해 로직을 시험해도 된다. 임시 파일은 프로젝트 폴더 밖에 만든다.

## 인코딩 주의 (Windows PowerShell 5.1)
- 모든 파일은 UTF-8이다. `Get-Content`를 쓸 때는 반드시 `-Encoding UTF8`을 붙인다. 그렇지 않으면 한글이 깨진다.
- 리뷰 파일은 apply_patch 같은 파일 편집 도구로 UTF-8로 작성한다. PowerShell 리디렉션(`>`)이나 `Set-Content`로 쓰지 않는다.
