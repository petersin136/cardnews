/**
 * 1080×1920 단일 모션 그래픽.
 * Playwright가 window.__setTime(t)로 30fps 프레임을 찍고, ffmpeg가 무음 mp4로 묶는다.
 */
import fs from "node:fs";
import path from "node:path";
import type { Page } from "playwright";
import { fontFaceCss } from "./fonts.js";
import { resolveSlideBg, type BgCache } from "./bg.js";
import { curlyQuotes } from "./text.js";
import { VIDEO, layout, themes } from "./theme.js";
import { cssFamilyName } from "./typo.js";
import type { Post, Slide } from "./types.js";
import { encodeSilentFrames } from "./video.js";

export const MOTION_FPS = VIDEO.fps;
export const MOTION_SLIDE_SEC = 3.2;

const W = VIDEO.width;
const H = VIDEO.height;
const SAFE_TOP = 240;
const SAFE_BOTTOM = 360;
const SAFE_X = 84;

type Seg = { t: string; gold: boolean };

type MotionSlide = {
  kicker: string;
  titles: Seg[][];
  bodies: string[];
  cta: string;
  word: null | {
    original: string;
    lang: "hebrew" | "greek";
    pron: string;
    meaning: string;
  };
};

function parseLine(raw: string): Seg[] {
  const text = curlyQuotes(raw);
  const out: Seg[] = [];
  const re = /\[([^\]]+)\]/g;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > i) out.push({ t: text.slice(i, m.index), gold: false });
    out.push({ t: m[1] || "", gold: true });
    i = m.index + m[0].length;
  }
  if (i < text.length) out.push({ t: text.slice(i), gold: false });
  if (!out.length) out.push({ t: "", gold: false });
  return out;
}

