import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { chromium } from "playwright";
import {
  computeOverlayBoost,
  prepareBgCache,
  resolveSlideBg,
  type BgCache,
} from "./bg.js";
import { fontFaceCss, root } from "./fonts.js";
import type { LayoutMode } from "./layoutMode.js";
import { getLayout } from "./layoutMode.js";
import { normalizePost } from "./normalize.js";
import {
  applyProfileOverlay,
  applyProfileTypo,
  ensureCommunityPoll as ensurePoll,
  PLATFORM_PROFILES,
  type PlatformProfile,
} from "./platformProfiles.js";
import { validatePost } from "./schema.js";
import { masterCardPng } from "./pngMaster.js";
import {
  CARD,
  OUTPUT,
  RENDER_SCALE,
  VIDEO,
  outputSizeForMode,
  overflowFit,
  themes,
} from "./theme.js";
import type {
  BrandConfig,
  CoverSlide,
  Post,
  ResolvedBg,
  Slide,
  VerseSlide,
} from "./types.js";
import { DocumentShell, SlideView } from "./templates/index.js";
import { CommunitySummaryView } from "./templates/CommunitySummary.js";
import { DEFAULT_TYPO, type Typo } from "./typo.js";
import { TypoProvider } from "./TypoContext.js";
import { LayoutProvider } from "./LayoutContext.js";
import { wrapChannels } from "./textWrap.js";
import { buildUploadHtml } from "./uploadHtml.js";
import { renderMotionMaster } from "./motionVideo.js";
import { copyFile, ensureDir, shareMasterVideo } from "./video.js";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function loadJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

function htmlDocument(bodyMarkup: string): string {
  const shell = renderToStaticMarkup(
    React.createElement(DocumentShell, { fontCss: fontFaceCss() }),
  );
  return `<!DOCTYPE html>${shell.replace(
    /<body><\/body>/,
    `<body>${bodyMarkup}</body>`,
  )}`;
}

async function waitForReady(page: import("playwright").Page) {
  await page.evaluate(`(async () => {
    await document.fonts.ready;
    const images = Array.from(document.images);
    await Promise.all(
      images.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((resolve, reject) => {
              img.addEventListener("load", () => resolve(), { once: true });
              img.addEventListener(
                "error",
                () => reject(new Error("이미지 로드 실패: " + img.src)),
                { once: true },
              );
            }),
      ),
    );
  })()`);
}

async function assertFontsLoaded(page: import("playwright").Page) {
  const result = await page.evaluate(`(async () => {
    const queries = [
      "700 72px MaruBuri",
      "400 36px MaruBuri",
      "500 34px Pretendard",
      "600 22px Pretendard",
      "800 30px Pretendard",
      "900 150px Pretendard",
      '400 72px "Noto Serif KR"',
      '700 72px "Noto Serif KR"',
      '400 72px "Gowun Batang"',
      '700 72px "Gowun Batang"',
      "400 72px RIDIBatang",
      '400 72px "Nanum Myeongjo"',
      "400 72px Hahmlet",
      '400 72px "Gowun Dodum"',
      '400 72px "IBM Plex Sans KR"',
      '400 72px "Nanum Gothic"',
      '400 100px "Noto Serif"',
      '400 100px "Noto Serif Hebrew"',
      '900 100px "Noto Sans"',
      '900 100px "Noto Sans Hebrew"',
    ];
    await document.fonts.ready;
    for (const q of queries) {
      try { await document.fonts.load(q); } catch (e) {}
    }
    await document.fonts.ready;
    const checks = {};
    for (const q of queries) checks[q] = document.fonts.check(q);
    return checks;
  })()`) as Record<string, boolean>;

  console.log("document.fonts.check:");
  for (const [query, ok] of Object.entries(result)) {
    console.log(`  ${ok ? "✓" : "✗"} ${query} → ${ok}`);
  }
  const failed = Object.entries(result).filter(([, ok]) => !ok);
  if (failed.length > 0) {
    throw new Error(
      `폰트 로드 실패: ${failed.map(([q]) => q).join(", ")}. assets/fonts를 확인하세요.`,
    );
  }
}

