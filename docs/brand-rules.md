# 브랜드 규칙

모든 디자인·렌더 수정은 이 문서를 따른다. **카드 수치·색은 `src/theme.ts`에만**, 스튜디오 UI 색은 `studio/public/tokens.css`에만 둔다.

## 기본 테마: Night

어두운 바탕, 금색 포인트. 한글 제목·본문 글씨체는 게시물 `typo`(또는 `brand.defaultTypo`)로 선택. 배경 사진은 전면 cover crop + 흑백·어둡게.

### 색

| 역할 | 값 |
|---|---|
| bg | `#121110` |
| text | `#EDE6D8` |
| sub | `#9A9184` |
| accent | `#C49A45` |

### 폰트

| 용도 | 폰트 | weight |
|---|---|---|
| 한글 제목·본문 | `typo.fontFamily` → Noto Serif KR / Gowun Batang / MaruBuri / Pretendard | `titleWeight` / `bodyWeight` (400\|700) |
| 라벨·페이지·핸들 | Pretendard | 600 |
| 말씀(verse) | 선택한 한글 폰트 | body(또는 paper: title) |
| 헬라어(원어) | Noto Serif | Regular/900 |
| 히브리어(원어) | Noto Serif Hebrew | Regular/900 |

- 기본 글씨체: `notoserif`(본명조). 스키마·`brand.defaultTypo` 참고
- **기울임 금지**. 외부 CDN 금지. `assets/fonts`의 `@font-face`(data URI / 스튜디오 `/fonts`)만 사용
- 원어 fallback(Noto Serif / Hebrew)은 한글 폰트와 무관하게 체인에 항상 유지
- 이모지·장식 아이콘 금지. 장식 mark(큰 숫자) 사용 가능
- 줄높이·자간은 `typo.titleLineHeight` / `bodyLineHeight` / `letterSpacing` (텍스트 잘림 금지)

### 배경 (night)

- 전면에 깐다. 컬러 사진 띠 없음
- 기본 필터 (`bg.filter`, 없으면 기본값): 흑백 켜짐 100%, 밝기 **-15**, 대비 **+15**, 어둡게 덮기 **55%**
- 표지 opacity **0.55** / 본문 장 **0.2** (`coverStrength` / `slideStrength`)
- 변환 공식은 `src/bgFilter.ts` 한곳. 스튜디오 미리보기는 같은 공식을 CSS로 즉시 반영

### 공통 레이아웃

- 안전 영역 사방 **96px** (세로 모션 영상: 위 240 · 아래 360 · 좌우 84)
- `word-break: keep-all`

## 선택 테마: Paper

`theme: "paper"`로 선택. 크림 종이·빨강 포인트·하단 컬러 사진 띠. 코드는 유지하되 기본값은 아님.

| 역할 | 값 |
|---|---|
| bg | `#F1EEE7` |
| ink | `#1B1A18` |
| sub | `#6E6A63` |
| accent | `#D63A2F` |
| accentText | `#B92E24` |

- Pretendard 800/900 제목, 원어 Noto Sans / Noto Sans Hebrew 900
- 사진은 cover·closing 하단 띠만. 흑백·오버레이 없음 (채도 0.92·약한 웜톤·약한 샤픈)
- 장식 숫자(mark) 사용하지 않음
- day 테마(`#F4EEE3` / `#9B1C1C`)도 호환용으로 유지

## 스튜디오 UI 모드

- `tokens.css`의 `[data-mode="light"]` / `[data-mode="dark"]`
- light: 바탕 `#F4F2EC`, 패널 `#FFFFFF`, 주 버튼 검정
- dark: 바탕 `#0E0D0C`, 패널 `#161513`, 포인트 `#C49A45`, 주 버튼 금색+검정 글자
- 선택은 localStorage. 최초는 `prefers-color-scheme`

## 레이아웃·클리핑 금지

텍스트와 조상에 `overflow:hidden`, 고정 height/max-height, line-clamp, clip-path, mask로 글자를 자르지 않는다. 넘침은 자동 축소만.

## 브랜드 아이덴티티

- 이름: `떡한조각 · 신승용`
- 핸들: 카드 하단 서명 `@breadpiece.sy · Seungyong Shin` (Pretendard 600, 피드 32px, 골드 핸들 + 아이보리 이름). 스튜디오 사이드바는 짧은 핸들 `@breadpiece.sy`
- 슬라이드 번호: 우측 상단 `1/6` 제거. 좌측 상단 `— 시리즈 · 01`에 통합 (인스타 캐러셀 배지와 겹치지 않음)
- 작은 글씨 기본: lead/label 32~34px, pron 36px, meaning 58px, note 38px, ref/cta 32px. `titleSizeScale`/`bodySizeScale`/`subSizeScale`는 70%~200%
- 로고: 메인 굵은 영문 `BREAD PIECE` + 하단 한글 `떡 한 조각` (그림·아이콘 없음)
- 키트: `output/_brand_kit/` (`npm run brand-kit` 또는 스튜디오 모달 재생성)

## 모바일 줄바꿈

캡션·스레드·설명은 어절을 쪼개지 않고(`keep-all`) 모바일 폭에 맞춰 줄바꿈한다. 구현은 `src/textWrap.ts`.

- 인스타 캡션 / 릴스 / 틱톡 / 쇼츠 설명: 한 줄 최대 18자(공백 포함, 원어는 시각 폭)
- Threads 각 글: 한 줄 최대 18자, 글당 500자 제한 유지
- 페이스북 / 유튜브 커뮤니티: 한 줄 최대 22자
- 문단 사이 빈 줄은 유지. 해시태그 줄은 한 줄로 둔다
- 쉼표, 연결 어미, 조사 뒤를 우선 끊고, 짧은 문장은 앞뒤 균형을 맞춘다
- 해시태그 줄을 제외하고 22자를 넘는 줄이 있으면 스튜디오가 `⚠️ 모바일 줄바꿈 필요: N번째 줄이 너무 깁니다`로 경고한다
- 빌드 출력(`caption.txt`, Threads `post_N.txt`, `upload.html`)과 스튜디오 복사 텍스트는 이 줄바꿈을 적용한 완성본이다

## 출력 채널 (플랫폼 렌더 프리셋 — 단순 리사이즈 금지)

- `01_instagram_feed` — 2030 에디토리얼 6장 PNG + caption. 1080×1350, deviceScaleFactor 1
- `02_instagram_reels` — 피드 카드와 다른 큰글씨 릴스 `reels.mp4` (1080×1920, 30fps, 무음). 사진 배경을 쓰지 않고, 움직이는 그래픽 배경과 키네틱 타이포를 쓴다
- 스튜디오 결과 탭에서 `[고화질 원본 ZIP 다운로드 (화질 손실 없음)]`으로 PNG/MP4 원본을 받는다. ZIP은 디스크에 저장하지 않고 요청 시에만 스트리밍한다
- `03_threads` — 2040 글타래 post_1~N + (선택) cover.png
- `04_facebook` — 5060 시니어 큰글씨·고대비 6장 + 장문 post.txt
- `05_youtube_shorts` — `reels.mp4`와 같은 마스터 영상을 `shorts.mp4`로 둔다
- `06_youtube_community` — 요약 카드(질문+구절) + Poll 텍스트
- `07_tiktok` — `reels.mp4`와 같은 마스터 영상을 `tiktok.mp4`로 둔다
