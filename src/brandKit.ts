/**
 * 타이포 브랜드 키트 — 굵은 영문 BREAD PIECE + 하단 한글
 * 프로필 로고 4종 (1000×1000) + 유튜브 배너 2종 (2560×1440)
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
  goldRing: "rgba(196, 154, 69, 0.35)",
  mute: "#9A9184",
  paper: "#F4EEE3",
  ink: "#1A1816",
  burgundy: "#8C2D19",
} as const;

export const BRAND_KIT_FILES = [
  {
    id: "logo_A_bold_serif_dark",
    file: "logo_A_bold_serif_dark.png",
    kind: "logo" as const,
    label: "A · 굵은 세리프 다크",
    w: 1000,
    h: 1000,
  },
  {
    id: "logo_B_heavy_sans_dark",
    file: "logo_B_heavy_sans_dark.png",
    kind: "logo" as const,
    label: "B · 굵은 고딕 다크",
    w: 1000,
    h: 1000,
  },
  {
    id: "logo_C_ivory_classic",
    file: "logo_C_ivory_classic.png",
    kind: "logo" as const,
    label: "C · 아이보리 클래식",
    w: 1000,
    h: 1000,
  },
  {
    id: "logo_D_horizontal_badge",
    file: "logo_D_horizontal_badge.png",
    kind: "logo" as const,
    label: "D · 가로 배지",
    w: 1000,
    h: 1000,
  },
  {
    id: "banner_A_dark",
    file: "banner_A_dark.png",
    kind: "banner" as const,
    label: "배너 A · 다크",
    w: 2560,
    h: 1440,
  },
  {
    id: "banner_B_ivory",
    file: "banner_B_ivory.png",
    kind: "banner" as const,
    label: "배너 B · 아이보리",
    w: 2560,
    h: 1440,
  },
] as const;

export type BrandKitAsset = (typeof BRAND_KIT_FILES)[number];

const KEEP_FILES = new Set(BRAND_KIT_FILES.map((a) => a.file));

const GRAIN = `
.grain::after {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.04;
  background-image: url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.9 0 0 0 0 0.88 0 0 0 0 0.82 0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>`,
  )}");
  background-size: 180px 180px;
  mix-blend-mode: overlay;
}`;

function shell(w: number, h: number, bg: string, body: string): string {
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
  background: ${bg};
  -webkit-font-smoothing: antialiased;
}
.canvas {
  position: relative;
  width: ${w}px;
  height: ${h}px;
  background: ${bg};
  overflow: hidden;
}
${GRAIN}
</style>
</head>
<body>${body}</body>
</html>`;
}

/** 원형 프로필 — 메인 영문이 가로 62~68%를 채우도록 중앙 배치 */
function logoSafeCss(): string {
  return `
.safe {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 680px;
  height: 680px;
  margin: -340px 0 0 -340px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.mark {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.en {
  font-weight: 700;
  color: ${C.ivory};
}
.stack {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}
.kr {
  font-weight: 700;
  text-box-trim: trim-both;
  text-box-edge: cap alphabetic;
}`;
}

function logoA(): string {
  return shell(
    1000,
    1000,
    C.bg,
    `<div class="canvas grain">
<style>
${logoSafeCss()}
.ring {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 936px;
  height: 936px;
  margin: -468px 0 0 -468px;
  border-radius: 50%;
  border: 2px solid ${C.goldRing};
  pointer-events: none;
}
.line {
  font-family: "Hahmlet", "Noto Serif", serif;
  font-size: 164px;
  line-height: 0.95;
  letter-spacing: -0.02em;
  color: ${C.ivory};
}
.line.gold { color: ${C.gold}; }
.rule {
  width: 56px;
  height: 3px;
  margin: 24px 0;
  background: ${C.gold};
}
.kr {
  font-family: "Noto Serif KR", "Noto Serif", serif;
  font-size: 42px;
  color: ${C.ivory};
  letter-spacing: 0.18em;
  padding-left: 0.18em;
}
</style>
<div class="ring" aria-hidden="true"></div>
<div class="safe">
  <div class="mark">
    <div class="stack">
      <div class="en line">BREAD</div>
      <div class="en line gold">PIECE</div>
    </div>
    <div class="rule" aria-hidden="true"></div>
    <div class="kr">떡 한 조각</div>
  </div>
</div>
</div>`,
  );
}

function logoB(): string {
  return shell(
    1000,
    1000,
    C.bg,
    `<div class="canvas grain">
<style>
${logoSafeCss()}
.line {
  font-family: "Pretendard", sans-serif;
  font-weight: 800;
  font-size: 204px;
  line-height: 0.96;
  letter-spacing: -0.03em;
  color: ${C.ivory};
}
.dot { color: ${C.gold}; }
.kr {
  margin-top: 28px;
  font-family: "Noto Serif KR", "Noto Serif", serif;
  font-size: 40px;
  color: ${C.gold};
  letter-spacing: 0.15em;
  padding-left: 0.15em;
}
</style>
<div class="safe">
  <div class="mark">
    <div class="stack">
      <div class="en line">BREAD</div>
      <div class="en line">PIECE<span class="dot">.</span></div>
    </div>
    <div class="kr">떡 한 조각 · 신승용</div>
  </div>
</div>
</div>`,
  );
}

