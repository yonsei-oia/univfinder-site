# 27F 공개 전후 학생 사이트 기능 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 공개일 이후 변경만 'Updated'로 표시하고(카드 배지 + 상세 상단 파란 상자), 학기 드롭다운을 더하고(12/14 배포), 직접 링크로 들어오면 단독 상세 페이지를 보여 준다(12/16~17 배포).

**Architecture:** 순수 로직은 기존 패턴대로 `lib/term.js`(TermLib), `lib/hashroute.js`(HashRoute), `index.src.html`의 UF-PURE 블록(UF)에 두고 Node 테스트로 고정한다. 화면은 `index.src.html`의 JSX만 고치고 `npm run build`로 `index.html`을 만든다. 백오피스는 고치지 않는다.

**Tech Stack:** React(UMD) + JSX(빌드 시 Babel standalone), node:test.

**Spec:** `docs/specs/2026-12-13-27f-launch-features-design.md`

## Global Constraints

- 작업 폴더 `D:\projects\oia\20-1-univfinder-site`, 브랜치 `main`(정본). 커밋은 로컬만, push·Netlify 배포는 대표 승인 후.
- `index.html`은 손으로 고치지 않는다. `2027S/`에서 `npm run build`.
- 화면 문구는 `t('English sentence')`로 쓰고 `lib/i18n.js` KO 사전에 한국어를 넣는다(테스트가 누락을 잡는다). 한국어 화면의 OIA는 "국제처".
- 이모지 금지. 링크는 새 창. 텍스트 잘림 금지(320~1600px).
- 기준일: `YYF` → `20(YY-1)-12-15`, `YYS` → `20(YY-1)-06-15`. 계절학기(/seasonal/)는 기존 60일 규칙 그대로.
- 정규 학기 표시 기간: 기준일 이후 기록 전부(학기 내내, A안).
- 드롭다운: current_term + archived_terms, 최신이 위, upcoming 제외, 선택지 1개 이하면 숨김. 이동은 `/<학기>/`.
- 단독 페이지: 첫 로딩 때 주소에 `#/slug`가 있고 그 학교가 있을 때만. 사이트 안 카드 클릭은 모달 그대로.

## Review Focus

- meta.json을 못 받은 경우(날짜 규칙 비상 모드, `boot.meta` 없음): 드롭다운은 숨고 화면은 깨지지 않는다. → Task 3 테스트 `termSwitcherOptions(null)`.
- 날짜 형식이 아닌 기록(`date` 빈칸·이상값): 'Updated'로 세지 않는다. → Task 2 테스트.
- 미래 날짜 기록(빌드 시계 오차): 표시하지 않는다(오늘 이후 제외). → Task 2 테스트.
- 보관 학기 화면(archived): 그 학기 공개일 이후 기록으로 표시하며 오류가 없다. → Task 4 수동 확인.
- 단독 페이지에서 없는 slug: 목록으로 보인다. → Task 5 테스트.

---

### Task 1: 학기 공개일 `TermLib.publishDate`

**Files:** Modify `2027S/lib/term.js`, Test `2027S/tests/term.test.js`

**Interfaces:** Produces `TermLib.publishDate(code: string) -> 'YYYY-MM-DD' | null`

- [ ] Step 1: 실패 테스트 `publishDate: 공개일은 6/15·12/15 전환 규칙에서 나온다`
  - `publishDate('27F') === '2026-12-15'`, `publishDate('27S') === '2026-06-15'`, `publishDate('28S') === '2027-06-15'`, `publishDate('26Su') === null`, `publishDate('') === null`
  - 그리고 `codeFromYmd`와 일치: `codeFromYmd(2026,12,15) === '27F'`, `codeFromYmd(2026,6,15) === '27S'`
- [ ] Step 2: `node --test tests/term.test.js` → FAIL(publishDate 없음)
- [ ] Step 3: 구현하고 TermLib 내보내기 목록에 추가
- [ ] Step 4: 같은 명령 → PASS
- [ ] Step 5: 커밋 `feat(site): TermLib.publishDate — 학기 공개일`

