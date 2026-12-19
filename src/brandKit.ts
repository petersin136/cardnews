/**
 * 하이엔드 에디토리얼 브랜드 키트
 * — 프로필 로고 4종 (1000×1000) + 유튜브 배너 2종 (2560×1440)
 * 출력: output/_brand_kit/
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { fontFaceCss, root } from "./fonts.js";
import { ensureDir } from "./video.js";

const OUT = path.join(root, "output", "_brand_kit");

const C = {
  bg: "#121110",
  ivory: "#EDE6D8",
  gold: "#C49A45",
  goldSoft: "rgba(196, 154, 69, 0.45)",
  mute: "#9A9184",
} as const;

export const BRAND_KIT_FILES = [
  {
    id: "logo_A_editorial_kr",
    file: "logo_A_editorial_kr.png",
    kind: "logo" as const,
    label: "A · 문예지 워드마크",
    w: 1000,
    h: 1000,
  },
  {
    id: "logo_B_monogram_en",
    file: "logo_B_monogram_en.png",
    kind: "logo" as const,
    label: "B · 영문 모노그램",
    w: 1000,
    h: 1000,
  },
  {
    id: "logo_C_single_seal",
    file: "logo_C_single_seal.png",
    kind: "logo" as const,
    label: "C · 단글자 인장",
    w: 1000,
    h: 1000,
  },
  {
    id: "logo_D_minimal_line",
    file: "logo_D_minimal_line.png",
    kind: "logo" as const,
    label: "D · 라인 심볼",
    w: 1000,
    h: 1000,
  },
  {
    id: "banner_A_dark_editorial",
    file: "banner_A_dark_editorial.png",
    kind: "banner" as const,
    label: "배너 A · 다크 에디토리얼",
    w: 2560,
    h: 1440,
  },
  {
    id: "banner_B_minimal_left",
    file: "banner_B_minimal_left.png",
    kind: "banner" as const,
    label: "배너 B · 좌측 북커버",
    w: 2560,
    h: 1440,
  },
] as const;

export type BrandKitAsset = (typeof BRAND_KIT_FILES)[number];

const GRAIN = `
.grain::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.045;
  background-image: url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.9 0 0 0 0 0.88 0 0 0 0 0.82 0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`,
  )}");
  background-size: 180px 180px;
  mix-blend-mode: overlay;
}`;

function shell(w: number, h: number, body: string): string {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<style>
${fontFaceCss()}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: ${w}px;
  height: ${h}px;
  overflow: hidden;
  background: ${C.bg};
  -webkit-font-smoothing: antialiased;
}
.canvas {
  position: relative;
  width: ${w}px;
  height: ${h}px;
  background: ${C.bg};
  overflow: hidden;
}
${GRAIN}
</style>
</head>
<body>${body}</body>
</html>`;
}

/** 원형 크롭 안전 원 — 반경 = 캔버스 반폭의 65% */
function logoSafeCss(): string {
  return `
.safe {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 650px;
  height: 650px;
  margin: -325px 0 0 -325px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}`;
}

function logoA(): string {
  return shell(
    1000,
    1000,
    `<div class="canvas grain">
<style>
${logoSafeCss()}
.mark {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.line1, .line2 {
  font-family: "Noto Serif KR", "Hahmlet", serif;
  font-weight: 700;
  font-size: 118px;
  line-height: 1.12;
  color: ${C.ivory};
  letter-spacing: 0.42em;
  padding-left: 0.42em;
}
.line2 { margin-top: 10px; }
.rule {
  width: 48px;
  height: 2px;
  margin-top: 36px;
  background: ${C.gold};
}
.en {
  margin-top: 22px;
  font-family: "Noto Serif", "Noto Serif KR", serif;
  font-weight: 400;
  font-size: 18px;
  color: ${C.mute};
  letter-spacing: 0.28em;
  padding-left: 0.28em;
  text-transform: uppercase;
}
</style>
<div class="safe">
  <div class="mark">
    <div class="line1">떡 한</div>
    <div class="line2">조 각</div>
    <div class="rule"></div>
    <div class="en">BREAD PIECE</div>
  </div>
</div>
</div>`,
  );
}