function splitBodies(parts: string[]): string[] {
  const lines: string[] = [];
  for (const part of parts) {
    const chunks = part
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (chunks.length > 1) {
      lines.push(...chunks);
      continue;
    }
    const sentences = (chunks[0] || "")
      .split(/(?<=[.!?。])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    lines.push(...(sentences.length ? sentences : chunks));
  }
  return lines.filter(Boolean);
}

function slideModel(slide: Slide, index: number, series: string): MotionSlide {
  const nn = String(index + 1).padStart(2, "0");
  const seriesLabel = `— ${series || "떡한조각"} · ${nn}`;
  const kicker = slide.lead?.trim() || seriesLabel;
  if (slide.type === "cover") {
    return {
      kicker,
      titles: slide.title.split("\n").map(parseLine),
      bodies: splitBodies(slide.sub ? [slide.sub] : []),
      cta: "",
      word: null,
    };
  }
  if (slide.type === "text") {
    return {
      kicker,
      titles: slide.title.split("\n").map(parseLine),
      bodies: splitBodies(slide.body),
      cta: slide.ref || "",
      word: null,
    };
  }
  if (slide.type === "verse") {
    return {
      kicker,
      titles: slide.verse.split("\n").map(parseLine),
      bodies: splitBodies(slide.ref ? [slide.ref] : []),
      cta: "",
      word: null,
    };
  }
  if (slide.type === "closing") {
    return {
      kicker,
      titles: slide.title.split("\n").map(parseLine),
      bodies: splitBodies(slide.body),
      cta: slide.cta || "",
      word: null,
    };
  }
  return {
    kicker,
    titles: [],
    bodies: splitBodies(slide.note ? [slide.note] : []),
    cta: "",
    word: {
      original: slide.original,
      lang: slide.lang,
      pron: slide.pron,
      meaning: slide.meaning,
    },
  };
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function titleHtml(lines: Seg[][]): string {
  return lines
    .map((line, i) => {
      const inner = line
        .map((seg) =>
          seg.gold
            ? `<span class="gold">${esc(seg.t)}<i class="bar"></i></span>`
            : esc(seg.t),
        )
        .join("");
      return `<div class="tline" data-i="${i}">${inner || " "}</div>`;
    })
    .join("");
}

function slideHtml(slide: MotionSlide, index: number): string {
  const word = slide.word
    ? `<div class="orig ${slide.word.lang}" dir="${slide.word.lang === "hebrew" ? "rtl" : "ltr"}">${esc(slide.word.original)}</div>
       <div class="pron-row">
         <i class="rule"></i>
         <span class="pron">${esc(slide.word.pron)} · ${esc(slide.word.meaning)}</span>
         <i class="rule rule--right"></i>
       </div>`
    : "";
  const bodies = slide.bodies
    .map((line, i) => `<div class="bline" data-i="${i}">${esc(line)}</div>`)
    .join("");
  const cta = slide.cta
    ? `<div class="cta">${esc(slide.cta)}</div>`
    : "";
  return `<section class="slide" data-slide="${index}">
    <div class="sheet">
      <div class="kicker"><i class="guide"></i><span class="kicker-text">${esc(slide.kicker)}</span></div>
      <div class="titles">${titleHtml(slide.titles)}</div>
      ${word}
      <div class="bodies">${bodies}</div>
      ${cta}
    </div>
  </section>`;
}

function motionHtml(opts: {
  slides: MotionSlide[];
  duration: number;
  fontCss: string;
  fontFamily: string;
  titlePx: number;
  bodyPx: number;
  labelPx: number;
  titleLh: number;
  bodyLh: number;
  titleWeight: number;
  bodyWeight: number;
  tracking: string;
  colors: { bg: string; bgEdge: string; text: string; sub: string; accent: string };
  bgUrl: string;
  bgOpacity: number;
  veil: number;
  paper: boolean;
  bandRatio: number;
  handle: string;
}): string {
  const handleMatch = opts.handle.match(/^(@\S+)\s*(.*)$/);
  const handleHead = handleMatch?.[1] || opts.handle;
  const handleTail = handleMatch?.[2] ? ` ${handleMatch[2]}` : "";
  const payload = JSON.stringify({
    duration: opts.duration,
    slideSec: MOTION_SLIDE_SEC,
    count: opts.slides.length,
  }).replace(/</g, "\\u003c");

  const bgImage = opts.bgUrl
    ? opts.paper
      ? ""
      : `background-image:url("${opts.bgUrl}");`
    : "";
  const band =
    opts.paper && opts.bgUrl
      ? `<div id="band" style="height:${Math.round(opts.bandRatio * 100)}%;background-image:url('${opts.bgUrl}')"></div>`
      : "";

  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8" />
<style>
${opts.fontCss}
html,body{margin:0;padding:0;background:#000;}
#stage{
  position:relative;width:${W}px;height:${H}px;overflow:hidden;
  background:${opts.colors.bgEdge};
  font-family:${opts.fontFamily};
  color:${opts.colors.text};
}
#bg{
  position:absolute;left:-8%;top:-6%;width:116%;height:116%;
  background-color:${opts.colors.bg};
  background-size:cover;background-position:center;background-repeat:no-repeat;
  ${bgImage}
  opacity:${opts.bgOpacity};
  transform-origin:50% 42%;
  z-index:0;
}
#veil{position:absolute;inset:0;z-index:1;background:rgba(13,12,11,${opts.veil});}
#band{
  position:absolute;left:-8%;right:-8%;bottom:0;z-index:1;
  background-size:cover;background-position:center;
  transform-origin:50% 100%;
}
.ray{
  position:absolute;top:-18%;width:34%;height:130%;z-index:2;
  background:linear-gradient(180deg, rgba(196,154,69,0.34), rgba(196,154,69,0) 72%);
  filter:blur(10px);transform-origin:top center;pointer-events:none;
}
#dust{position:absolute;inset:0;z-index:3;width:${W}px;height:${H}px;pointer-events:none;}
#bar{
  position:absolute;left:0;top:0;height:2px;width:${W}px;z-index:8;
  background:${opts.colors.accent};transform-origin:left center;transform:scaleX(0);
}
.slide{
  position:absolute;left:${SAFE_X}px;right:${SAFE_X}px;top:${SAFE_TOP}px;
  z-index:5;visibility:hidden;
}
.sheet{will-change:transform,opacity;}
.kicker{
  display:flex;align-items:center;gap:14px;
  font-family:"Pretendard",sans-serif;font-weight:600;
  font-size:${opts.labelPx}px;letter-spacing:0.04em;color:${opts.colors.accent};
  text-box-trim:trim-both;text-box-edge:cap alphabetic;
}
.guide,.bar,.rule{font-style:normal;}
.guide{display:block;width:42px;height:1px;background:${opts.colors.accent};transform-origin:left center;transform:scaleX(0);}
.titles{margin-top:28px;}
.tline{
  display:block;
  font-weight:${opts.titleWeight};font-size:${opts.titlePx}px;
  line-height:${opts.titleLh};letter-spacing:${opts.tracking};
  word-break:keep-all;
  margin-top:0.18em;
}
.tline:first-child{margin-top:0;}
.gold{position:relative;display:inline-block;color:${opts.colors.accent};font-weight:700;white-space:nowrap;}
.bar{
  position:absolute;left:0;right:0;bottom:-6px;height:3px;
  background:${opts.colors.accent};transform-origin:left center;transform:scaleX(0);
}
.orig{
  margin-top:36px;text-align:center;
  font-size:${Math.round(opts.titlePx * 2.15)}px;line-height:1.15;font-weight:400;
  color:${opts.colors.text};
}
.orig.hebrew{font-family:"Noto Serif Hebrew","Noto Sans Hebrew",serif;}
.orig.greek{font-family:"Noto Serif","Noto Sans",serif;}
.pron-row{
  margin-top:22px;display:flex;align-items:center;justify-content:center;gap:16px;
}
.rule{display:block;width:72px;height:1px;background:${opts.colors.accent};transform-origin:left center;transform:scaleX(0);}
.rule--right{transform-origin:right center;}
.pron{
  font-family:"Pretendard",sans-serif;font-weight:600;
  font-size:${Math.round(opts.labelPx * 1.15)}px;color:${opts.colors.accent};
  text-box-trim:trim-both;text-box-edge:cap alphabetic;word-break:keep-all;
}
.bodies{margin-top:28px;}
.bline,.cta{
  font-weight:${opts.bodyWeight};font-size:${opts.bodyPx}px;
  line-height:${opts.bodyLh};color:${opts.colors.sub};
  text-box-trim:trim-both;text-box-edge:cap alphabetic;
  word-break:keep-all;margin-top:12px;
}
.cta{color:${opts.colors.text};}
#sign{
  position:absolute;left:${SAFE_X}px;right:${SAFE_X}px;bottom:108px;z-index:6;
  font-family:"Pretendard",sans-serif;font-weight:600;font-size:28px;
  text-box-trim:trim-both;text-box-edge:cap alphabetic;
}
#sign .at{color:${opts.colors.accent};}
#sign .nm{color:${opts.colors.text};}
</style></head><body>
<div id="stage">
  <div id="bg"></div>
  <div id="veil"></div>
  ${band}
  <div class="ray" style="left:6%"></div>
  <div class="ray" style="left:34%"></div>
  <div class="ray" style="left:62%"></div>
  <canvas id="dust" width="${W}" height="${H}"></canvas>
  <div id="bar"></div>
  ${opts.slides.map(slideHtml).join("")}
  <div id="sign"><span class="at">${esc(handleHead)}</span><span class="nm">${esc(handleTail)}</span></div>