### Task 2: 공개일 이후 기록만 New/Updated (UF-PURE)

**Files:** Modify `2027S/index.src.html` (UF-PURE 블록 1388~1467, `mapMasterRow` 2119), Test `2027S/tests/uf-pure.test.js`

**Interfaces:**
- Consumes: `TermLib.publishDate`
- Produces: `UF.sinceEntries(entries, since: 'YYYY-MM-DD', nowMs) -> entries` (since 이상·오늘 이하·날짜 형식인 것만, 최신순), `UF.deriveLabels(scholarship, entries, nowMs, since?)` — since가 있으면 60일 창 대신 `sinceEntries` 기준. since 없으면 기존 동작(계절학기).

- [ ] Step 1: 실패 테스트 `deriveLabels: since가 있으면 공개일 이후 기록만, 기간 제한 없음`
  - now = 2027-05-01. entries `[{kind:'changed',date:'2026-12-10'}]`, since `'2026-12-15'` → `Updated` 없음.
  - `[{kind:'changed',date:'2026-12-20'}]` → `['Updated']` (60일 넘었어도).
  - `[{kind:'added',date:'2026-12-16'}]` → `['New']`.
  - `[{kind:'changed',date:''}]`, `[{kind:'changed',date:'2027-06-01'}]`(미래) → 없음.
  - since 없이 부르면 기존 60일 동작(기존 테스트 그대로 통과).
  - `sinceEntries` 최신순 정렬 확인.
- [ ] Step 2: `node --test tests/uf-pure.test.js` → FAIL
- [ ] Step 3: 구현. 날짜 비교는 `YYYY-MM-DD` 문자열(정규식 `^\d{4}-\d{2}-\d{2}$`), 오늘은 KST 기준 `nowMs`에서 만든 문자열. `mapMasterRow`의 `UF.deriveLabels(..., Date.now())`에 `TermLib.publishDate(SEMESTER_CODE)`를 넘긴다(정규 학기만; 계절 경로 2591~ 은 건드리지 않음).
- [ ] Step 4: PASS
- [ ] Step 5: 커밋 `feat(site): 정규 학기 New/Updated는 학기 공개일 이후 기록만(학기 내내)`

### Task 3: 화면 — 카드 배지 날짜, 상세 상단 파란 상자

**Files:** Modify `2027S/index.src.html` (`LABEL_STYLES.Updated`, `UniversityCard`, `DetailModal` yz-meta 아래, CSS), `2027S/lib/i18n.js`

**Interfaces:** Consumes `UF.sinceEntries`, `UF.describeEntry(entry, tr)`, `TermLib.publishDate`.

- [ ] Step 1: 실패 테스트(i18n.test.js가 새 문구의 KO 누락을 잡는지 먼저 확인) — 새 문구: `'Updated since {date}'`(KO `'{date} 이후 업데이트'`), `'Updated {date}'`(KO `'{date} 업데이트'`).
- [ ] Step 2: 구현
  - `LABEL_STYLES.Updated` = 파란 바탕 흰 글자(`#1d6fd1`/`#ffffff`, 테두리 없음).
  - 카드: `Updated` 배지 옆에 마지막 변경일 `MM/DD`(가장 최근 since 기록). 배지 문구는 `t('Updated {date}', {date})`.
  - 상세: `yz-meta` 바로 아래, since 기록이 있을 때만 `<section className="yz-updated">` 제목 `t('Updated since {date}', {date: 'Dec 15'/'12월 15일'})`, 줄마다 `MM/DD · describeEntry(e, t)`. 파란 왼쪽 선 + 연한 파란 바탕.
- [ ] Step 3: `node --test tests` 전체 PASS
- [ ] Step 4: 커밋 `feat(site): 공개 이후 변경 — 카드 배지 날짜, 상세 상단 파란 상자 (EN/KO)`

### Task 4: 학기 드롭다운

**Files:** Modify `2027S/lib/term.js`, `2027S/index.src.html`(머리글 `lang-switch` 옆, CSS), `2027S/lib/i18n.js`, Test `2027S/tests/term.test.js`

