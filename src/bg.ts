import fs from "node:fs";
import path from "node:path";
import sharp, { type Sharp } from "sharp";
import { root } from "./fonts.js";
import {
  BG_UPSCALE_SHARPEN,
  brightnessMul,
  contrastLinearOffset,
  contrastMul,
  grayAmount01,
  normalizeBgFilter,
  overlay01,
  type BgFilter,
} from "./bgFilter.js";
import { CARD, RENDER_SCALE, VIDEO, layout, paperLayout, isPaper } from "./theme.js";
import type { LayoutMode } from "./layoutMode.js";
import type { FocusPoint, Post, PostBg, ResolvedBg, Slide, SlideBg } from "./types.js";

export type BgSizeKey = "feed" | "vertical" | "square" | "threads" | "band_feed" | "band_vertical" | "band_closing" | "band_square";
export type BgCache = Record<string, Buffer>;

function sizeFor(mode: LayoutMode | "threads"): {
  w: number;
  h: number;
  key: BgSizeKey;
} {
  if (mode === "vertical" || mode === "shorts") {
    return { w: VIDEO.width, h: VIDEO.height, key: "vertical" };
  }
  if (mode === "square") {
    return { w: CARD.square, h: CARD.square, key: "square" };
  }
  if (mode === "threads") {
    return { w: CARD.width, h: CARD.height, key: "threads" };
  }
  return { w: CARD.width, h: CARD.height, key: "feed" };
}

function isPointFocus(focus: PostBg["focus"]): focus is FocusPoint {
  return Boolean(focus && typeof focus === "object" && "x" in focus);
}

function resolveFocus(focus: PostBg["focus"] | undefined, paper: boolean): PostBg["focus"] {
  if (focus) return focus;
  if (paper) return { ...paperLayout.defaultFocus };
  return undefined;
}

function encodeCrop(img: Sharp, format: "jpeg" | "png"): Promise<Buffer> {
  const sharpened = img.sharpen(BG_UPSCALE_SHARPEN);
  if (format === "png") {
    return sharpened
      .png({ compressionLevel: 6, adaptiveFiltering: true, palette: false })
      .toBuffer();
  }
  return sharpened.jpeg({ quality: 95 }).toBuffer();
}

/** 원본 → 흑백·대비·밝기 → 지정 비율 cover crop (lanczos3 + 샤픈) */
export async function cropCover(
  greyscale: Buffer,
  w: number,
  h: number,
  focus: PostBg["focus"],
  format: "jpeg" | "png" = "jpeg",
): Promise<Buffer> {
  const resizeOpts = {
    kernel: sharp.kernel.lanczos3,
  } as const;

  if (isPointFocus(focus)) {
    const meta = await sharp(greyscale).metadata();
    const iw = meta.width || w;
    const ih = meta.height || h;
    const scale = Math.max(w / iw, h / ih);
    const sw = Math.min(iw, Math.round(w / scale));
    const sh = Math.min(ih, Math.round(h / scale));
    let left = Math.round(focus.x * iw - sw / 2);
    let top = Math.round(focus.y * ih - sh / 2);
    left = Math.max(0, Math.min(iw - sw, left));
    top = Math.max(0, Math.min(ih - sh, top));
    return encodeCrop(
      sharp(greyscale)
        .extract({ left, top, width: sw, height: sh })
        .resize(w, h, resizeOpts),
      format,
    );
  }

  if (focus === "top" || focus === "bottom" || focus === "center") {
    const gravity =
      focus === "top"
        ? "centre top"
        : focus === "bottom"
          ? "centre bottom"
          : "centre";
    return encodeCrop(
      sharp(greyscale).resize(w, h, {
        fit: "cover",
        position: gravity,
        ...resizeOpts,
      }),
      format,
    );
  }

  return encodeCrop(
    sharp(greyscale).resize(w, h, {
      fit: "cover",
      position: sharp.strategy.attention,
      ...resizeOpts,
    }),
    format,
  );
}

/** 원본에 bg.filter 적용 (공식은 bgFilter.ts) */
export async function applyBgFilter(
  src: string | Buffer,
  filter?: Partial<BgFilter> | null,
): Promise<Buffer> {
  const f = normalizeBgFilter(filter);
  const g = grayAmount01(f);
  const bright = brightnessMul(f);
  const cont = contrastMul(f);
  const linOff = contrastLinearOffset(f);

  let base = await sharp(src).rotate().toBuffer();

  if (g >= 0.999) {
    base = await sharp(base).greyscale().toBuffer();
  } else if (g > 0.001) {
    const gray = await sharp(base).greyscale().ensureAlpha(g).png().toBuffer();
    base = await sharp(base)
      .composite([{ input: gray, blend: "over" }])
      .toBuffer();
  }

  return sharp(base)
    .linear(cont, linOff)
    .modulate({ brightness: bright })
    .toBuffer();
}

/** @deprecated applyBgFilter + DEFAULT_BG_FILTER 사용 */
export async function preprocessGreyscale(srcAbs: string): Promise<Buffer> {
  return applyBgFilter(srcAbs, null);
}

/** paper: 컬러 유지 · 채도 0.92 · 약한 웜톤 · 약한 샤픈 */
export async function preprocessPaperColor(srcAbs: string): Promise<Buffer> {
  return sharp(srcAbs)
    .rotate()
    .modulate({ saturation: paperLayout.photoSaturation, brightness: 1.01 })
    .recomb([
      [1.02, 0.015, 0],
      [0.01, 1.0, 0],
      [0, 0.005, 0.97],
    ])
    .sharpen({ sigma: 0.55, m1: 0.4, m2: 0.25 })
    .toBuffer();
}

