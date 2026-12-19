# 카드뉴스 원고 스키마

최상위 JSON (`posts/*.json`):

```json
{
  "id": "2027-01-04_hamartia",
  "series": "원어 한 단어",
  "theme": "night",
  "typo": {
    "fontFamily": "notoserif",
    "titleWeight": 700,
    "bodyWeight": 400,
    "titleLineHeight": 1.32,
    "bodyLineHeight": 1.6,
    "letterSpacing": -0.02,
    "titleSizeScale": 1.10,
    "bodySizeScale": 1.15,
    "subSizeScale": 1.15
  },
  "bg": {
    "src": "assets/backgrounds/example.jpg",
    "focus": { "x": 0.5, "y": 0.4 },
    "coverStrength": 0.55,
    "slideStrength": 0.2,
    "filter": {
      "grayscale": true,
      "grayAmount": 100,
      "brightness": -15,
      "contrast": 15,
      "overlay": 55
    }
  },
  "slides": [],
  "channels": {
    "instagram": {
      "caption": "모바일 기준 한 줄 18자 안팎으로 줄바꿈",
      "hashtags": ["태그"],
      "alt": "대체 텍스트"
    },
    "reels": { "caption": "...", "hashtags": ["태그"] },
    "threads": {
      "posts": ["글1", "글2"],
      "topic": "주제",
      "attachCover": true
    },
    "facebook": { "post": "...", "reelsCaption": "..." },
    "youtube": {
      "title": "...",
      "description": "...",
      "hashtags": ["태그"]
    },
    "community": { "text": "..." }
  },
  "verify": [
    { "claim": "검증할 주장", "how": "확인 방법" }
  ]
}
```

## bg (게시물 최상위, 선택)

| 필드 | 기본 | 설명 |
|---|---|---|
| `src` | 필수 | 원본 이미지 경로 |
| `focus` | paper: 아래 중앙 / night: attention | `center`\|`top`\|`bottom` 또는 `{ "x": 0~1, "y": 0~1 }` |
| `coverStrength` | `0.55` | night 표지 opacity (paper는 띠 전체) |
| `slideStrength` | `0.2` | night 본문장 opacity |
| `filter` | 아래 기본값 | 흑백·밝기·대비·오버레이. 없으면 기본값 적용 |

### bg.filter

| 필드 | 기본 | 범위 | 설명 |
|---|---|---|---|
| `grayscale` | `true` | boolean | 흑백 켜기 |
| `grayAmount` | `100` | 0~100 | 흑백 강도 (%). 끄면 무시 |
| `brightness` | `-15` | -50~+50 | 밝기 오프셋 (%). CSS/sharp `1 + n/100` |
| `contrast` | `15` | -30~+30 | 대비 오프셋 (%). CSS/sharp `1 + n/100` |
| `overlay` | `55` | 0~80 | 어둡게 덮기 (%) |

변환 공식은 `src/bgFilter.ts`만 사용. 스튜디오 미리보기는 동일 공식의 CSS filter.

- **night** (기본): 전면 배경. 필터 적용 후 feed/vertical/square/threads 캐시.
- **paper**: 컬러 유지. cover/closing 하단 띠만. 필터 패널 값은 저장만 하고 띠에는 흑백 처리하지 않음.

슬라이드별 `bg` (선택):

| 필드 | 설명 |
|---|---|
| `position` | 예 `"30% 50%"`. 없으면 장마다 가로 15%씩 이동 |
| `strength` | 이 장만 opacity 덮어쓰기 |
| `off` | `true`면 이 장에서 배경 이미지 끄기 |

## theme

- `night` (기본) | `paper` (선택) | `day` (호환)

## typo (게시물 최상위, 선택)

글씨체·굵기·줄높이·자간. 없으면 `brand.config.json`의 `defaultTypo`, 그것도 없으면 아래 기본값.