</div>
<script>
const META = ${payload};
const ease = (function () {
  function bez(t, a, b, c, d) {
    const u = 1 - t;
    return u*u*u*a + 3*u*u*t*b + 3*u*t*t*c + t*t*t*d;
  }
  return function (x) {
    x = x < 0 ? 0 : x > 1 ? 1 : x;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 10; i++) {
      const gx = bez(t, 0, 0.22, 0.36, 1);
      if (Math.abs(gx - x) < 0.001) break;
      if (gx < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return bez(t, 0, 1, 1, 1);
  };
})();
function seg(lt, start, dur) {
  if (dur <= 0) return lt >= start ? 1 : 0;
  const u = (lt - start) / dur;
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return ease(u);
}
const slides = Array.from(document.querySelectorAll(".slide"));
const dust = document.getElementById("dust");
const ctx = dust.getContext("2d");
const bg = document.getElementById("bg");
const band = document.getElementById("band");
const rays = Array.from(document.querySelectorAll(".ray"));
const bar = document.getElementById("bar");
const seeds = Array.from({ length: 42 }, (_, i) => ({
  x: (i * 137.3 + 40) % ${W},
  y: (i * 91.7) % ${H},
  r: 1.5 + (i % 6) * 0.45,
  v: 16 + (i % 8) * 5,
  gold: i % 3 !== 0,
  a: 0.35 + (i % 5) * 0.1,
}));
function paintDust(t) {
  ctx.clearRect(0, 0, ${W}, ${H});
  for (const p of seeds) {
    const y = (p.y - p.v * t + ${H} * 8) % ${H};
    const x = p.x + Math.sin(t * 0.35 + p.y) * 10;
    ctx.beginPath();
    ctx.fillStyle = p.gold ? "rgba(196,154,69," + p.a + ")" : "rgba(237,230,216," + p.a + ")";
    ctx.shadowColor = p.gold ? "#C49A45" : "#EDE6D8";
    ctx.shadowBlur = 8;
    ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}
function applyEnter(el, p, dist, blur) {
  el.style.opacity = String(p);
  el.style.transform = "translateY(" + (dist * (1 - p)) + "px)";
  el.style.filter = "blur(" + (blur * (1 - p)) + "px)";
}
window.__fit = function () {
  const maxH = ${H - SAFE_TOP - SAFE_BOTTOM - 48};
  const maxW = ${W - SAFE_X * 2};
  for (const slide of slides) {
    slide.style.visibility = "visible";
    slide.style.zoom = "1";
    let scale = 1;
    const h = slide.getBoundingClientRect().height;
    if (h > maxH) scale = Math.min(scale, Math.max(0.72, maxH / h));
    slide.querySelectorAll(".tline, .bline, .cta, .pron, .orig").forEach((el) => {
      const w = el.scrollWidth;
      if (w > maxW) scale = Math.min(scale, Math.max(0.72, maxW / w));
    });
    if (scale < 1) slide.style.zoom = String(scale);
    slide.style.visibility = "hidden";
  }
};
window.__setTime = function (t) {
  const dur = META.duration;
  const p = dur > 0 ? Math.max(0, Math.min(1, t / dur)) : 0;
  const scale = 1.06 + 0.07 * p;
  const x = Math.sin(p * Math.PI) * 22;
  const y = -20 * p;
  bg.style.transform = "translate(" + x + "px," + y + "px) scale(" + scale + ")";
  if (band) band.style.transform = "translate(" + (x * 0.4) + "px,0) scale(" + (1.04 + 0.03 * p) + ")";
  rays.forEach((el, i) => {
    const ang = -16 + i * 14 + Math.sin(t * 0.42 + i) * 5;
    el.style.transform = "rotate(" + ang + "deg)";
    el.style.opacity = String(0.28 + 0.22 * Math.sin(t * 0.55 + i * 1.2));
  });
  bar.style.transform = "scaleX(" + p + ")";
  paintDust(t);
  const idx = Math.min(META.count - 1, Math.max(0, Math.floor(t / META.slideSec)));
  const lt = t - idx * META.slideSec;
  slides.forEach((slide, i) => {
    const on = i === idx;
    slide.style.visibility = on ? "visible" : "hidden";
    if (!on) return;
    const exit = i === META.count - 1 ? 0 : seg(lt, 2.75, 0.45);
    const sheet = slide.querySelector(".sheet");
    sheet.style.opacity = String(1 - exit);
    sheet.style.transform = "translateY(" + (-14 * exit) + "px)";
    const kick = seg(lt, 0, 0.35);
    slide.querySelector(".guide").style.transform = "scaleX(" + kick + ")";
    slide.querySelector(".kicker-text").style.opacity = String(kick);
    const lines = slide.querySelectorAll(".tline");
    lines.forEach((el, n) => {
      const start = 0.15 + n * 0.14;
      const durLine = Math.max(0.42, 0.85 - start);
      applyEnter(el, seg(lt, start, Math.min(0.55, durLine)), 24, 6);
    });
    const under = seg(lt, 0.75, 0.5);
    slide.querySelectorAll(".bar").forEach((el) => {
      el.style.transform = "scaleX(" + under + ")";
    });
    const orig = slide.querySelector(".orig");
    if (orig) {
      const wp = seg(lt, 0.15, 0.7);
      orig.style.opacity = String(wp);
      orig.style.transform = "scale(" + (1.18 - 0.18 * wp) + ")";
      orig.style.textShadow = "0 0 " + (34 * (1 - wp)).toFixed(1) + "px rgba(196,154,69," + (0.8 * (1 - wp)).toFixed(3) + ")";
    }
    const rules = seg(lt, 0.85, 0.4);
    slide.querySelectorAll(".rule").forEach((el) => {
      el.style.transform = "scaleX(" + rules + ")";
    });
    const pron = slide.querySelector(".pron");
    if (pron) pron.style.opacity = String(seg(lt, 0.9, 0.35));
    const bodies = slide.querySelectorAll(".bline");
    const gap = bodies.length > 1 ? Math.min(0.35, 1.15 / bodies.length) : 0.35;
    bodies.forEach((el, n) => {
      applyEnter(el, seg(lt, 0.95 + n * gap, 0.42), 16, 4);
    });
    const cta = slide.querySelector(".cta");
    if (cta) applyEnter(cta, seg(lt, 0.95 + bodies.length * gap, 0.4), 12, 3);
  });
};
window.__setTime(0);
</script></body></html>`;
}

export async function renderMotionMaster(
  page: Page,
  post: Post,
  handle: string,
  cache: BgCache | null,
  outPath: string,
  framesDir: string,
): Promise<number> {
  const slides = post.slides.map((slide, i) => slideModel(slide, i, post.series));
  const duration = Number((slides.length * MOTION_SLIDE_SEC).toFixed(3));
  const frames = Math.round(duration * MOTION_FPS);
  const colors = themes[post.theme];
  const typo = post.typo;
  const resolved = resolveSlideBg(
    post,
    post.slides[0],
    0,
    "vertical",
    cache,
  );
  const strength = resolved?.strength ?? 1;
  const veil = Math.min(
    0.82,
    (resolved?.overlay ?? 0.55) + (1 - strength) * 0.32,
  );
  const html = motionHtml({
    slides,
    duration,
    fontCss: fontFaceCss(),
    fontFamily: typo ? `"${cssFamilyName(typo.fontFamily)}", "Noto Serif", serif` : '"MaruBuri", serif',
    titlePx: Math.round(64 * (typo?.titleSizeScale ?? 1)),
    bodyPx: Math.round(34 * (typo?.bodySizeScale ?? 1)),
    labelPx: Math.round(28 * (typo?.subSizeScale ?? 1)),
    titleLh: typo?.titleLineHeight ?? 1.32,
    bodyLh: typo?.bodyLineHeight ?? 1.6,
    titleWeight: typo?.titleWeight ?? 700,
    bodyWeight: typo?.bodyWeight ?? 400,
    tracking: `${typo?.letterSpacing ?? -0.02}em`,
    colors: {
      bg: colors.bg,
      bgEdge: colors.bgEdge,
      text: colors.text,
      sub: colors.sub,
      accent: colors.accent,
    },
    bgUrl: resolved?.dataUrl || "",
    bgOpacity: post.theme === "paper" ? 1 : strength,
    veil: post.theme === "paper" ? 0 : veil,
    paper: post.theme === "paper",
    bandRatio: resolved?.bandRatio ?? layout.visualCenter,
    handle,
  });

  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  await page.setViewportSize({ width: W, height: H });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(`(async () => { await document.fonts.ready; })()`);
  await page.evaluate(`window.__fit()`);

  for (let i = 0; i < frames; i++) {
    const t = i / MOTION_FPS;
    await page.evaluate(`window.__setTime(${t})`);
    const file = path.join(framesDir, `f_${String(i).padStart(4, "0")}.jpg`);
    await page.screenshot({
      path: file,
      type: "jpeg",
      quality: 92,
      clip: { x: 0, y: 0, width: W, height: H },
    });
    if (i % 60 === 0) {
      console.log(`  motion ${i}/${frames}`);
    }
  }

  await encodeSilentFrames(
    path.join(framesDir, "f_%04d.jpg"),
    outPath,
  );
  fs.rmSync(framesDir, { recursive: true, force: true });
  console.log(
    `✓ reels.mp4 (${W}×${H}, ${duration.toFixed(1)}s, ${frames}f, 무음)`,
  );
  return duration;
}