function logoB(): string {
  return shell(
    1000,
    1000,
    `<div class="canvas grain">
<style>
${logoSafeCss()}
.ring {
  position: relative;
  width: 420px;
  height: 420px;
  border-radius: 50%;
  border: 1.5px solid ${C.goldSoft};
  display: flex;
  align-items: center;
  justify-content: center;
}
.mono {
  display: flex;
  align-items: center;
  gap: 28px;
  font-family: "Noto Serif", "Noto Serif KR", serif;
  font-weight: 400;
  font-size: 168px;
  line-height: 1;
  color: ${C.ivory};
  letter-spacing: 0.02em;
}
.mono .div {
  width: 1px;
  height: 112px;
  background: ${C.gold};
  opacity: 0.85;
  flex-shrink: 0;
}
.cap {
  margin-top: 44px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}
.dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: ${C.gold};
}
.verse {
  font-family: "Noto Serif", "Noto Serif KR", serif;
  font-weight: 400;
  font-size: 16px;
  color: ${C.mute};
  letter-spacing: 0.22em;
  padding-left: 0.22em;
}
</style>
<div class="safe">
  <div class="ring">
    <div class="mono">
      <span>B</span>
      <span class="div" aria-hidden="true"></span>
      <span>S</span>
    </div>
  </div>
  <div class="cap">
    <span class="dot" aria-hidden="true"></span>
    <span class="verse">JOHN 6:48</span>
  </div>
</div>
</div>`,
  );
}

function logoC(): string {
  return shell(
    1000,
    1000,
    `<div class="canvas grain">
<style>
${logoSafeCss()}
.seal {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.glyph {
  font-family: "Noto Serif KR", "Hahmlet", serif;
  font-weight: 700;
  font-size: 280px;
  line-height: 1;
  color: ${C.ivory};
  letter-spacing: 0;
}
.stamp {
  position: absolute;
  top: 28px;
  right: -8px;
  width: 8px;
  height: 8px;
  background: ${C.gold};
}
</style>
<div class="safe">
  <div class="seal">
    <span class="glyph">떡</span>
    <span class="stamp" aria-hidden="true"></span>
  </div>
</div>
</div>`,
  );
}

function logoD(): string {
  return shell(
    1000,
    1000,
    `<div class="canvas grain">
<style>
${logoSafeCss()}
.symbol {
  position: relative;
  width: 280px;
  height: 220px;
}
.arch {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 48px;
  height: 70px;
}
.beam {
  position: absolute;
  left: 50%;
  top: 0;
  width: 1.5px;
  height: 168px;
  margin-left: -0.75px;
  background: ${C.gold};
}
</style>
<div class="safe">
  <div class="symbol" aria-hidden="true">
    <svg class="arch" viewBox="0 0 280 70" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 52 C70 8, 210 8, 266 52" stroke="${C.ivory}" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M36 58 C90 28, 190 28, 244 58" stroke="${C.gold}" stroke-width="1.5" stroke-linecap="round" opacity="0.75"/>
    </svg>
    <div class="beam"></div>
  </div>
</div>
</div>`,
  );
}

/** 유튜브 안전 영역 1546×423 — 캔버스 정중앙 */
function bannerSafeCss(): string {
  return `
.vignette {
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse 70% 55% at 50% 48%, transparent 35%, rgba(0,0,0,0.38) 100%);
  pointer-events: none;
}
.safe {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 1546px;
  height: 423px;
  margin: -211.5px 0 0 -773px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}`;
}

function bannerA(): string {
  return shell(
    2560,
    1440,
    `<div class="canvas grain">
<style>
${bannerSafeCss()}
.safe { align-items: center; text-align: center; }
.label {
  font-family: "Noto Serif", "Noto Serif KR", serif;
  font-weight: 400;
  font-size: 22px;
  color: ${C.gold};
  letter-spacing: 0.22em;
  padding-left: 0.22em;
  margin-bottom: 36px;
}
.title {
  font-family: "Noto Serif KR", "Hahmlet", serif;
  font-weight: 700;
  font-size: 64px;
  line-height: 1.28;
  color: ${C.ivory};
  letter-spacing: -0.01em;
  max-width: 1400px;
}
.title .gold { color: ${C.gold}; }
.sig {
  margin-top: 40px;
  font-family: "Noto Serif KR", "Noto Serif", serif;
  font-weight: 400;
  font-size: 20px;
  color: ${C.mute};
  letter-spacing: 0.04em;
  white-space: nowrap;
}
</style>
<div class="vignette"></div>
<div class="safe">
  <div class="label">JOHN 6 : 48  ·  I AM THE BREAD OF LIFE</div>
  <div class="title">떡 한 조각, <span class="gold">생명의 떡</span>을 나누는 곳</div>
  <div class="sig">원어 한 단어 · 말씀 바로 읽기 · 설교 한 조각 &nbsp;&nbsp;|&nbsp;&nbsp; @breadpiece.sy · Seungyong Shin</div>
</div>
</div>`,
  );
}

