import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { cropCover, preprocessPaperColor } from "../src/bg.js";
import { layout, paperLayout, type ThemeName } from "../src/theme.js";
import type { PostBg } from "../src/types.js";
import { ensureDir, safeJoin } from "./paths.js";

export const PREVIEW_SIZES = {
  feed: { w: 1080, h: 1350, label: "4:5 피드" },
  vertical: { w: 1080, h: 1920, label: "9:16 세로" },
  square: { w: 1080, h: 1080, label: "1:1 정사각" },
  threads: { w: 1080, h: 1350, label: "Threads" },
} as const;

export type PreviewKey = keyof typeof PREVIEW_SIZES;

/**
 * 스튜디오 미리보기: 컬러 crop만 생성.
 * 흑백·밝기·대비·오버레이는 클라이언트가 CSS로 즉시 적용 (서버 왕복 없음).
 * paper는 컬러 처리된 crop.
 */
export async function generateStudioPreviews(
  id: string,
  srcAbs: string,
  bg: PostBg,
  theme: ThemeName = "night",
): Promise<{
  previews: Record<PreviewKey, string>;
  lowRes: boolean;
  minSide: number;
}> {
  const meta = await sharp(srcAbs).metadata();
  const minSide = Math.min(meta.width || 0, meta.height || 0);
  const lowRes = minSide > 0 && minSide < 1080;

  const paper = theme === "paper";
  const processed = paper
    ? await preprocessPaperColor(srcAbs)
    : await sharp(srcAbs).rotate().toBuffer();
  const focus = bg.focus ?? (paper ? { ...paperLayout.defaultFocus } : undefined);

  const previewDir = safeJoin("output", id, "_studio_preview");
  ensureDir(previewDir);
  const stamp = Date.now();
  const previews = {} as Record<PreviewKey, string>;

  for (const key of Object.keys(PREVIEW_SIZES) as PreviewKey[]) {
    const { w, h } = PREVIEW_SIZES[key];
    const cropped = await cropCover(processed, w, h, focus);
    const pw = Math.round(w / 2);
    const ph = Math.round(h / 2);
    await sharp(cropped)
      .resize(pw, ph)
      .jpeg({ quality: 88 })
      .toFile(path.join(previewDir, `${key}.jpg`));
    previews[key] =
      `/output/${encodeURIComponent(id)}/_studio_preview/${key}.jpg?t=${stamp}`;
  }

  const variantsDir = safeJoin("output", id, "_bg_variants");
  ensureDir(variantsDir);
  for (const key of Object.keys(PREVIEW_SIZES) as PreviewKey[]) {
    const { w, h } = PREVIEW_SIZES[key];
    const buf = await cropCover(processed, w, h, focus);
    fs.writeFileSync(path.join(variantsDir, `${key}.jpg`), buf);
  }

  void layout;
  return { previews, lowRes, minSide };
}
