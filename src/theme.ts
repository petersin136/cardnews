export type ThemeName = "night" | "day" | "paper";

export const CARD = {
  width: 1080,
  height: 1350,
  square: 1080,
  safe: 96,
} as const;

/** 캡처는 표준 1080p. deviceScaleFactor 1. */
export const RENDER_SCALE = 1;

/** 저장 해상도. 피드는 1080×1350, 세로는 1080×1920. */
export const OUTPUT = {
  width: 1080,
  feedHeight: 1350,
  verticalHeight: 1920,
  square: 1080,
} as const;

export function outputSizeForMode(
  mode: "feed" | "vertical" | "square" | "shorts" | "threads",
): { w: number; h: number } {
  if (mode === "vertical" || mode === "shorts") {
    return { w: OUTPUT.width, h: OUTPUT.verticalHeight };
  }
  if (mode === "square") {
    return { w: OUTPUT.square, h: OUTPUT.square };
  }
  return { w: OUTPUT.width, h: OUTPUT.feedHeight };
}

/** 세로(9:16) 영상용 */
export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 30,
  baseHold: 2.5,
  charSec: 0.07,
  minHold: 3,
  maxHold: 7,
  crossfade: 0.4,
  zoomEnd: 1.04,
  maxDuration: 60,
} as const;

export const SHORTS_TITLE_MAX = 100;

/** 간격 단위 (px) — 요소 사이는 line-height가 아니라 이 값으로 */
export const space = {
  xs: 16,
  sm: 28,
  md: 48,
  lg: 80,
} as const;

export const themes = {
  night: {
    bg: "#121110",
    bgEdge: "#0D0C0B",
    text: "#EDE6D8",
    sub: "#9A9184",
    accent: "#C49A45",
    accentText: "#C49A45",
    line: "rgba(237,230,216,0.12)",
  },
  day: {
    bg: "#F4EEE3",
    bgEdge: "#E8E0D4",
    text: "#1E1B18",
    sub: "#6B635A",
    accent: "#9B1C1C",
    accentText: "#9B1C1C",
    line: "rgba(30,27,24,0.12)",
  },
  paper: {
    bg: "#F1EEE7",
    bgEdge: "#F1EEE7",
    text: "#1B1A18",
    sub: "#6E6A63",
    accent: "#D63A2F",
    accentText: "#B92E24",
    line: "rgba(27,26,24,0.12)",
  },
} as const;

export type ThemeColors = (typeof themes)[ThemeName];

/** 라벨·원어 고정. 한글 제목·본문은 post.typo → src/typo.ts */
export const fonts = {
  body: "MaruBuri",
  label: "Pretendard",
  display: "Pretendard",
  greek: "Noto Serif",
  hebrew: "Noto Serif Hebrew",
  greekSans: "Noto Sans",
  hebrewSans: "Noto Sans Hebrew",
} as const;

/** night / day 공통 타입 스케일 */
export const typeScale = {
  pageNumber: 32,
  handle: 32,
  lead: 34,
  coverLabel: 32,
  coverMark: 360,
  coverTitle: 70,
  coverSub: 34,
  textTitle: 54,
  textBody: 36,
  textRef: 32,
  wordOriginal: 150,
  wordPron: 36,
  wordMeaning: 58,
  wordNote: 38,
  wordRuleWidth: 40,
  wordRuleHeight: 1,
  wordOriginalPadY: 24,
  verse: 48,
  verseRef: 32,
  closingTitle: 56,
  closingCta: 32,
} as const;

/** paper 테마 전용 타입 스케일 — 수치는 여기에만 */
export const paperType = {
  cornerLabel: 30,
  coverLead: 32,
  /** 기준 150 — 넘치면 overflowFit이 축소 */
  coverTitle: 136,
  textLead: 32,
  textTitle: 68,
  textBody: 34,
  wordOriginal: 210,
  wordPron: 36,
  wordMeaning: 80,
  wordNote: 38,
  wordRuleWidth: 48,
  verse: 54,
  verseRef: 32,
  closingTitle: 76,
  closingCta: 32,
} as const;

export const lineHeight = {
  coverTitle: 1.42,
  textTitle: 1.35,
  textBody: 1.75,
  wordOriginal: 1.2,
  wordNote: 1.75,
  verse: 1.8,
  closingTitle: 1.45,
} as const;

export const paperLineHeight = {
  coverTitle: 1.02,
  textTitle: 1.2,
  textBody: 1.65,
  wordOriginal: 1.05,
  wordNote: 1.55,
  verse: 1.7,
  closingTitle: 1.15,
} as const;

/** 텍스트 블록 마지막 요소 여유 */
export const textPadBottom = "0.15em";

export const layout = {
  /** 본문 블록 시각적 중심 (카드 높이 대비) */
  visualCenter: 0.42,
  /** 커버 타이틀 세로 위치 */
  coverTitleTop: 0.55,
  /** handle 바닥 여백 */
  handleBottom: 56,
  handleOpacity: 1,
  handleWeight: 600,
  /** 하단 서명 가독용 스크림 높이 */
  handleScrimHeight: 180,
  /** closing CTA 바닥 여백 */
  ctaBottom: 176,
  /** CTA와 handle 최소 간격 */
  ctaHandleGap: 48,
  /** cover mark */
  markTop: 150,
  markRight: 96,
  markOpacity: 0.12,
  /** night 노이즈 opacity */
  noiseOpacity: 0.05,
  /** 흑백 배경 기본 strength */
  coverBgStrength: 0.55,
  slideBgStrength: 0.2,
  /** sharp: 대비·밝기 */
  bgContrast: 1.15,
  bgBrightness: 0.85,
  /** 본문 영역 휘도 상한 (0~1) */
  maxBodyLuminance: 0.18,
  overlayBoostStep: 0.1,
  overlayBoostMax: 3,
  /** 장마다 가로 위치 이동 */
  slidePanStep: 15,
} as const;

/** paper 레이아웃 — 수치는 여기에만 */
export const paperLayout = {
  noiseOpacity: 0.025,
  coverLeadTop: 0.3,
  coverLeadMaxWidth: 0.52,
  coverTitleTracking: "-0.04em",
  coverTitleMaxLines: 3,
  photoBandFeed: 0.34,
  photoBandClosing: 0.18,
  photoBandVertical: 0.38,
  coverTitleNoPhotoTop: 0.55,
  labelTracking: "0.02em",
  labelWeight: 600,
  /** paper 사진: 채도 */
  photoSaturation: 0.92,
  /** paper 기본 초점 (아래쪽 가운데) */
  defaultFocus: { x: 0.5, y: 0.72 } as const,
} as const;

/** 넘침 시 글자 크기 축소: 4%씩, 최대 80%까지 */
export const overflowFit = {
  step: 0.04,
  minScale: 0.56,
} as const;

export const THREADS_MAX_CHARS = 500;
export const THREADS_TOPIC_MAX = 50;
export const HASHTAG_MAX = 5;
export const YT_DESC_MAX_BYTES = 5000;

export function isPaper(theme: ThemeName): boolean {
  return theme === "paper";
}
