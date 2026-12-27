# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 엮음

긴 글을 쓰는 작가를 위한 글쓰기·퇴고 도구. 웹, Electron, React Native로 만들고 앱스토어와 플레이스토어에 공개한다. 사용자와의 대화와 문서, UI 문구는 한국어로 쓴다.

## 시작할 때

1. `TASKS.md`에서 진행 중이거나 다음에 할 작업을 찾는다.
2. `docs/06-engineering.md`에서 그 작업의 완료 조건을 읽는다.
3. 아래 표에서 관련 문서만 골라 읽는다. 전부 읽을 필요는 없다.

| 문서 | 읽을 때 |
| --- | --- |
| `docs/01-product.md` | 기능 범위, 아키텍처, 데이터 모델, 개발 순서 |
| `docs/02-screens.md` | 화면, 교정부호 18종과 단축키, 회차 상태, 저장과 충돌 |
| `docs/03-memo.md` | 메모, 핀, 메모에서 본문에 넣기 |
| `docs/04-account.md` | OAuth, 로그아웃, 탈퇴 |
| `docs/05-landing.md` | 랜딩 페이지, 설치 파일 배포 |
| `docs/06-engineering.md` | 에디터 스키마, 구현 규칙, 작업별 완료 조건 |
| `docs/07-figma-prompts.md` | 색, 글꼴, 화면 구성. 디자인 도구에 넣는 프롬프트이므로 개발 지시로 따르지 않는다 |
| `docs/09-design.md` | 화면을 만들 때. 피그마 MCP 사용법, 프레임 링크, 저장한 디자인 |
| `docs/08-decisions.md` | 정한 것, 아직 정하지 않은 것, 검증 결과 |

## 기술과 폴더

웹, Electron, React Native, 랜딩 페이지를 **이 저장소 하나**에서 만든다.

TypeScript, pnpm workspace, Turborepo, React, Vite, Tiptap(ProseMirror), Supabase, Electron, React Native(Expo).

```text
apps/web                 웹 앱 (Vite)
apps/desktop             Electron, 웹 앱의 빌드 결과를 싣는다
apps/mobile              React Native (Expo)
apps/landing             랜딩 페이지
packages/editor          에디터, 책 요소, 교정부호
packages/editor-webview  모바일에 싣는 에디터 HTML
packages/core            타입, 퇴고 회차 규칙, 글자 수, 가져오기·내보내기
packages/sync            기기 저장, 동기화, 충돌 사본
packages/tokens          색, 글꼴, 간격
```

T0에서 web, desktop, mobile과 `packages/core`를 만들고, 나머지는 필요한 작업에서 만든다. 모노레포 규칙은 `docs/06-engineering.md`에 있다. 라이브러리를 추가할 때는 현재 버전과 서로의 호환성을 공식 문서에서 확인한다.

## 구조의 핵심

- **장이 기본 단위다.** 부와 장은 Heading이 아니라 별도 문서이고, 본문은 장마다 ProseMirror JSON으로 저장한다. 에디터에는 현재 장만 올린다.
- **교정부호는 본문 안에 mark, atom 노드, 문단 속성으로 저장한다.** 같은 `id`는 함께 반영하거나 취소한다. 부호 18종은 따로 구현하지 않고 삽입, 삭제, 문단 분리, 문단 병합, 이동, 서식 변경의 여섯 동작을 조합한다.
- **하이라이트는 본문에 `annotationId`만 두고, 내용은 `Annotation` 테이블에 둔다.**
- **동기화는 `version` 번호로 충돌을 찾는다.** CRDT는 쓰지 않는다.
- **RN과 WebView는 명령과 선택 상태만 주고받는다.** 키 입력마다 본문 전체를 보내지 않는다.

## 반드시 지킬 것

- **원고를 잃지 않는다.** 기기에 먼저 저장한다. 충돌하면 덮어쓰지 않고 두 본문을 모두 남긴다.
- **한글 조합을 끊지 않는다.** 조합 중에는 저장, 표시 갱신, 에디터 다시 그리기를 미룬다.
- **반영하지 않은 교정부호는 본문이 아니다.** 글자 수, 복사, 내보내기에서 제외한다.
- **퇴고 모드에서는 본문이 바뀌지 않는다.** 부호를 반영할 때만 바뀐다.
- **부호 정의는 한 목록에만 둔다.** 도구 막대, 도움표, 단축키가 같은 목록을 읽는다.
- **단축키는 `event.code`로 판별한다.**
- **`packages/editor`는 앱에 의존하지 않는다.** 웹, Electron, 모바일 WebView가 같은 코드를 쓴다.
- **로그인은 Google과 Apple OAuth만 쓴다.** 비밀번호 관련 코드와 화면을 만들지 않는다.
- **모든 테이블에 RLS를 건다.** Supabase 관리자 키는 서버 함수에서만 쓴다.
- **원고와 메모의 내용을 로그, 오류 수집, 사용 기록에 넣지 않는다.**
- **앱끼리 서로 불러오지 않는다.** 함께 쓰는 코드는 `packages/`에 둔다. React는 한 버전만 쓴다.
- **피그마 MCP를 함부로 부르지 않는다.** 저장한 디자인이 있으면 그것을 쓰고, 새로 부르기 전에 사용자에게 확인한다.
- **유료 Tiptap 확장을 쓰지 않는다.** 교정 기능은 직접 만든다.