/** 텍스트 블록 전체가 안전 영역 안에 있도록 축소 */
async function fitOverflow(
  page: import("playwright").Page,
  mode: LayoutMode,
): Promise<boolean> {
  const L = getLayout(mode);
  const params = JSON.stringify({
    step: overflowFit.step,
    minScale: overflowFit.minScale,
    safeTop: L.safeTop,
    safeBottom: L.safeBottom,
    safeX: L.safeX,
    safeRight: L.safeRight,
  });
  return page.evaluate(`(async (params) => {
    const { step, minScale, safeTop, safeBottom, safeX, safeRight } = params;
    const card = document.querySelector(".card");
    if (!card) return true;
    const content = card.querySelector("[data-fit]");
    if (!content) return true;

    function overflows() {
      const cardRect = card.getBoundingClientRect();
      const inset = {
        top: cardRect.top + safeTop,
        left: cardRect.left + safeX,
        right: cardRect.right - safeRight,
        bottom: cardRect.bottom - safeBottom,
      };
      const tol = 2;
      const clips = content.querySelectorAll("[data-check-clip]");
      const blocks = content.querySelectorAll("[data-text-block]");
      const targets =
        clips.length > 0 ? clips : blocks.length > 0 ? blocks : [content];
      for (const node of targets) {
        const r = node.getBoundingClientRect();
        if (r.width < 1 && r.height < 1) continue;
        if (
          r.bottom > inset.bottom + tol ||
          r.top < inset.top - tol ||
          r.right > inset.right + tol ||
          r.left < inset.left - tol ||
          r.bottom > cardRect.bottom + tol ||
          r.top < cardRect.top - tol ||
          r.right > cardRect.right + tol ||
          r.left < cardRect.left - tol
        ) {
          return true;
        }
      }
      return false;
    }

    let scale = 1;
    while (overflows() && scale > minScale + 0.0001) {
      scale = Math.max(minScale, +(scale - step).toFixed(4));
      content.style.zoom = String(scale);
      await document.fonts.ready;
    }
    return !overflows();
  })(${params})`);
}

export type ClipIssue = {
  slide: number;
  mode: string;
  snippet: string;
  reason: string;
};

/** 렌더 후 잘림 검사 — mark 포함 */
async function inspectClips(
  page: import("playwright").Page,
  mode: LayoutMode,
  slideNum: number,
): Promise<ClipIssue[]> {
  const L = getLayout(mode);
  const params = JSON.stringify({
    safeTop: L.safeTop,
    safeBottom: L.safeBottom,
    safeX: L.safeX,
    safeRight: L.safeRight,
    slideNum,
    mode,
  });
  return page.evaluate(`((params) => {
    const { safeTop, safeBottom, safeX, safeRight, slideNum, mode } = params;
    const card = document.querySelector(".card");
    if (!card) return [];
    const cardRect = card.getBoundingClientRect();
    const inset = {
      top: cardRect.top + safeTop,
      left: cardRect.left + safeX,
      right: cardRect.right - safeRight,
      bottom: cardRect.bottom - safeBottom,
    };
    const tol = 1;
    const issues = [];

    function clippedByOverflowAncestor(el) {
      let cur = el.parentElement;
      while (cur && cur !== card) {
        const st = getComputedStyle(cur);
        const ox = st.overflowX;
        const oy = st.overflowY;
        const clips =
          ox === "hidden" ||
          ox === "clip" ||
          oy === "hidden" ||
          oy === "clip" ||
          st.overflow === "hidden" ||
          st.overflow === "clip";
        if (clips) {
          const er = el.getBoundingClientRect();
          const cr = cur.getBoundingClientRect();
          if (
            er.bottom > cr.bottom + tol ||
            er.top < cr.top - tol ||
            er.right > cr.right + tol ||
            er.left < cr.left - tol
          ) {
            return true;
          }
          // overflow:hidden 조상 안에서 내용이 잘리는 경우
          if (cur.scrollHeight > cur.clientHeight + 1 && er.bottom > cr.bottom + tol) {
            return true;
          }
        }
        cur = cur.parentElement;
      }
      return false;
    }

    const nodes = card.querySelectorAll("[data-check-clip], [data-mark]");
    for (const node of nodes) {
      const text = (node.textContent || "").trim().replace(/\\s+/g, " ");
      if (!text && !node.hasAttribute("data-mark")) continue;
      const snippet = (text || "(장식)").slice(0, 24);
      const r = node.getBoundingClientRect();
      const isMark = node.hasAttribute("data-mark");

      // text-box-trim은 scrollHeight>clientHeight 오탐을 내므로,
      // overflow:hidden 조상으로 실제로 잘릴 때만 내부 잘림으로 본다.
      if (clippedByOverflowAncestor(node)) {
        issues.push({
          slide: slideNum,
          mode,
          snippet,
          reason: "아래 잘림",
        });
        continue;
      }

      const outsideCanvas =
        r.bottom > cardRect.bottom + tol ||
        r.top < cardRect.top - tol ||
        r.right > cardRect.right + tol ||
        r.left < cardRect.left - tol;

      if (isMark) {
        if (outsideCanvas) {
          issues.push({
            slide: slideNum,
            mode,
            snippet,
            reason: "캔버스 밖으로 잘림",
          });
        }
        continue;
      }

      if (outsideCanvas) {
        issues.push({
          slide: slideNum,
          mode,
          snippet,
          reason: "캔버스 밖으로 잘림",
        });
        continue;
      }

      if (
        r.bottom > inset.bottom + tol ||
        r.top < inset.top - tol ||
        r.right > inset.right + tol ||
        r.left < inset.left - tol
      ) {
        issues.push({
          slide: slideNum,
          mode,
          snippet,
          reason: "안전 영역 밖으로 잘림",
        });
      }
    }
    return issues;
  })(${params})`) as Promise<ClipIssue[]>;
}

