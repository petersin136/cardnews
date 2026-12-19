/**
 * 피드 카드와 다른 세로 릴스.
 * 사진 배경 대신 매 프레임 움직이는 그래픽 배경과 키네틱 타이포를 그린다.
 * Playwright가 window.__setTime(t)로 30fps 프레임을 찍고, ffmpeg가 무음 mp4로 묶는다.
 */
import fs from "node:fs";
import path from "node:path";
import type { Page } from "playwright";
import { fontFaceCss } from "./fonts.js";
import { curlyQuotes } from "./text.js";
import { VIDEO } from "./theme.js";
import type { Post, Slide } from "./types.js";
import { encodeSilentFrames } from "./video.js";

export const MOTION_FPS = VIDEO.fps;

const W = VIDEO.width;
const H = VIDEO.height;
const SAFE_TOP = 250;
const SAFE_BOTTOM = 420;
const SAFE_X = 72;

type Seg = { t: string; gold: boolean };

type Field = { bg: string; fg: string; accent: string; mute: string };

const FIELDS: Field[] = [
  { bg: "#101010", fg: "#FFFFFF", accent: "#FF4D2E", mute: "#C8C2B8" },
  { bg: "#F4F0E6", fg: "#141414", accent: "#E23B2F", mute: "#5E584E" },
  { bg: "#E23B2F", fg: "#FFFFFF", accent: "#FFE566", mute: "#FFD8D2" },
  { bg: "#141414", fg: "#FFFFFF", accent: "#FFE566", mute: "#C8C2B8" },
];

type Beat = {
  kind: "hook" | "line" | "word" | "verse" | "cta";
  mark: string;
  lines: Seg[][];
  sub: string;
  hold: number;
  field: Field;
  word: null | {
    original: string;
    lang: "hebrew" | "greek";
    pron: string;
    meaning: string;
  };
};