| 필드 | 기본 | 범위 | 설명 |
|---|---|---|---|
| `fontFamily` | `notoserif` | 아래 10종 | 한글 본문·제목 글씨체 |
| `titleWeight` | `700` | `400` \| `700` | 제목 굵기 |
| `bodyWeight` | `400` | `400` \| `700` | 본문 굵기 |
| `titleLineHeight` | `1.32` | `1.15`~`1.60` | 제목 줄높이 배수 |
| `bodyLineHeight` | `1.60` | `1.30`~`2.00` | 본문 줄높이 배수 |
| `letterSpacing` | `-0.02` | `-0.06`~`0.04` | 자간 (em) |
| `titleSizeScale` | `1.10` | `0.70`~`2.00` (0.05) | 제목 크기 배율 |
| `bodySizeScale` | `1.15` | `0.70`~`2.00` (0.05) | 본문·`word.note` 크기 배율 |
| `subSizeScale` | `1.15` | `0.70`~`2.00` (0.05) | 작은 글씨(label·lead·pron·meaning·ref·cta·handle) 배율 |

폰트 매핑 (10종):

| id | CSS family |
|---|---|
| `notoserif` | Noto Serif KR |
| `gowun` | Gowun Batang |
| `ridi` | RIDIBatang |
| `maruburi` | MaruBuri |
| `nanummyeongjo` | Nanum Myeongjo |
| `hahmlet` | Hahmlet |
| `pretendard` | Pretendard |
| `gowundodum` | Gowun Dodum |
| `ibmplex` | IBM Plex Sans KR |
| `nanumgothic` | Nanum Gothic |

원어(헬라·히브리)는 선택한 한글 폰트와 무관하게 Noto Serif / Noto Serif Hebrew(paper: Noto Sans) fallback을 유지한다. CDN 없이 `assets/fonts/` 로컬 `@font-face`(data URI)만 사용.

`brand.config.json`의 `defaultTypo`는 새 글·`typo` 누락 시 기준값. 스튜디오에서 「이 글씨 설정을 전체 기본값으로 저장」으로 갱신 가능.

## slides[]

공통 선택 필드:

- `lead` — 제목 위 안내 문구 (Pretendard 26px, accent)

### cover

| 필드 | 필수 | 설명 |
|---|---|---|
| `label` | O | 좌상단 `— label` |
| `title` | O | 본 제목. `\n`, `[강조]` 지원 |
| `mark` | | 장식용 큰 글자 (Noto Serif) |
| `sub` | | 제목 아래 보조 문장 |
| `bg` | | 배경 이미지 경로. 빈 문자열이면 테마 그라데이션 |
| `lead` | | |

### text

| 필드 | 필수 | 설명 |
|---|---|---|
| `title` | O | |
| `body` | O | 문단 배열 |
| `ref` | | 본문 바로 아래 출처 |
| `lead` | | |

### word

| 필드 | 필수 | 설명 |
|---|---|---|
| `original` | O | 원어 |
| `lang` | O | `greek` \| `hebrew` |
| `pron` | O | 발음 |
| `meaning` | O | 뜻 |
| `note` | O | 설명 |
| `lead` | | |

### verse

| 필드 | 필수 | 설명 |
|---|---|---|
| `verse` | O | 본문 |
| `ref` | O | 출처 |
| `lead` | | |

### closing

| 필드 | 필수 | 설명 |
|---|---|---|
| `title` | O | |
| `body` | O | 문단 배열 |
| `cta` | O | 하단 행동 유도 |
| `lead` | | |

## 텍스트 규칙

- `\n` — 줄바꿈
- `[텍스트]` — accent 색
- `"` / `'` — 자동으로 `“ ”` / `‘ ’` 변환
- 헬라어(U+0370–03FF, U+1F00–1FFF) → `<span class="greek">`
- 히브리어(U+0590–05FF) → `<span class="hebrew" dir="rtl">`

## channels