function bannerB(): string {
  return shell(
    2560,
    1440,
    `<div class="canvas grain">
<style>
${bannerSafeCss()}
.safe {
  align-items: flex-start;
  flex-direction: row;
  gap: 36px;
  padding-left: 8px;
}
.bar {
  width: 2px;
  align-self: stretch;
  min-height: 160px;
  background: ${C.gold};
  flex-shrink: 0;
  margin-top: 8px;
  margin-bottom: 8px;
}
.copy {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: flex-start;
  text-align: left;
  gap: 22px;
}
.main {
  font-family: "Noto Serif KR", "Hahmlet", serif;
  font-weight: 700;
  font-size: 72px;
  line-height: 1.2;
  color: ${C.ivory};
  letter-spacing: -0.015em;
}
.sub {
  font-family: "Noto Serif KR", "Noto Serif", serif;
  font-weight: 400;
  font-size: 28px;
  color: ${C.mute};
  letter-spacing: 0.02em;
}
</style>
<div class="vignette"></div>
<div class="safe">
  <div class="bar" aria-hidden="true"></div>
  <div class="copy">
    <div class="main">떡한조각 · 신승용</div>
    <div class="sub">생명의 떡을 나누는 곳 (요 6:48)</div>
  </div>
</div>
</div>`,
  );
}

const BUILDERS: Record<string, () => string> = {
  logo_A_editorial_kr: logoA,
  logo_B_monogram_en: logoB,
  logo_C_single_seal: logoC,
  logo_D_minimal_line: logoD,
  banner_A_dark_editorial: bannerA,
  banner_B_minimal_left: bannerB,
};

async function waitFonts(page: import("playwright").Page) {
  await page.evaluate(`(async () => {
    const queries = [
      '700 118px "Noto Serif KR"',
      '400 168px "Noto Serif"',
      '700 280px "Noto Serif KR"',
      '700 64px "Noto Serif KR"',
      '400 22px "Noto Serif"',
      '400 72px Hahmlet',
    ];
    await document.fonts.ready;
    for (const q of queries) {
      try { await document.fonts.load(q); } catch (e) {}
    }
    await document.fonts.ready;
  })()`);
}

export async function renderBrandKit(opts?: {
  only?: string[];
}): Promise<{ outDir: string; files: string[] }> {
  ensureDir(OUT);
  const targets = opts?.only?.length
    ? BRAND_KIT_FILES.filter((a) => opts.only!.includes(a.id) || opts.only!.includes(a.file))
    : [...BRAND_KIT_FILES];

  const browser = await chromium.launch({ headless: true });
  const files: string[] = [];
  try {
    for (const asset of targets) {
      const build = BUILDERS[asset.id];
      if (!build) throw new Error(`알 수 없는 자산: ${asset.id}`);
      const page = await browser.newPage({
        viewport: { width: asset.w, height: asset.h },
        deviceScaleFactor: 1,
      });
      await page.setContent(build(), { waitUntil: "load" });
      await waitFonts(page);
      const outPath = path.join(OUT, asset.file);
      await page.screenshot({
        path: outPath,
        type: "png",
        clip: { x: 0, y: 0, width: asset.w, height: asset.h },
        omitBackground: false,
      });
      await page.close();
      files.push(asset.file);
      console.log(`✓ ${asset.file} (${asset.w}×${asset.h})`);
    }
  } finally {
    await browser.close();
  }
  return { outDir: OUT, files };
}

export function listBrandKitOnDisk(): {
  file: string;
  label: string;
  kind: "logo" | "banner";
  url: string;
  exists: boolean;
  bytes: number | null;
  mtime: number | null;
}[] {
  return BRAND_KIT_FILES.map((a) => {
    const p = path.join(OUT, a.file);
    let exists = false;
    let bytes: number | null = null;
    let mtime: number | null = null;
    try {
      const st = fs.statSync(p);
      exists = st.isFile();
      bytes = st.size;
      mtime = st.mtimeMs;
    } catch {
      /* missing */
    }
    return {
      file: a.file,
      label: a.label,
      kind: a.kind,
      url: `/output/_brand_kit/${encodeURIComponent(a.file)}`,
      exists,
      bytes,
      mtime,
    };
  });
}

async function main() {
  console.log("브랜드 키트 렌더 →", OUT);
  const { files } = await renderBrandKit();
  console.log(`완료: ${files.length}개 → ${OUT}`);
}

const isDirect =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]!) === path.resolve(fileURLToPath(import.meta.url));

if (isDirect) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