**Interfaces:** Produces `TermLib.termSwitcherOptions(meta) -> [{ code, kind: 'current'|'archived' }]`

- [ ] Step 1: 실패 테스트 `termSwitcherOptions`
  - `{current_term:'27F', archived_terms:['27S'], upcoming_terms:['28S']}` → `[{code:'27F',kind:'current'},{code:'27S',kind:'archived'}]`
  - archived 순서가 섞여 있어도 최신이 위: `archived_terms:['26F','27S']` → 27S, 26F 순
  - `{current_term:'27S', closed_terms:['27S'], archived_terms:[]}` → 1개
  - `null`, `{}` → `[]`
- [ ] Step 2: FAIL 확인 → 구현(학기 순서 키: 연도×10 + S 1, Su 2, F 3, W 4) → PASS
- [ ] Step 3: 화면: `boot.meta`에서 옵션을 만들고 2개 이상일 때만 `<select aria-label={t('Term')}>`. 표시 `semesterCodeToFullName(code)` + ` (${t('current')})`/` (${t('archived')})`. 선택값 = 지금 학기(`SEMESTER_CODE`). 바꾸면 `window.location.href = '/' + code + '/'`. KO: Term=학기, current=현재, archived=보관.
- [ ] Step 4: `npm run build`, `node --test tests` PASS, `node ../tools/dev-server.cjs`로 로컬 확인: 미러 사본(meta 수정본 current 27F/archived 27S)에서 드롭다운 2개, 원본 meta에서 숨김. 320·768·1280px, EN/KO에서 머리글 겹침 없음.
- [ ] Step 5: 커밋 `feat(site): 학기 드롭다운 — 현재·보관 학기 (선택지 1개면 숨김)`

**12/14 배포 지점:** Task 1~4 뒤 대표 승인 → push → Netlify 배포 → 운영 확인(드롭다운 숨김 상태, `/27S/` 마감 화면 정상 — 6/15 이후 변경 배지가 보이는 것이 규칙대로다. 27F의 Updated 0·New 8은 학기 전환 사본으로 로컬에서 확인 완료). 운영매뉴얼 6절에 확인 2줄 추가(백오피스 repo, 별도 승인).

### Task 5: 직접 링크로 들어온 단독 상세 페이지 (12/16~17)

**Files:** Modify `2027S/lib/hashroute.js`, `2027S/index.src.html`(`DetailModal` 몸통을 `DetailBody`로 분리, App에 단독 모드), `2027S/lib/i18n.js`, Test `2027S/tests/hashroute.test.js`

**Interfaces:** Produces `HashRoute.standaloneSlug(hashAtLoad: string, slugs: string[]) -> string | null`

- [ ] Step 1: 실패 테스트: `standaloneSlug('#/padua', ['padua']) === 'padua'`, `('#/nope', ['padua']) === null`, `('', [...]) === null`, `('#/', [...]) === null`
- [ ] Step 2: FAIL → 구현 → PASS
- [ ] Step 3: 화면: App 첫 렌더 때 `location.hash`를 한 번 저장(useState 초기값). 데이터가 오면 `standaloneSlug`로 정한다. 단독이면 머리글 아래에 [← `t('All universities')`] 버튼 + `DetailBody`(모달과 같은 커버·메타·4탭·Updated 상자, 이전/다음 없음)만 그린다. 버튼 = `history.replaceState`로 hash 제거 + 단독 해제 → 평소 목록. 단독 해제 뒤 카드 클릭은 모달.
- [ ] Step 4: `npm run build`, 전체 테스트 PASS, 로컬: `/27F/#/<slug>` 직접 열기 → 단독, 버튼 → 목록, 카드 클릭 → 모달, 없는 slug → 목록. 320·1280px EN/KO.
- [ ] Step 5: 커밋 `feat(site): 직접 링크(#/slug)로 들어오면 그 학교만 보이는 페이지 — 사이트 안 클릭은 모달 그대로`