function parseLine(raw: string): Seg[] {
  const text = curlyQuotes(raw.replace(/\s+/g, " ").trim());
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

function visualLen(text: string): number {
  let n = 0;
  for (const ch of text.replace(/\u0000/g, "")) {
    if (ch === " ") n += 0.35;
    else if (/[A-Za-z0-9]/.test(ch)) n += 0.55;
    else if (/[\u0370-\u03FF\u0590-\u05FF]/.test(ch)) n += 0.72;
    else n += 1;
  }
  return n;
}

function wrapSegs(segs: Seg[], maxChars: number): Seg[][] {
  const units: Seg[] = [];
  for (const seg of segs) {
    if (seg.gold) {
      units.push(seg);
      continue;
    }
    const quoted = seg.t.split(/(\s+|'[^']*'|"[^"]*"|‘[^’]*’|“[^”]*”)/).filter((t) => t.length);
    for (const part of quoted) units.push({ t: part, gold: false });
  }
  for (let i = 0; i < units.length - 1; i++) {
    const cur = units[i]!;
    const next = units[i + 1]!;
    if (cur.gold && next.t.trim() && !next.gold && visualLen(cur.t + next.t) <= maxChars) {
      units.splice(i, 2, { t: cur.t + "\u0000" + next.t, gold: true });
    }
  }

  const lines: Seg[][] = [];
  let cur: Seg[] = [];
  let width = 0;
  const push = () => {
    while (cur.length && !cur[cur.length - 1]!.t.trim()) cur.pop();
    if (cur.length) lines.push(cur);
    cur = [];
    width = 0;
  };
  const place = (unit: Seg) => {
    const w = visualLen(unit.t);
    if (unit.t.trim() && width > 0 && width + w > maxChars) push();
    if (!unit.t.trim() && width === 0) return;
    if (unit.t.trim() && w > maxChars) {
      let buf = "";
      let bw = 0;
      for (const ch of unit.t) {
        const cw = visualLen(ch);
        if (bw > 0 && bw + cw > maxChars) {
          cur.push({ t: buf, gold: unit.gold });
          push();
          buf = "";
          bw = 0;
        }
        buf += ch;
        bw += cw;
      }
      if (buf) {
        cur.push({ t: buf, gold: unit.gold });
        width += bw;
      }
      return;
    }
    cur.push(unit);
    width += w;
  };
  for (const unit of units) place(unit);
  push();
  return lines.length ? lines : [[{ t: "", gold: false }]];
}

function linesFrom(raw: string, maxChars: number): Seg[][] {
  const chunks = raw
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: Seg[][] = [];
  for (const chunk of chunks) out.push(...wrapSegs(parseLine(chunk), maxChars));
  return out;
}

function firstSentence(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const m = clean.match(/^(.+?[.!?。])\s*/);
  return (m?.[1] || clean).trim();
}

function holdFor(text: string, min: number, max: number): number {
  const chars = text.replace(/\s+/g, "").length;
  return Number(Math.min(max, Math.max(min, 2.6 + chars * 0.08)).toFixed(2));
}

function punchLine(text: string): string {
  const sentence = firstSentence(text);
  if (visualLen(sentence) <= 22) return sentence;
  const cut = sentence.replace(/[.!?。]$/, "");
  const parts = cut.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
  return parts[parts.length - 1] || sentence;
}

function fieldAt(i: number): Field {
  return FIELDS[i % FIELDS.length]!;
}

function beatsFromPost(post: Post): Beat[] {
  const beats: Beat[] = [];
  const add = (beat: Omit<Beat, "field" | "mark">) => {
    const i = beats.length;
    beats.push({
      ...beat,
      mark: String(i + 1).padStart(2, "0"),
      field: fieldAt(i),
    });
  };

  for (const slide of post.slides) {
    if (slide.type === "cover") {
      const titleLines = slide.title.split("\n").map((s) => s.trim()).filter(Boolean);
      const hook = titleLines[titleLines.length - 1] || slide.title;
      const setup = titleLines.slice(0, -1).join(" ");
      add({
        kind: "hook",
        lines: linesFrom(hook, 8),
        sub: setup,
        hold: 3.6,
        word: null,
      });
      continue;
    }
    if (slide.type === "text") {
      add({
        kind: "line",
        lines: linesFrom(slide.title, 8),
        sub: "",
        hold: holdFor(slide.title, 3.8, 4.6),
        word: null,
      });
      continue;
    }
    if (slide.type === "word") {
      add({
        kind: "word",
        lines: [],
        sub: slide.lead || "",
        hold: 4.2,
        word: {
          original: slide.original,
          lang: slide.lang,
          pron: slide.pron,
          meaning: slide.meaning,
        },
      });
      const note = punchLine(slide.note);
      if (note && visualLen(note) <= 18) {
        add({
          kind: "line",
          lines: linesFrom(note, 8),
          sub: `${slide.pron} · ${slide.meaning}`,
          hold: holdFor(note, 3.4, 4.0),
          word: null,
        });
      }
      continue;
    }
    if (slide.type === "verse") {
      add({
        kind: "verse",
        lines: linesFrom(slide.verse, 8),
        sub: slide.ref,
        hold: holdFor(slide.verse, 4.0, 4.8),
        word: null,
      });
      continue;
    }
    add({
      kind: "line",
      lines: linesFrom(slide.title, 8),
      sub: "",
      hold: holdFor(slide.title, 3.8, 4.6),
      word: null,
    });
    if (slide.cta) {
      add({
        kind: "cta",
        lines: linesFrom(slide.cta, 8),
        sub: "",
        hold: 3.6,
        word: null,
      });
    }
  }
  return beats;
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function lineHtml(lines: Seg[][]): string {
  return lines
    .map((line) => {
      const inner = line
        .map((seg) => {
          if (!seg.gold) return esc(seg.t);
          const cut = seg.t.indexOf("\u0000");
          if (cut < 0) return `<span class="gold">${esc(seg.t)}<i class="swipe"></i></span>`;
          return `<span class="gold">${esc(seg.t.slice(0, cut))}<i class="swipe"></i></span>${esc(seg.t.slice(cut + 1))}`;
        })
        .join("");
      return `<div class="line">${inner || " "}</div>`;
    })
    .join("");
}

function beatHtml(beat: Beat, index: number): string {
  const word = beat.word
    ? `<div class="orig ${beat.word.lang}" dir="${beat.word.lang === "hebrew" ? "rtl" : "ltr"}">${esc(beat.word.original)}</div>
       <div class="pron">${esc(beat.word.pron)}</div>
       <div class="meaning">${esc(beat.word.meaning)}</div>`
    : `<div class="lines">${lineHtml(beat.lines)}</div>`;
  const sub = beat.sub ? `<div class="sub">${esc(beat.sub)}</div>` : "";
  return `<section class="beat" data-beat="${index}" data-kind="${beat.kind}" data-bg="${beat.field.bg}" data-fg="${beat.field.fg}" data-accent="${beat.field.accent}" data-mute="${beat.field.mute}">
    <div class="mark">${esc(beat.mark)}</div>
    ${sub && beat.kind === "hook" ? sub : ""}
    ${word}
    ${sub && beat.kind !== "hook" ? sub : ""}
  </section>`;
}

function motionHtml(beats: Beat[], duration: number, handle: string): string {
  const handleMatch = handle.match(/^(@\S+)\s*(.*)$/);
  const handleHead = handleMatch?.[1] || handle;
  const handleTail = handleMatch?.[2] ? ` ${handleMatch[2]}` : "";
  const starts: number[] = [];
  let acc = 0;
  for (const beat of beats) {
    starts.push(acc);
    acc += beat.hold;
  }
  const payload = JSON.stringify({
    duration,
    starts,
    holds: beats.map((b) => b.hold),
    count: beats.length,
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8" />
<style>
${fontFaceCss()}
html,body{margin:0;padding:0;background:#000;}
#stage{
  position:relative;width:${W}px;height:${H}px;overflow:hidden;
  background:#101010;color:#fff;
  font-family:"Pretendard",sans-serif;
}
#bg{position:absolute;inset:0;width:${W}px;height:${H}px;z-index:0;}
#wipe{
  position:absolute;top:0;bottom:0;left:0;width:220px;z-index:2;pointer-events:none;
  transform:translateX(-140%);
}
#bar{
  position:absolute;left:0;top:0;height:8px;width:${W}px;z-index:8;
  background:#FF4D2E;transform-origin:left center;transform:scaleX(0);
}
.beat{
  position:absolute;left:${SAFE_X}px;right:${SAFE_X}px;
  top:${SAFE_TOP}px;bottom:${SAFE_BOTTOM}px;
  z-index:6;visibility:hidden;
  display:flex;flex-direction:column;justify-content:center;
}
.mark{
  font-weight:800;font-size:34px;letter-spacing:0.08em;
  margin-bottom:28px;
}
.line,.sub,.orig,.pron,.meaning,.mark{will-change:transform,opacity;}
.swipe{font-style:normal;}
.line{
  display:block;
  font-weight:900;font-size:92px;line-height:1.22;
  letter-spacing:-0.03em;word-break:keep-all;
  margin-top:18px;
}
.line:first-child{margin-top:0;}
.gold{position:relative;display:inline-block;isolation:isolate;color:inherit;}
.gold .swipe{
  position:absolute;left:-6px;right:-6px;bottom:6px;height:18px;
  opacity:0.34;transform-origin:left center;transform:scaleX(0);z-index:-1;
}
.sub{
  margin-top:28px;
  font-weight:700;font-size:40px;line-height:1.35;
  word-break:keep-all;
}
.beat[data-kind="hook"] .sub, .hook-sub{margin-top:0;margin-bottom:28px;font-size:40px;}
.orig{
  font-size:168px;line-height:1.12;font-weight:400;text-align:left;
}
.orig.hebrew{font-family:"Noto Serif Hebrew","Noto Sans Hebrew",serif;}
.orig.greek{font-family:"Noto Serif","Noto Sans",serif;}
.pron{
  margin-top:28px;font-weight:800;font-size:56px;line-height:1.25;
}
.meaning{
  margin-top:16px;font-weight:800;font-size:64px;line-height:1.28;
  word-break:keep-all;
}
#rail{
  position:absolute;left:${SAFE_X}px;top:${SAFE_TOP}px;width:10px;height:160px;z-index:7;
  transform-origin:top center;
}
#sign{
  position:absolute;left:${SAFE_X}px;right:${SAFE_X}px;bottom:148px;z-index:7;
  font-weight:700;font-size:30px;
}
</style></head><body>
<div id="stage">
  <canvas id="bg" width="${W}" height="${H}"></canvas>
  <div id="wipe"></div>
  <div id="bar"></div>
  <div id="rail"></div>
  ${beats.map(beatHtml).join("")}
  <div id="sign"><span class="at">${esc(handleHead)}</span><span class="nm">${esc(handleTail)}</span></div>
</div>
<script>
const META = ${payload};
const beats = Array.from(document.querySelectorAll(".beat"));
const canvas = document.getElementById("bg");
const ctx = canvas.getContext("2d");
const wipe = document.getElementById("wipe");
const bar = document.getElementById("bar");
const rail = document.getElementById("rail");
const stage = document.getElementById("stage");
const sign = document.getElementById("sign");
const noise = document.createElement("canvas");
noise.width = 160;
noise.height = 284;
const nctx = noise.getContext("2d");
const grain = nctx.createImageData(160, 284);
for (let i = 0, s = 17; i < grain.data.length; i += 4) {
  s = (s * 16807) % 2147483647;
  const v = 70 + (s % 120);
  grain.data[i] = v;
  grain.data[i + 1] = v;
  grain.data[i + 2] = v;
  grain.data[i + 3] = 36;
}
nctx.putImageData(grain, 0, 0);
function clamp(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
function ease(x){ const t = clamp(x); return 1 - Math.pow(1 - t, 3); }
function beatIndex(t){
  let idx = 0;
  for (let i = 0; i < META.starts.length; i++) {
    if (t + 0.0001 >= META.starts[i]) idx = i;
  }
  return idx;
}
function paint(t, bg, fg, accent) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, ${W}, ${H});

  ctx.save();
  ctx.translate(${W} / 2, ${H} / 2);
  ctx.rotate(-0.48 + Math.sin(t * 0.35) * 0.04);
  const shift = (t * 86) % 320;
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.16;
  for (let i = -6; i < 10; i++) {
    ctx.fillRect(-980 + i * 300 + shift, -1500, 78, 3000);
  }
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(${W} * 0.78 + Math.sin(t * 0.62) * 70, ${H} * 0.58 + Math.cos(t * 0.48) * 90, 280 + Math.sin(t * 1.1) * 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = bg;
  ctx.globalAlpha = 0.46;
  ctx.fillRect(0, 0, ${W} * 0.74, ${H});
  ctx.globalAlpha = 1;

  const sweep = ((t * 240) % (${W} + 520)) - 260;
  const glow = ctx.createLinearGradient(sweep, 0, sweep + 260, ${H});
  glow.addColorStop(0, "rgba(255,255,255,0)");
  glow.addColorStop(0.5, "rgba(255,255,255,0.12)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, ${W}, ${H});

  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  const draw = (t * 0.42) % 1;
  ctx.arc(${W} * 0.78, ${H} * 0.22, 250, -0.4, -0.4 + draw * Math.PI * 1.55);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.globalAlpha = 0.22;
  const ox = (t * 38) % 160;
  const oy = (t * 27) % 284;
  for (let y = -284; y < ${H}; y += 284) {
    for (let x = -160; x < ${W}; x += 160) ctx.drawImage(noise, x + ox, y + oy);
  }
  ctx.globalAlpha = 1;
}
window.__fit = function () {
  const maxW = ${W - SAFE_X * 2};
  const maxH = ${H - SAFE_TOP - SAFE_BOTTOM};
  for (const beat of beats) {
    beat.style.visibility = "visible";
    beat.style.zoom = "1";
    beat.style.transform = "none";
    beat.querySelectorAll(".line, .sub, .orig, .meaning, .pron, .mark").forEach((el) => {
      el.style.transform = "none";
      el.style.opacity = "1";
    });
    let scale = 1;
    const h = beat.getBoundingClientRect().height;
    if (h > maxH) scale = Math.min(scale, Math.max(0.78, maxH / h));
    beat.querySelectorAll(".line, .sub, .orig, .meaning, .pron").forEach((el) => {
      if (el.scrollWidth > maxW) scale = Math.min(scale, Math.max(0.78, maxW / el.scrollWidth));
    });
    if (scale < 1) beat.style.zoom = String(scale);
    beat.style.visibility = "hidden";
  }
};
window.__setTime = function (t) {
  const dur = META.duration;
  const p = dur > 0 ? Math.max(0, Math.min(1, t / dur)) : 0;
  bar.style.transform = "scaleX(" + p + ")";
  const idx = beatIndex(t);
  const local = t - META.starts[idx];
  const hold = META.holds[idx];
  const beat = beats[idx];
  const bg = beat.dataset.bg;
  const fg = beat.dataset.fg;
  const accent = beat.dataset.accent;
  const mute = beat.dataset.mute;
  paint(t, bg, fg, accent);
  stage.style.background = bg;
  stage.style.color = fg;
  bar.style.background = accent;
  rail.style.background = accent;
  sign.style.color = mute;
  const railPulse = 120 + Math.sin(t * 2.4) * 46;
  rail.style.height = railPulse + "px";
  rail.style.transform = "translateY(" + (Math.sin(t * 1.3) * 18) + "px)";
  sign.style.transform = "translateY(" + (Math.sin(t * 1.6) * 4) + "px)";

  const wiping = idx > 0 && local < 0.32;
  if (wiping) {
    wipe.style.background = accent;
    wipe.style.transform = "translateX(" + (-140 + (local / 0.32) * 620) + "%)";
  } else {
    wipe.style.transform = "translateX(-140%)";
  }

  beats.forEach((node, i) => {
    const on = i === idx;
    node.style.visibility = on ? "visible" : "hidden";
    if (!on) return;
    node.querySelectorAll(".mark, .pron, .gold").forEach((el) => { el.style.color = accent; });
    node.querySelectorAll(".sub").forEach((el) => { el.style.color = mute; });
    node.querySelectorAll(".swipe").forEach((el) => { el.style.background = accent; });

    const leave = i === META.count - 1 ? 0 : clamp((local - (hold - 0.16)) / 0.16);
    const drift = Math.sin(t * 1.7) * 7;
    node.style.opacity = "1";
    node.style.transform = "translateY(" + (drift - leave * 18) + "px)";

    const mark = node.querySelector(".mark");
    if (mark) {
      const markIn = i === 0 ? 1 : ease(local / 0.22);
      mark.style.opacity = "1";
      mark.style.transform = "translateX(" + ((1 - markIn) * -28) + "px)";
    }

    const lines = Array.from(node.querySelectorAll(".line"));
    lines.forEach((line, li) => {
      const delay = i === 0 ? 0 : li * 0.05;
      const enter = i === 0 ? 1 : ease((local - delay) / 0.28);
      const y = (1 - enter) * 36 + Math.sin(t * 2.1 + li) * 4;
      line.style.opacity = "1";
      line.style.transform = "translateY(" + y + "px)";
      line.querySelectorAll(".swipe").forEach((sw) => {
        const swipe = i === 0 ? ease(local / 0.45) : ease((local - delay) / 0.32);
        sw.style.transform = "scaleX(" + swipe + ")";
      });
    });

    const subs = Array.from(node.querySelectorAll(".sub"));
    subs.forEach((sub, si) => {
      const enter = i === 0 ? 1 : ease(local / 0.28);
      sub.style.opacity = "1";
      sub.style.transform = "translateY(" + ((1 - enter) * 18 + Math.sin(t * 1.8 + si) * 3) + "px)";
    });

    const orig = node.querySelector(".orig");
    if (orig) {
      const pop = ease(local / 0.28);
      const breath = 1 + Math.sin(t * 2.2) * 0.02;
      orig.style.opacity = "1";
      orig.style.transform = "scale(" + ((0.9 + 0.1 * pop) * breath) + ")";
    }
    const pron = node.querySelector(".pron");
    if (pron) {
      const enter = ease(local / 0.26);
      pron.style.opacity = "1";
      pron.style.transform = "translateY(" + ((1 - enter) * 16) + "px)";
    }
    const meaning = node.querySelector(".meaning");
    if (meaning) {
      const enter = ease((local - 0.06) / 0.26);
      meaning.style.opacity = "1";
      meaning.style.transform = "translateY(" + ((1 - enter) * 16) + "px)";
    }
  });
};
window.__setTime(0);
</script></body></html>`;
}

export async function renderMotionMaster(
  page: Page,
  post: Post,
  handle: string,
  _cache: unknown,
  outPath: string,
  framesDir: string,
): Promise<number> {
  const beats = beatsFromPost(post);
  const duration = Number(beats.reduce((sum, beat) => sum + beat.hold, 0).toFixed(3));
  const frames = Math.round(duration * MOTION_FPS);
  const html = motionHtml(beats, duration, handle);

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
      console.log(`  reel ${i}/${frames}`);
    }
  }

  await encodeSilentFrames(path.join(framesDir, "f_%04d.jpg"), outPath);
  fs.rmSync(framesDir, { recursive: true, force: true });
  console.log(`✓ reels.mp4 (${W}×${H}, ${duration.toFixed(1)}s, ${frames}f, 무음)`);
  return duration;
}
