import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { wrapChannelText, WRAP_MOBILE } from "./textWrap.js";
import { normalizeTypo, type Typo } from "./typo.js";
import type { Channels, Post, PostBg } from "./types.js";

const HASHTAG_MAX = 5;
const THREADS_TOPIC_MAX = 50;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readBrandDefaultTypo(): Partial<Typo> | undefined {
  try {
    const raw = JSON.parse(
      fs.readFileSync(path.join(root, "brand.config.json"), "utf8"),
    ) as { defaultTypo?: Partial<Typo> };
    return raw.defaultTypo && typeof raw.defaultTypo === "object"
      ? raw.defaultTypo
      : undefined;
  } catch {
    return undefined;
  }
}

/** 구스키마 channels → 신규 형식으로 변환 (원본 파일은 건드리지 않음) */
export function normalizeChannels(raw: unknown): Channels {
  const c = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const ig = (c.instagram && typeof c.instagram === "object"
    ? c.instagram
    : {}) as Record<string, unknown>;
  const reels = (c.reels && typeof c.reels === "object"
    ? c.reels
    : {}) as Record<string, unknown>;
  const threads = (c.threads && typeof c.threads === "object"
    ? c.threads
    : {}) as Record<string, unknown>;
  const fb = (c.facebook && typeof c.facebook === "object"
    ? c.facebook
    : {}) as Record<string, unknown>;
  const yt = (c.youtube && typeof c.youtube === "object"
    ? c.youtube
    : {}) as Record<string, unknown>;
  const community = (c.community && typeof c.community === "object"
    ? c.community
    : {}) as Record<string, unknown>;
  const ytPoll =
    yt.communityPoll && typeof yt.communityPoll === "object"
      ? (yt.communityPoll as Record<string, unknown>)
      : {};
  const tiktokRaw =
    c.tiktok && typeof c.tiktok === "object"
      ? (c.tiktok as Record<string, unknown>)
      : {};

  const igTags = Array.isArray(ig.hashtags)
    ? (ig.hashtags as unknown[]).filter((t) => typeof t === "string") as string[]
    : [];
  const reelsTags = Array.isArray(reels.hashtags)
    ? (reels.hashtags as unknown[]).filter((t) => typeof t === "string") as string[]
    : [];
  const ytTags = Array.isArray(yt.hashtags)
    ? (yt.hashtags as unknown[]).filter((t) => typeof t === "string") as string[]
    : [];

  const posts = Array.isArray(threads.posts)
    ? (threads.posts as unknown[]).filter((t) => typeof t === "string") as string[]
    : [];

  const facebookPost =
    typeof fb.post === "string"
      ? fb.post
      : typeof fb.text === "string"
        ? fb.text
        : "";

  const ytTitle =
    typeof yt.title === "string"
      ? yt.title
      : typeof yt.shorts_title === "string"
        ? yt.shorts_title
        : "";
  const ytDesc =
    typeof yt.description === "string"
      ? yt.description
      : typeof yt.shorts_description === "string"
        ? yt.shorts_description
        : "";
  const communityText =
    typeof community.text === "string"
      ? community.text
      : typeof yt.community === "string"
        ? yt.community
        : "";

  const reelsCaption =
    typeof reels.caption === "string" ? reels.caption : "";

  const pollQuestionRaw =
    typeof community.pollQuestion === "string"
      ? community.pollQuestion
      : typeof ytPoll.pollQuestion === "string"
        ? ytPoll.pollQuestion
        : "";
  const pollOptionsRaw = Array.isArray(community.pollOptions)
    ? (community.pollOptions as unknown[]).filter((t) => typeof t === "string") as string[]
    : Array.isArray(ytPoll.pollOptions)
      ? (ytPoll.pollOptions as unknown[]).filter((t) => typeof t === "string") as string[]
      : [];

  const tiktokCaption =
    typeof tiktokRaw.caption === "string" && tiktokRaw.caption.trim()
      ? tiktokRaw.caption.trim()
      : reelsCaption
        ? shortenHook(reelsCaption, 48)
        : "";
  const tiktokTags = Array.isArray(tiktokRaw.hashtags)
    ? (tiktokRaw.hashtags as unknown[]).filter((t) => typeof t === "string") as string[]
    : reelsTags;

  return {
    instagram: {
      caption: typeof ig.caption === "string" ? ig.caption : "",
      hashtags: igTags.slice(0, HASHTAG_MAX),
      alt: typeof ig.alt === "string" ? ig.alt : undefined,
    },
    reels: {
      caption: reelsCaption,
      hashtags: reelsTags.slice(0, HASHTAG_MAX),
    },
    threads: {
      posts,
      topic:
        typeof threads.topic === "string"
          ? threads.topic.slice(0, THREADS_TOPIC_MAX)
          : undefined,
      attachCover:
        typeof threads.attachCover === "boolean"
          ? threads.attachCover
          : undefined,
    },
    facebook: {
      post: facebookPost,
      reelsCaption:
        typeof fb.reelsCaption === "string" ? fb.reelsCaption : undefined,
    },
    youtube: {
      title: ytTitle,
      description: ytDesc,
      hashtags: ytTags,
    },
    community: {
      text: communityText,
      pollQuestion: pollQuestionRaw || undefined,
      pollOptions: pollOptionsRaw.length ? pollOptionsRaw.slice(0, 4) : undefined,
    },
    tiktok: {
      caption: tiktokCaption ? wrapChannelText(tiktokCaption, WRAP_MOBILE) : "",
      hookText:
        typeof tiktokRaw.hookText === "string" && tiktokRaw.hookText.trim()
          ? tiktokRaw.hookText.trim()
          : tiktokCaption
            ? shortenHook(tiktokCaption, 22)
            : undefined,
      hashtags: tiktokTags.slice(0, HASHTAG_MAX),
    },
  };
}

