import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  cssFilterValue,
  normalizeBgFilter,
  overlay01,
  type BgFilter,
} from "../src/bgFilter.js";
import { studioFontFaceCss } from "../src/fonts.js";
import { getLayout, type LayoutMode } from "../src/layoutMode.js";
import { normalizeTypo, type Typo } from "../src/typo.js";
import { DocumentShell, SlideView } from "../src/templates/index.js";
import type { Post, ResolvedBg, Slide } from "../src/types.js";
import { ROOT } from "./paths.js";

function toDataUrl(abs: string): string {
  const buf = fs.readFileSync(abs);
  const ext = path.extname(abs).toLowerCase();
  const mime =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : "image/jpeg";
  return `data:${mime};base64,${buf.toString("base64")}`;
}

function resolveBgFile(post: Post, id: string): string | null {
  const candidates = [
    path.join(ROOT, "assets", "backgrounds", `${id}.jpg`),
    path.join(ROOT, "assets", "backgrounds", `${id}.png`),
    post.bg?.src
      ? path.isAbsolute(post.bg.src)
        ? post.bg.src
        : path.join(ROOT, post.bg.src)
      : null,
  ].filter(Boolean) as string[];
  for (const f of candidates) {
    if (fs.existsSync(f)) return f;
  }
  return null;
}

function studioResolvedBg(
  post: Post,
  id: string,
  slide: Slide,
  pageIndex: number,
  mode: LayoutMode,
  filter: BgFilter,
  coverStrength: number,
  slideStrength: number,
): ResolvedBg {
  const file = resolveBgFile(post, id);
  if (!file) return null;
  const isCover = slide.type === "cover";
  const strength = isCover ? coverStrength : slideStrength;
  const pan = 50 + pageIndex * 15;
  return {
    dataUrl: toDataUrl(file),
    strength,
    position: `${Math.min(100, Math.max(0, pan))}% 50%`,
    overlayBoost: 0,
    overlay: overlay01(filter),
    cssFilter: cssFilterValue(filter),
  };
}

export function renderStudioSlideHtml(opts: {
  post: Post;
  id: string;
  slideIndex: number;
  mode: LayoutMode;
  handle: string;
  typo?: Partial<Typo> | null;
  filter?: Partial<BgFilter> | null;
  coverStrength?: number;
  slideStrength?: number;
}): { html: string; width: number; height: number; slideCount: number } {
  const {
    post,
    id,
    slideIndex,
    mode,
    handle,
  } = opts;
  const slides = post.slides;
  const idx = Math.min(Math.max(0, slideIndex), Math.max(0, slides.length - 1));
  const slide = slides[idx];
  const typo = normalizeTypo(opts.typo ?? post.typo);
  const filter = normalizeBgFilter(opts.filter ?? post.bg?.filter);
  const coverStrength =
    typeof opts.coverStrength === "number"
      ? opts.coverStrength
      : (post.bg?.coverStrength ?? 0.55);
  const slideStrength =
    typeof opts.slideStrength === "number"
      ? opts.slideStrength
      : (post.bg?.slideStrength ?? 0.2);

  const L = getLayout(mode);
  const resolvedBg = studioResolvedBg(
    post,
    id,
    slide,
    idx,
    mode,
    filter,
    coverStrength,
    slideStrength,
  );

  const body = renderToStaticMarkup(
    React.createElement(SlideView, {
      slide,
      theme: post.theme,
      page: idx + 1,
      total: slides.length,
      handle,
      series: post.series,
      mode,
      resolvedBg,
      typo,
    }),
  );

  const shell = renderToStaticMarkup(
    React.createElement(DocumentShell, { fontCss: studioFontFaceCss() }),
  );
  const html = `<!DOCTYPE html>${shell
    .replace(/<body\s*\/>/, `<body style="margin:0;background:#000;overflow:hidden">${body}</body>`)
    .replace(
      /<body([^>]*)><\/body>/,
      `<body$1 style="margin:0;background:#000;overflow:hidden">${body}</body>`,
    )}`;

  return {
    html,
    width: L.width,
    height: L.height,
    slideCount: slides.length,
  };
}