function formatClipMessage(issue: ClipIssue): string {
  return `${issue.slide}장 '${issue.snippet}' ${issue.reason}`;
}

async function resolveBgForSlide(
  post: Post,
  slide: Slide,
  pageIndex: number,
  mode: LayoutMode,
  cache: BgCache | null,
  profile?: PlatformProfile,
): Promise<ResolvedBg> {
  const base = resolveSlideBg(post, slide, pageIndex, mode, cache);
  if (!base || !cache) return null;
  if (post.theme === "paper") return base;
  const key =
    mode === "vertical" || mode === "shorts"
      ? "vertical"
      : mode === "square"
        ? "square"
        : "feed";
  const L = getLayout(mode);
  const boost = await computeOverlayBoost(cache[key], L.width, L.height);
  const overlay = applyProfileOverlay(base.overlay, profile ?? PLATFORM_PROFILES.instagram);
  return { ...base, overlayBoost: boost, overlay };
}

async function renderSlidePng(
  page: import("playwright").Page,
  slide: Slide,
  post: Post,
  handle: string,
  pageNum: number,
  mode: LayoutMode,
  outFile: string,
  resolvedBg: ResolvedBg,
  options?: {
    typo?: Typo;
    textAlign?: "start" | "center";
    hookBanner?: string;
  },
): Promise<ClipIssue[]> {
  const L = getLayout(mode);
  const typo = options?.typo ?? post.typo ?? DEFAULT_TYPO;
  let body = renderToStaticMarkup(
    React.createElement(SlideView, {
      slide,
      theme: post.theme,
      page: pageNum,
      total: post.slides.length,
      handle,
      series: post.series,
      mode,
      resolvedBg,
      typo,
      textAlign: options?.textAlign,
    }),
  );
  if (options?.hookBanner) {
    const banner = `<div data-mark style="position:absolute;left:${L.safeX}px;right:${L.safeRight}px;top:${Math.max(24, L.safeTop - 120)}px;z-index:8;text-align:center;font-family:Pretendard,sans-serif;font-weight:700;font-size:42px;line-height:1.25;color:#EDE6D8;background:rgba(18,17,16,0.72);padding:14px 18px;border-radius:8px;word-break:keep-all;">${escapeHtml(options.hookBanner)}</div>`;
    body = body.replace(
      /(<div class="card"[^>]*>)/,
      `$1${banner}`,
    );
  }
  await page.setViewportSize({ width: L.width, height: L.height });
  await page.setContent(htmlDocument(body), { waitUntil: "load" });
  await waitForReady(page);
  await fitOverflow(page, mode);
  const issues = await inspectClips(page, mode, pageNum);
  await page.screenshot({
    path: outFile,
    type: "png",
    clip: { x: 0, y: 0, width: L.width, height: L.height },
  });
  const outSize = outputSizeForMode(mode);
  await masterCardPng(outFile, outSize.w, outSize.h);
  return issues;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function ensureCommunityPoll(post: Post): {
  question: string;
  options: string[];
} {
  const cover = post.slides.find((s) => s.type === "cover") as
    | CoverSlide
    | undefined;
  return ensurePoll({
    pollQuestion: post.channels.community.pollQuestion,
    pollOptions: post.channels.community.pollOptions,
    coverTitle: cover?.title,
    series: post.series,
  });
}

function communitySummaryCopy(post: Post): {
  question: string;
  verse?: string;
  verseRef?: string;
} {
  const cover = post.slides.find((s) => s.type === "cover") as
    | CoverSlide
    | undefined;
  const verseSlide = post.slides.find((s) => s.type === "verse") as
    | VerseSlide
    | undefined;
  const poll = ensureCommunityPoll(post);
  return {
    question: poll.question || cover?.title || post.series,
    verse: verseSlide?.verse,
    verseRef: verseSlide?.ref,
  };
}

async function buildOverview(
  page: import("playwright").Page,
  post: Post,
  handle: string,
  outPath: string,
  cache: BgCache | null,
) {
  const total = post.slides.length;
  const cols = Math.min(3, total);
  const rows = Math.ceil(total / cols);
  const gap = 24;
  const width = cols * CARD.width + (cols + 1) * gap;
  const height = rows * CARD.height + (rows + 1) * gap;

  const cards: string[] = [];
  for (let i = 0; i < post.slides.length; i++) {
    const slide = post.slides[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const left = gap + col * (CARD.width + gap);
    const top = gap + row * (CARD.height + gap);
    const resolvedBg = await resolveBgForSlide(post, slide, i, "feed", cache);
    const markup = renderToStaticMarkup(
      React.createElement(SlideView, {
        slide,
        theme: post.theme,
        page: i + 1,
        total,
        handle,
        series: post.series,
        mode: "feed",
        resolvedBg,
        typo: post.typo,
      }),
    );
    cards.push(
      `<div style="position:absolute;left:${left}px;top:${top}px;width:${CARD.width}px;height:${CARD.height}px;">${markup}</div>`,
    );
  }

  const shell = renderToStaticMarkup(
    React.createElement(DocumentShell, { fontCss: fontFaceCss() }),
  );
  const html = `<!DOCTYPE html>${shell
    .replace(
      /body \{ overflow: hidden; \}/,
      `body { overflow: hidden; background: #1a1a1a; }
.wrap{position:relative;width:${width}px;height:${height}px;}`,
    )
    .replace(
      /<body><\/body>/,
      `<body><div class="wrap">${cards.join("")}</div></body>`,
    )}`;

  await page.setViewportSize({ width, height });
  await page.setContent(html, { waitUntil: "load" });
  await waitForReady(page);
  await page.screenshot({
    path: outPath,
    type: "png",
    clip: { x: 0, y: 0, width, height },
  });
  const scale = OUTPUT.width / CARD.width;
  await masterCardPng(
    outPath,
    Math.round(width * scale),
    Math.round(height * scale),
  );
}

function writeTextOutputs(
  dirs: {
    feed: string;
    reels: string;
    threads: string;
    facebook: string;
    shorts: string;
    community: string;
    tiktok: string;
    outDir: string;
  },
  post: Post,
  clipLines: string[],
) {
  const igTags = post.channels.instagram.hashtags
    .map((t) => `#${t.replace(/^#/, "")}`)
    .join(" ");
  const reelsTags = post.channels.reels.hashtags
    .map((t) => `#${t.replace(/^#/, "")}`)
    .join(" ");
  const ytTags = post.channels.youtube.hashtags
    .map((t) => `#${t.replace(/^#/, "")}`)
    .join(" ");
  const tiktok = post.channels.tiktok;
  const tiktokTags = (tiktok?.hashtags || [])
    .map((t) => `#${t.replace(/^#/, "")}`)
    .join(" ");

  fs.writeFileSync(
    path.join(dirs.feed, "caption.txt"),
    `${post.channels.instagram.caption}\n\n${igTags}\n`,
    "utf8",
  );
  fs.writeFileSync(
    path.join(dirs.feed, "hashtags.txt"),
    `${igTags}\n`,
    "utf8",
  );
  if (post.channels.instagram.alt) {
    fs.writeFileSync(
      path.join(dirs.feed, "alt.txt"),
      `${post.channels.instagram.alt}\n`,
      "utf8",
    );
  }
  fs.writeFileSync(
    path.join(dirs.reels, "caption.txt"),
    reelsTags
      ? `${post.channels.reels.caption}\n\n${reelsTags}\n`
      : `${post.channels.reels.caption}\n`,
    "utf8",
  );
  if (reelsTags) {
    fs.writeFileSync(
      path.join(dirs.reels, "hashtags.txt"),
      `${reelsTags}\n`,
      "utf8",
    );
  }

  post.channels.threads.posts.forEach((text, i) => {
    fs.writeFileSync(
      path.join(dirs.threads, `post_${i + 1}.txt`),
      `${text}\n`,
      "utf8",
    );
  });
  if (post.channels.threads.topic) {
    fs.writeFileSync(
      path.join(dirs.threads, "topic.txt"),
      `${post.channels.threads.topic}\n`,
      "utf8",
    );
  }
  const attachCover = post.channels.threads.attachCover !== false;
  fs.writeFileSync(
    path.join(dirs.threads, "README.txt"),
    attachCover
      ? "post_1에 cover.png를 첨부하고, post_2·3은 답글로 이어서 올리세요\n"
      : "글만 올립니다. post_1 → post_2·3은 답글로 이어서 올리세요\n",
    "utf8",
  );

  fs.writeFileSync(
    path.join(dirs.facebook, "post.txt"),
    `${post.channels.facebook.post}\n`,
    "utf8",
  );
  fs.writeFileSync(
    path.join(dirs.facebook, "README.txt"),
    "5060 시니어 에디션: 글자 +22~25% · 본문 굵게 · 고대비 오버레이 · 장문 칼럼은 post.txt\n",
    "utf8",
  );
  if (post.channels.facebook.reelsCaption) {
    fs.writeFileSync(
      path.join(dirs.facebook, "reels_caption.txt"),
      `${post.channels.facebook.reelsCaption}\n`,
      "utf8",
    );
  }
  fs.writeFileSync(
    path.join(dirs.shorts, "title.txt"),
    `${post.channels.youtube.title}\n`,
    "utf8",
  );
  const ytDesc = ytTags
    ? `${post.channels.youtube.description.trimEnd()}\n\n${ytTags}\n`
    : `${post.channels.youtube.description}\n`;
  fs.writeFileSync(path.join(dirs.shorts, "description.txt"), ytDesc, "utf8");

  const poll = ensureCommunityPoll(post);
  fs.writeFileSync(
    path.join(dirs.community, "community.txt"),
    `${post.channels.community.text}\n`,
    "utf8",
  );
  fs.writeFileSync(
    path.join(dirs.community, "poll.txt"),
    `${poll.question}\n\n${poll.options.map((o, i) => `${i + 1}. ${o}`).join("\n")}\n`,
    "utf8",
  );
  fs.writeFileSync(
    path.join(dirs.community, "poll_question.txt"),
    `${poll.question}\n`,
    "utf8",
  );
  fs.writeFileSync(
    path.join(dirs.community, "poll_options.txt"),
    `${poll.options.join("\n")}\n`,
    "utf8",
  );

  if (tiktok) {
    fs.writeFileSync(
      path.join(dirs.tiktok, "caption.txt"),
      tiktokTags
        ? `${tiktok.caption}\n\n${tiktokTags}\n`
        : `${tiktok.caption}\n`,
      "utf8",
    );
    if (tiktok.hookText) {
      fs.writeFileSync(
        path.join(dirs.tiktok, "hook.txt"),
        `${tiktok.hookText}\n`,
        "utf8",
      );
    }
    if (tiktokTags) {
      fs.writeFileSync(
        path.join(dirs.tiktok, "hashtags.txt"),
        `${tiktokTags}\n`,
        "utf8",
      );
    }
  }

  const verify = post.verify
    .map((v) => `[ ] ${v.claim} — ${v.how}`)
    .join("\n");
  const clipSection =
    clipLines.length === 0
      ? "[잘림 검사] 통과 — 잘린 텍스트 없음"
      : `[잘림 검사] 실패\n${clipLines.map((l) => `- ${l}`).join("\n")}`;
  fs.writeFileSync(
    path.join(dirs.outDir, "checklist.txt"),
    `${verify}\n\n${clipSection}\n`,
    "utf8",
  );
}

let restoreUploadStatus: (() => void) | null = null;

async function main() {
  const inputArg = process.argv[2];
  if (!inputArg) {
    console.error("사용법: npm run build <posts/파일.json>");
    process.exit(1);
  }

  const postPath = path.isAbsolute(inputArg)
    ? inputArg
    : path.join(root, inputArg);
  if (!fs.existsSync(postPath)) {
    console.error(`원고 파일을 찾을 수 없습니다: ${postPath}`);
    process.exit(1);
  }

  const raw = loadJson<unknown>(postPath);
  validatePost(raw);
  const post = normalizePost(raw);
  post.channels = wrapChannels(post.channels);
  const brand = loadJson<BrandConfig>(path.join(root, "brand.config.json"));
  const cardHandle = brand.handle;

  const outDir = path.join(root, "output", post.id);
  const statusPath = path.join(outDir, "status.json");
  let savedStatus: string | null = null;
  if (fs.existsSync(statusPath)) {
    savedStatus = fs.readFileSync(statusPath, "utf8");
  }
  restoreUploadStatus = () => {
    if (!savedStatus) return;
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(statusPath, savedStatus, "utf8");
  };

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  console.log(`✓ 출력 폴더 초기화: output/${post.id}/`);

  const dirs = {
    outDir,
    feed: path.join(outDir, PLATFORM_PROFILES.instagram.folder),
    reels: path.join(outDir, PLATFORM_PROFILES.reels.folder),
    threads: path.join(outDir, PLATFORM_PROFILES.threads.folder),
    facebook: path.join(outDir, PLATFORM_PROFILES.facebook.folder),
    shorts: path.join(outDir, PLATFORM_PROFILES.shorts.folder),
    community: path.join(outDir, PLATFORM_PROFILES.community.folder),
    tiktok: path.join(outDir, PLATFORM_PROFILES.tiktok.folder),
  };
  for (const d of Object.values(dirs)) ensureDir(d);

  const baseTypo = post.typo ?? DEFAULT_TYPO;
  const fbProfile = PLATFORM_PROFILES.facebook;
  const fbTypo = applyProfileTypo(baseTypo, fbProfile);

  const bgCache = await prepareBgCache(post, outDir);
  if (bgCache) {
    console.log(
      post.theme === "paper"
        ? "✓ paper 사진 띠 캐시 (메모리)"
        : "✓ 흑백 배경 캐시 (메모리)",
    );
  }

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ deviceScaleFactor: RENDER_SCALE });

  await page.setContent(
    htmlDocument('<div style="font-family:MaruBuri">가</div>'),
    { waitUntil: "load" },
  );
  await assertFontsLoaded(page);

  const allIssues: ClipIssue[] = [];

  for (let i = 0; i < post.slides.length; i++) {
    const slide = post.slides[i];
    const pageNum = i + 1;
    const name = `${pad(pageNum)}.png`;

    const feedBg = await resolveBgForSlide(
      post,
      slide,
      i,
      "feed",
      bgCache,
      PLATFORM_PROFILES.instagram,
    );
    const feedFile = path.join(dirs.feed, name);
    const feedIssues = await renderSlidePng(
      page,
      slide,
      post,
      cardHandle,
      pageNum,
      "feed",
      feedFile,
      feedBg,
      { typo: baseTypo },
    );
    allIssues.push(...feedIssues);
    console.log(`✓ feed ${name}`);

    if (i === 0 && post.channels.threads.attachCover !== false) {
      copyFile(feedFile, path.join(dirs.threads, "cover.png"));
      console.log(`✓ threads cover.png`);
    }

    const fbBg = await resolveBgForSlide(
      post,
      slide,
      i,
      "feed",
      bgCache,
      fbProfile,
    );
    const fbFile = path.join(dirs.facebook, name);
    const fbIssues = await renderSlidePng(
      page,
      slide,
      post,
      cardHandle,
      pageNum,
      "feed",
      fbFile,
      fbBg,
      { typo: fbTypo, textAlign: fbProfile.textAlign },
    );
    allIssues.push(...fbIssues);
    console.log(`✓ facebook 5060 ${name}`);
  }

  const overviewPath = path.join(outDir, "overview.png");
  await buildOverview(page, post, cardHandle, overviewPath, bgCache);
  console.log(`✓ overview.png`);

  // 커뮤니티 요약 카드 (질문 + 구절)
  {
    const summary = communitySummaryCopy(post);
    const cover = post.slides.find((s) => s.type === "cover") as
      | CoverSlide
      | undefined;
    const squareBg = await resolveBgForSlide(
      post,
      cover ?? post.slides[0],
      0,
      "square",
      bgCache,
      PLATFORM_PROFILES.community,
    );
    const communityTypo = applyProfileTypo(
      baseTypo,
      PLATFORM_PROFILES.community,
    );
    const L = getLayout("square");
    const colors = themes[post.theme];
    const body = renderToStaticMarkup(
      React.createElement(
        LayoutProvider,
        {
          mode: "square",
          children: React.createElement(TypoProvider, {
            typo: communityTypo,
            children: React.createElement(CommunitySummaryView, {
              question: summary.question,
              verse: summary.verse,
              verseRef: summary.verseRef,
              colors,
              theme: post.theme,
              handle: cardHandle,
              series: post.series,
              resolvedBg: squareBg,
            }),
          }),
        },
      ),
    );
    const squarePath = path.join(dirs.community, "cover_square.png");
    await page.setViewportSize({ width: L.width, height: L.height });
    await page.setContent(htmlDocument(body), { waitUntil: "load" });
    await waitForReady(page);
    await fitOverflow(page, "square");
    const sqIssues = await inspectClips(page, "square", 1);
    allIssues.push(...sqIssues);
    await page.screenshot({
      path: squarePath,
      type: "png",
      clip: { x: 0, y: 0, width: L.width, height: L.height },
    });
    await masterCardPng(squarePath, OUTPUT.square, OUTPUT.square);
    console.log(`✓ community cover_square.png (요약 카드)`);
  }

  const clipLines = allIssues.map(formatClipMessage);
  writeTextOutputs(dirs, post, clipLines);

  if (allIssues.length > 0) {
    for (const line of clipLines) {
      console.error(`잘림: ${line}`);
    }
    await browser.close();
    throw new Error(
      `잘림 검사 실패 (${allIssues.length}건). checklist.txt에 기록했습니다.\n` +
        clipLines.map((l) => `- ${l}`).join("\n"),
    );
  }
  console.log("✓ 잘림 검사 통과");

  const reelsPath = path.join(dirs.reels, "reels.mp4");
  const duration = await renderMotionMaster(
    page,
    post,
    cardHandle,
    bgCache,
    reelsPath,
    path.join(outDir, "_frames"),
  );
  if (duration > VIDEO.maxDuration) {
    console.warn(
      `경고: 영상 길이가 ${VIDEO.maxDuration}초를 초과합니다 (${duration.toFixed(1)}초).`,
    );
  }
  fs.writeFileSync(
    path.join(dirs.reels, "style.json"),
    JSON.stringify(
      {
        engine: "motion-1080",
        width: VIDEO.width,
        height: VIDEO.height,
        fps: VIDEO.fps,
        duration,
        audio: false,
        file: "reels.mp4",
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );
  shareMasterVideo(reelsPath, path.join(dirs.shorts, "shorts.mp4"));
  shareMasterVideo(reelsPath, path.join(dirs.tiktok, "tiktok.mp4"));
  console.log(`✓ shorts.mp4 · tiktok.mp4 ← reels.mp4`);

  fs.writeFileSync(
    path.join(outDir, "upload.html"),
    buildUploadHtml(post),
    "utf8",
  );
  console.log(`✓ upload.html`);

  await browser.close();

  for (const junk of [
    path.join(outDir, "_frames"),
    path.join(outDir, "_bg"),
    path.join(outDir, "vertical_slide_01.png"),
  ]) {
    fs.rmSync(junk, { recursive: true, force: true });
  }
  for (const name of fs.readdirSync(outDir)) {
    if (name.endsWith(".zip")) {
      fs.rmSync(path.join(outDir, name), { force: true });
    }
  }

  if (savedStatus) {
    fs.writeFileSync(statusPath, savedStatus, "utf8");
    console.log("✓ status.json 복원");
  }

  console.log(`\n완료: output/${post.id}/`);
  console.log(`overview: output/${post.id}/overview.png`);
  console.log(`영상: output/${post.id}/02_instagram_reels/reels.mp4`);
}

main().catch((err) => {
  try {
    restoreUploadStatus?.();
  } catch {
    /* ignore */
  }
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
