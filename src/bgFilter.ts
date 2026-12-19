/**
 * 배경 필터 변환 공식 — sharp·CSS·스튜디오가 이 파일만 참조한다.
 * brightness/contrast UI 단위는 % 오프셋 (brightness -15 → ×0.85, contrast +15 → ×1.15).
 */

export type BgFilter = {
  grayscale: boolean;
  /** 0~100. grayscale=false면 무시 */
  grayAmount: number;
  /** -50~+50 */
  brightness: number;
  /** -30~+30 */
  contrast: number;
  /** 어둡게 덮기 0~80 (%) */
  overlay: number;
};

/** night 기본값 (작업 5: 흑백·밝기 -15·대비 +15·오버레이 55) */
export const DEFAULT_BG_FILTER: BgFilter = {
  grayscale: true,
  grayAmount: 100,
  brightness: -15,
  contrast: 15,
  overlay: 55,
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function normalizeBgFilter(
  raw?: Partial<BgFilter> | null,
): BgFilter {
  const d = DEFAULT_BG_FILTER;
  if (!raw || typeof raw !== "object") return { ...d };
  return {
    grayscale: typeof raw.grayscale === "boolean" ? raw.grayscale : d.grayscale,
    grayAmount: clamp(
      typeof raw.grayAmount === "number" ? raw.grayAmount : d.grayAmount,
      0,
      100,
    ),
    brightness: clamp(
      typeof raw.brightness === "number" ? raw.brightness : d.brightness,
      -50,
      50,
    ),
    contrast: clamp(
      typeof raw.contrast === "number" ? raw.contrast : d.contrast,
      -30,
      30,
    ),
    overlay: clamp(
      typeof raw.overlay === "number" ? raw.overlay : d.overlay,
      0,
      80,
    ),
  };
}

/** CSS filter용 greyscale 계수 0~1 */
export function grayAmount01(f: BgFilter): number {
  return f.grayscale ? f.grayAmount / 100 : 0;
}

/** sharp/CSS brightness 배수 */
export function brightnessMul(f: BgFilter): number {
  return 1 + f.brightness / 100;
}

/** sharp/CSS contrast 배수 */
export function contrastMul(f: BgFilter): number {
  return 1 + f.contrast / 100;
}

/** 오버레이 불투명도 0~1 */
export function overlay01(f: BgFilter): number {
  return f.overlay / 100;
}

/** 스튜디오 미리보기용 CSS `filter` 값 */
export function cssFilterValue(f: BgFilter): string {
  const g = grayAmount01(f);
  const b = brightnessMul(f);
  const c = contrastMul(f);
  return `grayscale(${g}) brightness(${b}) contrast(${c})`;
}

/** sharp linear() 대비 오프셋 (CSS contrast와 동일 감각) */
export function contrastLinearOffset(f: BgFilter): number {
  const c = contrastMul(f);
  return -((c - 1) * 128);
}

/** 저해상도 배경을 2x 캔버스에 올릴 때 판화 선을 살리는 샤픈 */
export const BG_UPSCALE_SHARPEN = { sigma: 1.1, m1: 1.0, m2: 2.0 } as const;

/** 카드 PNG 마스터링용 미세 샤픈 */
export const CARD_MASTER_SHARPEN = { sigma: 0.65 } as const;