| 필드 | 제약 | 출력 |
|---|---|---|
| `instagram.caption` + `hashtags[]` | hashtags **최대 5** | `01_instagram_feed/` |
| `instagram.alt` | 선택 | `01_instagram_feed/alt.txt` |
| `reels.caption` + `hashtags[]` | hashtags **최대 5** | `02_instagram_reels/` + `reels.mp4` |
| `threads.posts[]` | 각 **500자 이하**, **1~4개** | `03_threads/post_N.txt` |
| `threads.topic` | **50자 이하** | `03_threads/topic.txt` |
| `threads.attachCover` | 기본 `true` | `true`면 `cover.png` 1장만. **카드 6장은 넣지 않음** |
| `facebook.post` | 5060 장문 칼럼 | `04_facebook/post.txt` (이미지는 **시니어 큰글씨 전용 렌더**) |
| `facebook.reelsCaption` | 선택 | `04_facebook/reels_caption.txt` |
| `youtube.title` | **100자 이하** | `05_youtube_shorts/title.txt` |
| `youtube.description` | **5,000 UTF-8 바이트** | `05_youtube_shorts/description.txt` |
| `youtube.hashtags[]` | 설명 끝에 포함 | |
| `community.text` | | `06_youtube_community/community.txt` |
| `community.pollQuestion` | 선택 (없으면 표지·맺음말 폴백) | `poll_question.txt` |
| `community.pollOptions[]` | 선택 2~4개 | `poll_options.txt` |
| `tiktok.caption` | 선택 (없으면 `reels.caption` 폴백) | `07_tiktok/caption.txt` |
| `tiktok.hookText` | 선택 — 첫 장면 상단 훅 | `07_tiktok/hook.txt` |
| `tiktok.hashtags[]` | 선택 (없으면 reels 해시태그) | |

### 플랫폼 렌더 프리셋 (단순 리사이즈 아님)

| 폴더 | 타겟 | 차별화 |
|---|---|---|
| `01_instagram_feed` | 2030 | 에디토리얼 명조·조판 유지. 1080×1350, deviceScaleFactor 1 |
| `02_instagram_reels` | 2030 | 피드와 다른 큰글씨 릴스, 1080×1920, 30fps, 무음 |
| `03_threads` | 2040 | 표지 1장 + post_1~3 |
| `04_facebook` | 5060 | 제목 +22%·본문 +25%·굵기 700·오버레이 ≥75% |
| `05_youtube_shorts` | 3060 | 릴스 마스터와 같은 `shorts.mp4` |
| `06_youtube_community` | 전체 | 요약 카드(질문+구절) + Poll 텍스트 |
| `07_tiktok` | 1020 | 릴스 마스터와 같은 `tiktok.mp4` |

### 구스키마 호환

`facebook.text`, `youtube.shorts_title` / `shorts_description` / `community` / `youtube.communityPoll` 형식도 읽으면 자동 변환한다. 원본 JSON 파일은 바꾸지 않는다.

레이아웃 좌표는 1080 기준이고, Playwright `deviceScaleFactor: 1`로 피드 1080×1350, 정사각 1080×1080 PNG를 저장한다. 배경은 lanczos3 업스케일 후 샤픈한다. 빌드 시 `output/{id}/`를 비우고 `status.json`만 복원한다.

영상은 HTML 타임라인(`window.__setTime`)으로 1080×1920, 30fps, H.264 CRF 18, 무음(`-an`) 마스터 1개만 만든다. 피드 사진과 카드 조판을 쓰지 않고, 매 프레임 움직이는 그래픽 배경과 키네틱 타이포로 큰 글씨 비트를 읽을 수 있는 길이로 둔다. 안전 영역은 위 250·아래 420·좌우 72. 쇼츠·틱톡은 이 파일을 복사한다.

## verify[]

`checklist.txt`에 `[ ] {claim} — {how}` 형식으로 출력. `upload.html`에도 표시.
