import { CARD, layout, typeScale } from "./theme.js";

export type LayoutMode = "feed" | "vertical" | "square" | "shorts";

export type LayoutConfig = {
  mode: LayoutMode;
  width: number;
  height: number;
  safeX: number;
  /** 우측 안전 여백 (쇼츠 UI 버튼 등). 기본 = safeX */
  safeRight: number;
  safeTop: number;
  safeBottom: number;
  /** 글자 크기 배수 (vertical = 1.08) */
  fontScale: number;
  showChrome: boolean;
  /** 콘텐츠 밴드 세로 중앙 (px, 카드 상단 기준) */
  contentCenterY: number;
  handleBottom: number;
  ctaBottom: number;
  /** 텍스트 정렬 — 틱톡 임팩트는 center */
  textAlign: "start" | "center";
};

export const VERTICAL = {
  width: 1080,
  height: 1920,
  safeTop: 250,
  safeBottom: 380,
  fontScale: 1.08,
} as const;

/** 유튜브 쇼츠 — 하단 채널명·우측 버튼 가림 방지 */
export const SHORTS = {
  width: 1080,
  height: 1920,
  safeTop: 220,
  safeBottom: 440,
  safeRight: 140,
  fontScale: 1.12,
} as const;

export function getLayout(mode: LayoutMode = "feed"): LayoutConfig {
  if (mode === "vertical") {
    const contentH = VERTICAL.height - VERTICAL.safeTop - VERTICAL.safeBottom;
    return {
      mode,
      width: VERTICAL.width,
      height: VERTICAL.height,
      safeX: CARD.safe,
      safeRight: CARD.safe,
      safeTop: VERTICAL.safeTop,
      safeBottom: VERTICAL.safeBottom,
      fontScale: VERTICAL.fontScale,
      showChrome: false,
      contentCenterY: VERTICAL.safeTop + contentH / 2,
      handleBottom: VERTICAL.safeBottom,
      ctaBottom: VERTICAL.safeBottom + 48,
      textAlign: "start",
    };
  }

  if (mode === "shorts") {
    const contentH = SHORTS.height - SHORTS.safeTop - SHORTS.safeBottom;
    return {
      mode,
      width: SHORTS.width,
      height: SHORTS.height,
      safeX: CARD.safe,
      safeRight: SHORTS.safeRight,
      safeTop: SHORTS.safeTop,
      safeBottom: SHORTS.safeBottom,
      fontScale: SHORTS.fontScale,
      showChrome: false,
      contentCenterY: SHORTS.safeTop + contentH / 2,
      handleBottom: SHORTS.safeBottom,
      ctaBottom: SHORTS.safeBottom + 48,
      textAlign: "start",
    };
  }

  if (mode === "square") {
    return {
      mode,
      width: CARD.square,
      height: CARD.square,
      safeX: CARD.safe,
      safeRight: CARD.safe,
      safeTop: CARD.safe,
      safeBottom: CARD.safe + 40,
      fontScale: 1,
      showChrome: true,
      contentCenterY: CARD.square * layout.visualCenter,
      handleBottom: layout.handleBottom,
      ctaBottom: layout.ctaBottom,
      textAlign: "start",
    };
  }

  return {
    mode: "feed",
    width: CARD.width,
    height: CARD.height,
    safeX: CARD.safe,
    safeRight: CARD.safe,
    safeTop: CARD.safe,
    safeBottom: layout.handleBottom + 40,
    fontScale: 1,
    showChrome: true,
    contentCenterY: CARD.height * layout.visualCenter,
    handleBottom: layout.handleBottom,
    ctaBottom: layout.ctaBottom,
    textAlign: "start",
  };
}

/** 프로필 textAlign을 레이아웃에 덮어씀 */
export function withTextAlign(
  L: LayoutConfig,
  align: "start" | "center" | undefined,
): LayoutConfig {
  if (!align || align === L.textAlign) return L;
  return { ...L, textAlign: align };
}

/** 모드에 맞게 typeScale 값 스케일 */
export function ts(
  key: keyof typeof typeScale,
  fontScale: number,
): number {
  return Math.round(typeScale[key] * fontScale);
}
