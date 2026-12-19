/** 게시물별 타이포그래피 — 기본값·클램프·CSS 매핑 */

export type FontFamilyId =
  | "notoserif"
  | "gowun"
  | "ridi"
  | "maruburi"
  | "nanummyeongjo"
  | "hahmlet"
  | "pretendard"
  | "gowundodum"
  | "ibmplex"
  | "nanumgothic";

export type Typo = {
  fontFamily: FontFamilyId;
  titleWeight: 400 | 700;
  bodyWeight: 400 | 700;
  /** 제목 줄높이 배수 */
  titleLineHeight: number;
  /** 본문 줄높이 배수 */
  bodyLineHeight: number;
  /** 자간 (em) */
  letterSpacing: number;
  /** 제목 크기 배율 */
  titleSizeScale: number;
  /** 본문·설명(note) 크기 배율 */
  bodySizeScale: number;
  /** 작은 글씨(label·lead·pron·meaning·ref·cta·handle) 배율 */
  subSizeScale: number;
};

export const FONT_FAMILY_IDS: FontFamilyId[] = [
  "notoserif",
  "gowun",
  "ridi",
  "maruburi",
  "nanummyeongjo",
  "hahmlet",
  "pretendard",
  "gowundodum",
  "ibmplex",
  "nanumgothic",
];

/** 스튜디오 드롭다운용 라벨 */
export const FONT_OPTIONS: { id: FontFamilyId; label: string }[] = [
  { id: "notoserif", label: "본명조 — 정통 성경·단행본 명조" },
  { id: "gowun", label: "고운바탕 — 단정하고 세련된 현대 명조" },
  { id: "ridi", label: "리디바탕 — 전자책 최고 가독성 바탕" },
  { id: "maruburi", label: "마루부리 — 부드러운 현대 명조" },
  { id: "nanummyeongjo", label: "나눔명조 — 클래식 출판 명조" },
  { id: "hahmlet", label: "함렛 — 묵직한 현대 에디토리얼 세리프" },
  { id: "pretendard", label: "프리텐다드 — 정교한 현대 표준 고딕" },
  { id: "gowundodum", label: "고운돋움 — 따뜻하고 차분한 돋움" },
  { id: "ibmplex", label: "IBM Plex Sans KR — 지적인 매거진 고딕" },
  { id: "nanumgothic", label: "나눔고딕 — 검증된 표준 고딕" },
];

/** typo 없을 때 적용 (docs/schema.md 와 동일) */
export const DEFAULT_TYPO: Typo = {
  fontFamily: "notoserif",
  titleWeight: 700,
  bodyWeight: 400,
  titleLineHeight: 1.32,
  bodyLineHeight: 1.6,
  letterSpacing: -0.02,
  titleSizeScale: 1.1,
  bodySizeScale: 1.15,
  subSizeScale: 1.15,
};

const FONT_CSS: Record<FontFamilyId, string> = {
  notoserif: "Noto Serif KR",
  gowun: "Gowun Batang",
  ridi: "RIDIBatang",
  maruburi: "MaruBuri",
  nanummyeongjo: "Nanum Myeongjo",
  hahmlet: "Hahmlet",
  pretendard: "Pretendard",
  gowundodum: "Gowun Dodum",
  ibmplex: "IBM Plex Sans KR",
  nanumgothic: "Nanum Gothic",
};

/** 원어 fallback은 체인 뒤에 항상 유지 */
const FALLBACK =
  '"Noto Serif", "Noto Serif Hebrew", "Noto Sans", "Noto Sans Hebrew", serif';

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function asWeight(n: unknown, fallback: 400 | 700): 400 | 700 {
  return n === 700 || n === "700" ? 700 : n === 400 || n === "400" ? 400 : fallback;
}

/** 0.05 단위로 반올림 후 클램프 */
function clampScale(n: number, min: number, max: number): number {
  const stepped = Math.round(n / 0.05) * 0.05;
  return clamp(Number(stepped.toFixed(2)), min, max);
}

export function normalizeTypo(
  raw?: Partial<Typo> | null,
  brandDefault?: Partial<Typo> | null,
): Typo {
  const base: Typo = {
    ...DEFAULT_TYPO,
    ...(brandDefault && typeof brandDefault === "object" ? brandDefault : {}),
  };
  if (!raw || typeof raw !== "object") return { ...base };

  const fam = raw.fontFamily;
  const fontFamily =
    typeof fam === "string" && FONT_FAMILY_IDS.includes(fam as FontFamilyId)
      ? (fam as FontFamilyId)
      : base.fontFamily;

  return {
    fontFamily,
    titleWeight: asWeight(raw.titleWeight, base.titleWeight),
    bodyWeight: asWeight(raw.bodyWeight, base.bodyWeight),
    titleLineHeight: clamp(
      typeof raw.titleLineHeight === "number"
        ? raw.titleLineHeight
        : base.titleLineHeight,
      1.15,
      1.6,
    ),
    bodyLineHeight: clamp(
      typeof raw.bodyLineHeight === "number"
        ? raw.bodyLineHeight
        : base.bodyLineHeight,
      1.3,
      2,
    ),
    letterSpacing: clamp(
      typeof raw.letterSpacing === "number"
        ? raw.letterSpacing
        : base.letterSpacing,
      -0.06,
      0.04,
    ),
    titleSizeScale: clampScale(
      typeof raw.titleSizeScale === "number"
        ? raw.titleSizeScale
        : base.titleSizeScale,
      0.7,
      2,
    ),
    bodySizeScale: clampScale(
      typeof raw.bodySizeScale === "number"
        ? raw.bodySizeScale
        : base.bodySizeScale,
      0.7,
      2,
    ),
    subSizeScale: clampScale(
      typeof raw.subSizeScale === "number"
        ? raw.subSizeScale
        : base.subSizeScale,
      0.7,
      2,
    ),
  };
}

export function bodyFontStack(typo: Typo): string {
  const name = FONT_CSS[typo.fontFamily] || FONT_CSS.notoserif;
  return `"${name}", ${FALLBACK}`;
}

export function cssFamilyName(id: FontFamilyId): string {
  return FONT_CSS[id];
}

export function scaleTitlePx(basePx: number, typo: Typo): number {
  return Math.round(basePx * typo.titleSizeScale);
}

export function scaleBodyPx(basePx: number, typo: Typo): number {
  return Math.round(basePx * typo.bodySizeScale);
}

export function scaleSubPx(basePx: number, typo: Typo): number {
  return Math.round(basePx * (typo.subSizeScale ?? 1.15));
}

export function titleTextStyle(typo: Typo): {
  fontFamily: string;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: string;
  wordBreak: "keep-all";
  overflowWrap: "anywhere";
} {
  return {
    fontFamily: bodyFontStack(typo),
    fontWeight: typo.titleWeight,
    lineHeight: typo.titleLineHeight,
    letterSpacing: `${typo.letterSpacing}em`,
    wordBreak: "keep-all",
    overflowWrap: "anywhere",
  };
}

export function bodyTextStyle(typo: Typo): {
  fontFamily: string;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: string;
  wordBreak: "keep-all";
  overflowWrap: "anywhere";
} {
  return {
    fontFamily: bodyFontStack(typo),
    fontWeight: typo.bodyWeight,
    lineHeight: typo.bodyLineHeight,
    letterSpacing: `${typo.letterSpacing}em`,
    wordBreak: "keep-all",
    overflowWrap: "anywhere",
  };
}
