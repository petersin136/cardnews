import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import ffmpegPath from "ffmpeg-static";
import { VIDEO } from "./theme.js";
import type { Slide } from "./types.js";
import {
  VIDEO_STYLES,
  videoStyleById,
  zoompanExpr,
  type VideoStyleDef,
  type VideoStyleId,
} from "./videoStyles.js";

export function slideCharCount(slide: Slide): number {
  const parts: string[] = [];
  switch (slide.type) {
    case "cover":
      parts.push(slide.label, slide.title, slide.sub ?? "", slide.lead ?? "");
      break;
    case "text":
      parts.push(slide.lead ?? "", slide.title, ...slide.body, slide.ref ?? "");
      break;
    case "word":
      parts.push(
        slide.lead ?? "",
        slide.original,
        slide.pron,
        slide.meaning,
        slide.note,
      );
      break;
    case "verse":
      parts.push(slide.lead ?? "", slide.verse, slide.ref);
      break;
    case "closing":
      parts.push(slide.lead ?? "", slide.title, ...slide.body, slide.cta);
      break;
  }
  return parts.join("").replace(/\s+/g, "").length;
}

export function slideHoldSeconds(
  slide: Slide,
  holdScale = 1,
  fixedHoldSec?: number,
): number {
  if (typeof fixedHoldSec === "number" && fixedHoldSec > 0) {
    return fixedHoldSec;
  }
  const raw = VIDEO.baseHold + slideCharCount(slide) * VIDEO.charSec;
  const scaled = raw * holdScale;
  return Math.min(VIDEO.maxHold, Math.max(VIDEO.minHold * holdScale, scaled));
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!ffmpegPath) {
      reject(new Error("ffmpeg-static 경로를 찾을 수 없습니다."));
      return;
    }
    const child = spawn(ffmpegPath, args, { stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr.on("data", (d: Buffer) => {
      err += d.toString();
    });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg 실패 (code ${code})\n${err.slice(-2000)}`));
    });
  });
}

/**
 * 세로 PNG들을 스타일별 Ken Burns + 전환으로 mp4 합성.
 * 반환: 전체 길이(초)
 */
export async function buildVerticalVideo(
  pngPaths: string[],
  slides: Slide[],
  outPath: string,
  styleId?: VideoStyleId | string,
  options?: { fixedHoldSec?: number; crossfade?: number },
): Promise<number> {
  if (pngPaths.length === 0) {
    throw new Error("세로 슬라이드 PNG가 없습니다.");
  }
  if (pngPaths.length !== slides.length) {
    throw new Error("세로 PNG 수와 슬라이드 수가 일치하지 않습니다.");
  }

  const style = videoStyleById(styleId);
  const holds = slides.map((s) =>
    slideHoldSeconds(s, style.holdScale, options?.fixedHoldSec),
  );
  const fade =
    typeof options?.crossfade === "number" ? options.crossfade : style.crossfade;
  const fps = VIDEO.fps;
  const w = VIDEO.width;
  const h = VIDEO.height;

  if (pngPaths.length === 1) {
    const d = holds[0];
    const frames = Math.max(1, Math.round(d * fps));
    const zp = zoompanExpr(style, 0, frames);
    await runFfmpeg([
      "-y",
      "-loop",
      "1",
      "-i",
      pngPaths[0],
      "-vf",
      `scale=${w * 2}:${h * 2}:force_original_aspect_ratio=increase,crop=${w * 2}:${h * 2},${zp},format=yuv420p`,
      "-t",
      String(d),
      "-r",
      String(fps),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-an",
      outPath,
    ]);
    return d;
  }

  const inputs: string[] = [];
  for (const p of pngPaths) {
    inputs.push("-loop", "1", "-t", String(Math.max(...holds) + fade + 1), "-i", p);
  }

  const filters: string[] = [];
  for (let i = 0; i < pngPaths.length; i++) {
    const frames = Math.max(1, Math.round(holds[i] * fps));
    const zp = zoompanExpr(style, i, frames);
    filters.push(
      `[${i}:v]scale=${w * 2}:${h * 2}:force_original_aspect_ratio=increase,crop=${w * 2}:${h * 2},${zp},trim=duration=${holds[i]},setpts=PTS-STARTPTS,format=yuv420p[v${i}]`,
    );
  }

  let last = "v0";
  let offset = holds[0] - fade;
  for (let i = 1; i < pngPaths.length; i++) {
    const out = i === pngPaths.length - 1 ? "vout" : `x${i}`;
    const transition =
      style.transitions[(i - 1) % style.transitions.length] || "fade";
    filters.push(
      `[${last}][v${i}]xfade=transition=${transition}:duration=${fade}:offset=${offset.toFixed(3)}[${out}]`,
    );
    last = out;
    if (i < pngPaths.length - 1) {
      offset += holds[i] - fade;
    }
  }

  const total =
    holds.reduce((a, b) => a + b, 0) - fade * (pngPaths.length - 1);

  const filterComplex = filters.join(";");
  await runFfmpeg([
    "-y",
    ...inputs,
    "-filter_complex",
    filterComplex,
    "-map",
    "[vout]",
    "-r",
    String(fps),
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-an",
    "-t",
    total.toFixed(3),
    outPath,
  ]);

  return total;
}

/** A/B/C 세 스타일 모두 생성 후 선택본을 reels.mp4로 복사 */
export async function buildAllVideoStyles(
  pngPaths: string[],
  slides: Slide[],
  reelsDir: string,
  preferred: VideoStyleId | string = "snap",
): Promise<{ durations: Record<string, number>; selected: VideoStyleId }> {
  const selected = videoStyleById(preferred).id;
  const durations: Record<string, number> = {};
  ensureDir(reelsDir);

  for (const style of VIDEO_STYLES) {
    const out = path.join(reelsDir, `reels_${style.id}.mp4`);
    const d = await buildVerticalVideo(pngPaths, slides, out, style.id);
    durations[style.id] = d;
    console.log(
      `✓ reels_${style.id}.mp4 [${style.letter} ${style.label}] (${d.toFixed(1)}s)`,
    );
  }

  const chosen = path.join(reelsDir, `reels_${selected}.mp4`);
  const main = path.join(reelsDir, "reels.mp4");
  fs.copyFileSync(chosen, main);
  fs.writeFileSync(
    path.join(reelsDir, "style.json"),
    JSON.stringify(
      {
        selected,
        styles: VIDEO_STYLES.map((s) => ({
          id: s.id,
          letter: s.letter,
          label: s.label,
          blurb: s.blurb,
          file: `reels_${s.id}.mp4`,
          duration: durations[s.id],
        })),
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );

  return { durations, selected };
}

export function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

export function copyFile(src: string, dest: string) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

export type { VideoStyleDef, VideoStyleId };
export { VIDEO_STYLES, videoStyleById };