function logoC(): string {
  return shell(
    1000,
    1000,
    C.paper,
    `<div class="canvas grain">
<style>
${logoSafeCss()}
.line {
  font-family: "Hahmlet", "Noto Serif", serif;
  font-size: 164px;
  line-height: 0.95;
  letter-spacing: -0.02em;
  color: ${C.ink};
}
.rule {
  width: 60px;
  height: 3px;
  margin: 24px 0;
  background: ${C.burgundy};
}
.kr {
  font-family: "Noto Serif KR", "Noto Serif", serif;
  font-size: 42px;
  color: ${C.burgundy};
  letter-spacing: 0.18em;
  padding-left: 0.18em;
}
</style>
<div class="safe">
  <div class="mark">
    <div class="stack">
      <div class="en line">BREAD</div>
      <div class="en line">PIECE</div>
    </div>
    <div class="rule" aria-hidden="true"></div>
    <div class="kr">떡 한 조각</div>
  </div>
</div>
</div>`,
  );
}

function logoD(): string {
  return shell(
    1000,
    1000,
    C.bg,
    `<div class="canvas grain">
<style>
${logoSafeCss()}
.frame {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 680px;
}
.bar {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.bar span {
  display: block;
  height: 2px;
  background: ${C.gold};
}
.bar.top { margin-bottom: 28px; }
.bar.bot { margin-top: 28px; }
.main {
  font-family: "Hahmlet", "Noto Serif", serif;
  font-size: 88px;
  line-height: 1;
  letter-spacing: -0.02em;
  color: ${C.ivory};
  white-space: nowrap;
}
.kr {
  margin-top: 18px;
  font-family: "Noto Serif KR", "Noto Serif", serif;
  font-size: 38px;
  color: ${C.gold};
  letter-spacing: 0.08em;
}
</style>
<div class="safe">
  <div class="frame">
    <div class="bar top" aria-hidden="true"><span></span><span></span></div>
    <div class="en main">BREAD PIECE</div>
    <div class="kr">떡 한 조각 · 생명의 떡</div>
    <div class="bar bot" aria-hidden="true"><span></span><span></span></div>
  </div>
</div>
</div>`,
  );
}

/** 유튜브 안전 영역 1546×423 — 캔버스 정중앙 */
function bannerSafeCss(): string {
  return `
.safe {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 1546px;
  height: 423px;
  margin: -211.5px 0 0 -773px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}
.title {
  font-family: "Hahmlet", "Noto Serif", serif;
  font-weight: 700;
  font-size: 148px;
  line-height: 1;
  letter-spacing: -0.02em;
}
.title .gold { color: ${C.gold}; }
.sub {
  margin-top: 36px;
  font-family: "Noto Serif KR", "Noto Serif", serif;
  font-weight: 700;
  font-size: 38px;
  line-height: 1.35;
  letter-spacing: 0.02em;
  text-box-trim: trim-both;
  text-box-edge: cap alphabetic;
}`;
}

function bannerA(): string {
  return shell(
    2560,
    1440,
    C.bg,
    `<div class="canvas grain">
<style>
${bannerSafeCss()}
.title { color: ${C.ivory}; }
.sub { color: ${C.ivory}; }
.sub .gold { color: ${C.gold}; }
</style>
<div class="safe">
  <div class="title">BREAD <span class="gold">PIECE</span></div>
  <div class="sub">“떡 한 조각, 생명의 떡을 나누는 곳” <span class="gold">— 요한복음 6:48 · 신승용</span></div>
</div>
</div>`,
  );
}

function bannerB(): string {
  return shell(
    2560,
    1440,
    C.paper,
    `<div class="canvas grain">
<style>
${bannerSafeCss()}
.title { color: ${C.ink}; }
.title .gold { color: ${C.burgundy}; }
.sub { color: ${C.ink}; }
.sub .gold { color: ${C.burgundy}; }
</style>
<div class="safe">
  <div class="title">BREAD <span class="gold">PIECE</span></div>
  <div class="sub">“떡 한 조각, 생명의 떡을 나누는 곳” <span class="gold">— 요한복음 6:48 · 신승용</span></div>
</div>
</div>`,
  );
}

const BUILDERS: Record<string, () => string> = {
  logo_A_bold_serif_dark: logoA,
  logo_B_heavy_sans_dark: logoB,
  logo_C_ivory_classic: logoC,
  logo_D_horizontal_badge: logoD,
  banner_A_dark: bannerA,
  banner_B_ivory: bannerB,
};

async function waitFonts(page: import("playwright").Page) {
  await page.evaluate(`(async () => {
    const queries = [
      '700 164px Hahmlet',
      '800 204px Pretendard',
      '700 88px Hahmlet',
      '700 148px Hahmlet',
      '700 42px "Noto Serif KR"',
      '700 40px "Noto Serif KR"',
      '700 38px "Noto Serif KR"',
    ];
    await document.fonts.ready;
    for (const q of queries) {
      try { await document.fonts.load(q); } catch (e) {}
    }
    await document.fonts.ready;
  })()`);
}

function wipeStaleAssets() {
  ensureDir(OUT);
  for (const name of fs.readdirSync(OUT)) {
    if (!KEEP_FILES.has(name)) {
      fs.rmSync(path.join(OUT, name), { recursive: true, force: true });
    }
  }
}

export async function renderBrandKit(opts?: {
  only?: string[];
}): Promise<{ outDir: string; files: string[] }> {
  wipeStaleAssets();
  const targets = opts?.only?.length
    ? BRAND_KIT_FILES.filter(
        (a) => opts.only!.includes(a.id) || opts.only!.includes(a.file),
      )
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