/** 한 줄 훅용으로 문장 앞부분만 자름 */
function shortenHook(text: string, maxChars: number): string {
  const one = text.replace(/\s+/g, " ").trim();
  if (one.length <= maxChars) return one;
  const cut = one.slice(0, maxChars);
  const sp = cut.lastIndexOf(" ");
  return (sp > 8 ? cut.slice(0, sp) : cut).trim() + "…";
}

export function normalizeBgFocus(
  focus: unknown,
): PostBg["focus"] | undefined {
  if (focus === undefined || focus === null) return undefined;
  if (focus === "center" || focus === "top" || focus === "bottom") return focus;
  if (typeof focus === "object") {
    const f = focus as Record<string, unknown>;
    const x = Number(f.x);
    const y = Number(f.y);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      return {
        x: Math.min(1, Math.max(0, x)),
        y: Math.min(1, Math.max(0, y)),
      };
    }
  }
  return undefined;
}

/** 원고 객체를 신규 스키마에 맞게 정규화 (깊은 복사) */
export function normalizePost(raw: unknown): Post {
  if (!raw || typeof raw !== "object") {
    throw new Error("원고가 객체가 아닙니다.");
  }
  const p = raw as Record<string, unknown>;
  const bgRaw =
    p.bg && typeof p.bg === "object"
      ? (p.bg as Record<string, unknown>)
      : undefined;
  const filterRaw =
    bgRaw?.filter && typeof bgRaw.filter === "object"
      ? (bgRaw.filter as Record<string, unknown>)
      : undefined;
  const bg: PostBg | undefined = bgRaw
    ? {
        src: String(bgRaw.src || ""),
        focus: normalizeBgFocus(bgRaw.focus),
        coverStrength:
          typeof bgRaw.coverStrength === "number"
            ? bgRaw.coverStrength
            : undefined,
        slideStrength:
          typeof bgRaw.slideStrength === "number"
            ? bgRaw.slideStrength
            : undefined,
        filter: filterRaw
          ? {
              grayscale:
                typeof filterRaw.grayscale === "boolean"
                  ? filterRaw.grayscale
                  : true,
              grayAmount:
                typeof filterRaw.grayAmount === "number"
                  ? filterRaw.grayAmount
                  : 100,
              brightness:
                typeof filterRaw.brightness === "number"
                  ? filterRaw.brightness
                  : -15,
              contrast:
                typeof filterRaw.contrast === "number"
                  ? filterRaw.contrast
                  : 15,
              overlay:
                typeof filterRaw.overlay === "number"
                  ? filterRaw.overlay
                  : 55,
            }
          : undefined,
      }
    : undefined;

  const typoRaw =
    p.typo && typeof p.typo === "object"
      ? (p.typo as Partial<Typo>)
      : undefined;

  return {
    id: String(p.id || ""),
    series: String(p.series || ""),
    theme:
      p.theme === "paper"
        ? "paper"
        : p.theme === "day"
          ? "day"
          : "night",
    slides: Array.isArray(p.slides) ? (p.slides as Post["slides"]) : [],
    channels: normalizeChannels(p.channels),
    verify: Array.isArray(p.verify) ? (p.verify as Post["verify"]) : [],
    bg: bg?.src ? bg : undefined,
    typo: normalizeTypo(typoRaw, readBrandDefaultTypo()),
    videoStyle: (() => {
      const raw =
        p.videoStyle === "calm" ||
        p.videoStyle === "snap" ||
        p.videoStyle === "kinetic"
          ? p.videoStyle
          : p.reelStyle === "calm" ||
              p.reelStyle === "snap" ||
              p.reelStyle === "kinetic"
            ? p.reelStyle
            : undefined;
      return raw;
    })(),
  };
}

export function utf8ByteLength(s: string): number {
  return Buffer.byteLength(s, "utf8");
}