/** 원본 → 흑백·대비 → cover crop 캐시 (메모리 버퍼, 디스크 _bg 없음) */
export async function prepareBgCache(
  post: Post,
  _outDir?: string,
): Promise<BgCache | null> {
  if (!post.bg?.src) return null;
  const srcAbs = path.isAbsolute(post.bg.src)
    ? post.bg.src
    : path.join(root, post.bg.src);
  if (!fs.existsSync(srcAbs)) {
    console.warn(`배경 이미지 없음 → 단색: ${post.bg.src}`);
    return null;
  }

  const paper = isPaper(post.theme);
  const focus = resolveFocus(post.bg.focus, paper);
  const out: BgCache = {};

  if (paper) {
    const colorBuf = await preprocessPaperColor(srcAbs);
    const bandSpecs: { key: string; w: number; h: number }[] = [
      {
        key: "band_feed",
        w: CARD.width * RENDER_SCALE,
        h: Math.round(CARD.height * paperLayout.photoBandFeed) * RENDER_SCALE,
      },
      {
        key: "band_closing",
        w: CARD.width * RENDER_SCALE,
        h: Math.round(CARD.height * paperLayout.photoBandClosing) * RENDER_SCALE,
      },
      {
        key: "band_vertical",
        w: VIDEO.width * RENDER_SCALE,
        h: Math.round(VIDEO.height * paperLayout.photoBandVertical) * RENDER_SCALE,
      },
      {
        key: "band_square",
        w: CARD.square * RENDER_SCALE,
        h: Math.round(CARD.square * paperLayout.photoBandFeed) * RENDER_SCALE,
      },
    ];
    for (const spec of bandSpecs) {
      out[spec.key] = await cropCover(colorBuf, spec.w, spec.h, focus, "png");
    }
    return out;
  }

  const filtered = await applyBgFilter(srcAbs, post.bg.filter);
  for (const mode of ["feed", "vertical", "square", "threads"] as const) {
    const { w, h, key } = sizeFor(mode);
    out[key] = await cropCover(
      filtered,
      w * RENDER_SCALE,
      h * RENDER_SCALE,
      focus,
      "png",
    );
  }
  return out;
}

function toDataUrl(buf: Buffer): string {
  return `data:image/png;base64,${buf.toString("base64")}`;
}

function defaultPosition(pageIndex: number, slideBg?: SlideBg): string {
  if (slideBg?.position) return slideBg.position;
  const x = (pageIndex * layout.slidePanStep) % 100;
  return `${x}% 50%`;
}

export function resolveSlideBg(
  post: Post,
  slide: Slide,
  pageIndex: number,
  mode: LayoutMode,
  cache: BgCache | null,
): ResolvedBg {
  if (!post.bg || !cache) return null;
  if (slide.bg?.off) return null;

  if (isPaper(post.theme)) {
    const isCover = slide.type === "cover";
    const isClosing = slide.type === "closing";
    if (!isCover && !isClosing) return null;

    let key: string;
    let bandRatio: number;
    if (mode === "vertical" || mode === "shorts") {
      key = "band_vertical";
      bandRatio = paperLayout.photoBandVertical;
    } else if (mode === "square") {
      key = "band_square";
      bandRatio = paperLayout.photoBandFeed;
    } else if (isClosing) {
      key = "band_closing";
      bandRatio = paperLayout.photoBandClosing;
    } else {
      key = "band_feed";
      bandRatio = paperLayout.photoBandFeed;
    }

    const file = cache[key];
    if (!file) return null;
    return {
      dataUrl: toDataUrl(file),
      strength: 1,
      position: "50% 50%",
      overlayBoost: 0,
      bandRatio,
    };
  }

  const { key } = sizeFor(mode);
  const file = cache[key];
  if (!file) return null;

  const isCover = slide.type === "cover";
  const strength =
    slide.bg?.strength ??
    (isCover
      ? (post.bg.coverStrength ?? layout.coverBgStrength)
      : (post.bg.slideStrength ?? layout.slideBgStrength));
  const filter = normalizeBgFilter(post.bg.filter);

  return {
    dataUrl: toDataUrl(file),
    strength,
    position: defaultPosition(pageIndex, slide.bg),
    overlayBoost: 0,
    overlay: overlay01(filter),
  };
}

/** sharp로 본문 영역(세로 42% 부근) 평균 휘도 측정 → 필요 시 overlayBoost */
export async function computeOverlayBoost(
  cacheBuf: Buffer | undefined,
  width: number,
  height: number,
): Promise<number> {
  if (!cacheBuf) return 0;

  const meta = await sharp(cacheBuf).metadata();
  const iw = meta.width || width;
  const ih = meta.height || height;
  const bandTop = Math.floor(ih * 0.3);
  const bandH = Math.floor(ih * 0.35);
  const { data, info } = await sharp(cacheBuf)
    .extract({
      left: Math.floor(iw * 0.1),
      top: bandTop,
      width: Math.floor(iw * 0.8),
      height: bandH,
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const channels = info.channels;
  let sum = 0;
  const pixels = info.width * info.height;
  for (let i = 0; i < data.length; i += channels) {
    sum += data[i];
  }
  const avg = sum / pixels / 255;

  let boost = 0;
  let luminance = avg;
  while (luminance > layout.maxBodyLuminance && boost < layout.overlayBoostMax) {
    boost += 1;
    luminance -= layout.overlayBoostStep;
  }
  return boost;
}
