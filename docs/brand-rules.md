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

- 안전 영역 사방 **96px** (세로 영상: 위 250 · 아래 380 · 좌우 96)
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

## 출력 채널 (플랫폼 렌더 프리셋 — 단순 리사이즈 금지)

- `01_instagram_feed` — 2030 에디토리얼 6장 PNG + caption
- `02_instagram_reels` — 2030 세로 + A/B/C 모션 reels.mp4
- `03_threads` — 2040 글타래 post_1~N + (선택) cover.png
- `04_facebook` — 5060 시니어 큰글씨·고대비 6장 + 장문 post.txt
- `05_youtube_shorts` — 쇼츠 안전영역(하단 440·우측 140) shorts.mp4
- `06_youtube_community` — 요약 카드(질문+구절) + Poll 텍스트
- `07_tiktok` — 1020 프리텐다드 고속 tiktok.mp4 (~19초)