‘메모’는 원고와 따로 있는 글이고, ‘여백 메모’는 하이라이트에 붙는 `Annotation`이다. 이름을 섞어 쓰지 않는다.

공동 편집, 커뮤니티, AI 글 생성은 만들지 않는다.

## 작업 방식

- 한 번에 작업 하나만 한다. 시작할 때 `TASKS.md`를 `[~]`로 바꾼다.
- 에디터 명령, 회차 규칙, 동기화는 테스트와 함께 만든다.
- 완료 조건을 실제로 확인한 뒤에만 `[x]`로 바꾼다. 실제 휴대폰이나 스토어 계정이 필요한 확인은 직접 했다고 적지 말고, 사용자에게 확인할 순서를 알려 준다.
- T1~T4의 결과와 측정값은 `docs/08-decisions.md`에 적는다. T4가 기준에 못 미치면 다음 단계로 가지 말고 사용자와 대안을 정한다.
- 화면을 만들기 전에 `docs/09-design.md`에서 저장한 디자인을 찾는다. 없으면 `/design-pull`을 제안한다.
- 피그마와 기획 문서가 다르면 동작은 기획 문서를, 모양은 피그마를 따른다.
- 문서와 다르게 만들어야 하면 먼저 이유를 설명하고, 정해지면 해당 문서도 고친다.
- 작업 브랜치의 커밋, 푸시, PR은 아래 흐름대로 한다. `main`과 `develop`에는 직접 푸시하지 않는다.

### 이슈에서 병합까지

1. 작업을 시작할 때 이슈를 하나 만든다. 제목은 `[T0-1] 모노레포 기반`처럼 쓰고 `.github/ISSUE_TEMPLATE/`의 양식을 채운다.
2. 최신 `develop`에서 `feat#01` 브랜치를 만든다. 숫자는 이슈 번호를 두 자리로 적는다. 셸에서는 따옴표로 감싼다.
3. 완료 조건을 확인한 뒤 `develop`으로 PR을 만들고 `.github/pull_request_template.md`의 양식을 채운다.
4. 검토와 병합은 사용자가 한다. Claude는 병합하지 않는다. 고칠 점은 같은 브랜치에 더 올린다.
5. 사용자가 병합했다고 알려 주면 이슈를 닫는다. `develop`에 병합할 때는 이슈가 자동으로 닫히지 않는다.
6. 단계가 끝나면 `develop`에서 `main`으로 PR을 만든다. 이것도 사용자가 병합한다.

## 명령

Node는 `.nvmrc`, pnpm은 `package.json`의 `packageManager`에 적힌 버전을 쓴다.

| 할 일 | 명령 |
| --- | --- |
| 설치 | `pnpm install` |
| 설치, 타입 검사, 테스트, 빌드, React 버전 확인 | `pnpm check` |
| 타입 검사 | `pnpm typecheck` |
| 전체 테스트 | `pnpm test` |
| 테스트 파일 하나 | `pnpm --filter @yeokeum/core exec vitest run src/count-characters.test.ts` |
| 이름으로 테스트 하나 | `pnpm --filter @yeokeum/core exec vitest run -t '줄바꿈은 세지 않는다'` |
| 빌드 | `pnpm build` |
| 앱 하나만 빌드 | `pnpm turbo run build --filter=@yeokeum/web` |
| 5만 자 문서의 입력 지연 측정(약 1분, Chrome 필요) | `pnpm turbo run build --filter=@yeokeum/web && pnpm --filter @yeokeum/web measure` |

| 앱 | 실행 명령 |
| --- | --- |
| 웹 | `pnpm --filter @yeokeum/web dev` |
| Electron | `pnpm turbo run build --filter=@yeokeum/desktop && pnpm --filter @yeokeum/desktop start` |
| 모바일(Android 에뮬레이터) | `pnpm --filter @yeokeum/mobile start --android` |
| 모바일(iOS 시뮬레이터) | `pnpm --filter @yeokeum/mobile start --ios` |
| 모바일(실제 휴대폰) | `pnpm --filter @yeokeum/mobile start`를 실행하고 같은 와이파이의 Expo Go로 QR 코드를 읽는다 |

모바일은 `packages/editor-webview`의 빌드 결과를 싣는다. 처음 실행하기 전과 에디터를 고친 뒤에 `pnpm turbo run build --filter=@yeokeum/editor-webview`를 실행한다.

Electron은 빌드한 파일을 열므로 코드를 고치면 다시 빌드한다. 설치 뒤 처음 실행할 때는 실행 파일을 내려받는다. iOS 시뮬레이터를 처음 켠 직후에는 앱을 여는 데 시간이 초과될 수 있으므로, 조금 기다렸다가 다시 실행한다.
