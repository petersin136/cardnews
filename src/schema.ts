import {
  HASHTAG_MAX,
  SHORTS_TITLE_MAX,
  THREADS_MAX_CHARS,
  THREADS_TOPIC_MAX,
  YT_DESC_MAX_BYTES,
} from "./theme.js";
import { normalizePost, utf8ByteLength } from "./normalize.js";
import { FONT_FAMILY_IDS } from "./typo.js";
import type { Post, PostBg, Slide, SlideBg } from "./types.js";

const SLIDE_TYPES = new Set([
  "cover",
  "word",
  "text",
  "verse",
  "closing",
]);

function assertPostBg(bg: unknown): asserts bg is PostBg {
  if (!bg || typeof bg !== "object") {
    throw new Error("bg는 객체여야 합니다.");
  }
  const b = bg as Record<string, unknown>;
  if (typeof b.src !== "string" || !b.src) {
    throw new Error("bg.src는 비어 있지 않은 문자열이어야 합니다.");
  }
  if (b.focus !== undefined) {
    if (b.focus === "center" || b.focus === "top" || b.focus === "bottom") {
      /* ok */
    } else if (typeof b.focus === "object" && b.focus) {
      const f = b.focus as Record<string, unknown>;
      if (typeof f.x !== "number" || typeof f.y !== "number") {
        throw new Error("bg.focus는 {x,y} 숫자이거나 center|top|bottom이어야 합니다.");
      }
    } else {
      throw new Error("bg.focus는 {x,y} 또는 center|top|bottom이어야 합니다.");
    }
  }
  if (b.coverStrength !== undefined && typeof b.coverStrength !== "number") {
    throw new Error("bg.coverStrength는 숫자여야 합니다.");
  }
  if (b.slideStrength !== undefined && typeof b.slideStrength !== "number") {
    throw new Error("bg.slideStrength는 숫자여야 합니다.");
  }
  if (b.filter !== undefined) {
    if (!b.filter || typeof b.filter !== "object") {
      throw new Error("bg.filter는 객체여야 합니다.");
    }
    const f = b.filter as Record<string, unknown>;
    if (f.grayscale !== undefined && typeof f.grayscale !== "boolean") {
      throw new Error("bg.filter.grayscale는 boolean이어야 합니다.");
    }
    for (const key of ["grayAmount", "brightness", "contrast", "overlay"] as const) {
      if (f[key] !== undefined && typeof f[key] !== "number") {
        throw new Error(`bg.filter.${key}는 숫자여야 합니다.`);
      }
    }
  }
}

function assertSlideBg(bg: unknown, slideIndex: number): asserts bg is SlideBg {
  if (!bg || typeof bg !== "object") {
    throw new Error(`${slideIndex + 1}장 bg는 객체여야 합니다.`);
  }
  const b = bg as Record<string, unknown>;
  if (b.position !== undefined && typeof b.position !== "string") {
    throw new Error(`${slideIndex + 1}장 bg.position은 문자열이어야 합니다.`);
  }
  if (b.strength !== undefined && typeof b.strength !== "number") {
    throw new Error(`${slideIndex + 1}장 bg.strength는 숫자여야 합니다.`);
  }
  if (b.off !== undefined && typeof b.off !== "boolean") {
    throw new Error(`${slideIndex + 1}장 bg.off는 boolean이어야 합니다.`);
  }
}

function assertHashtags(tags: unknown, where: string) {
  if (!Array.isArray(tags)) {
    throw new Error(`${where} hashtags[]가 필요합니다.`);
  }
  if (tags.length > HASHTAG_MAX) {
    throw new Error(`${where} hashtags는 최대 ${HASHTAG_MAX}개입니다 (${tags.length}개).`);
  }
  for (const [i, t] of tags.entries()) {
    if (typeof t !== "string") {
      throw new Error(`${where} hashtags ${i + 1}번째가 문자열이 아닙니다.`);
    }
  }
}

/** 정규화 후 신규 스키마 검증 */
export function validatePost(post: unknown): asserts post is Post {
  const normalized = normalizePost(post);
  const p = normalized as unknown as Record<string, unknown>;

  for (const key of ["id", "series", "theme", "slides", "channels", "verify"]) {
    if (!(key in p)) {
      throw new Error(`필수 필드가 없습니다: ${key}`);
    }
  }

  if (typeof p.id !== "string" || !p.id) {
    throw new Error("id는 비어 있지 않은 문자열이어야 합니다.");
  }
  if (p.theme !== "night" && p.theme !== "day" && p.theme !== "paper") {
    throw new Error('theme은 "paper" | "night" | "day"여야 합니다.');
  }
  if (!Array.isArray(p.slides) || p.slides.length === 0) {
    throw new Error("slides는 비어 있지 않은 배열이어야 합니다.");
  }

  if (p.bg !== undefined) {
    assertPostBg(p.bg);
  }

  const rawTypo = (post as Record<string, unknown>).typo;
  if (rawTypo !== undefined) {
    if (!rawTypo || typeof rawTypo !== "object") {
      throw new Error("typo는 객체여야 합니다.");
    }
    const t = rawTypo as Record<string, unknown>;
    if (
      t.fontFamily !== undefined &&
      (typeof t.fontFamily !== "string" ||
        !FONT_FAMILY_IDS.includes(t.fontFamily as (typeof FONT_FAMILY_IDS)[number]))
    ) {
      throw new Error(
        `typo.fontFamily는 ${FONT_FAMILY_IDS.join(" | ")} 중 하나여야 합니다.`,
      );
    }
    for (const key of ["titleWeight", "bodyWeight"] as const) {
      if (
        t[key] !== undefined &&
        t[key] !== 400 &&
        t[key] !== 700 &&
        t[key] !== "400" &&
        t[key] !== "700"
      ) {
        throw new Error(`typo.${key}는 400 | 700이어야 합니다.`);
      }
    }
    for (const key of [
      "titleLineHeight",
      "bodyLineHeight",
      "letterSpacing",
      "titleSizeScale",
      "bodySizeScale",
      "subSizeScale",
    ] as const) {
      if (t[key] !== undefined && typeof t[key] !== "number") {
        throw new Error(`typo.${key}는 숫자여야 합니다.`);
      }
    }
  }

  for (const [i, slide] of (p.slides as Slide[]).entries()) {
    if (!slide || typeof slide !== "object" || !("type" in slide)) {
      throw new Error(`${i + 1}번째 슬라이드에 type이 없습니다.`);
    }
    if (!SLIDE_TYPES.has(slide.type)) {
      throw new Error(
        `${i + 1}번째 슬라이드 type이 올바르지 않습니다: ${slide.type}`,
      );
    }
    if (slide.bg !== undefined) {
      assertSlideBg(slide.bg, i);
    }
  }

  const channels = normalized.channels;
  if (!channels.instagram.caption) {
    throw new Error("channels.instagram.caption이 필요합니다.");
  }
  assertHashtags(channels.instagram.hashtags, "instagram");
  if (
    channels.instagram.alt !== undefined &&
    typeof channels.instagram.alt !== "string"
  ) {
    throw new Error("instagram.alt는 문자열이어야 합니다.");
  }

  if (!channels.reels.caption) {
    throw new Error("channels.reels.caption이 필요합니다.");
  }
  assertHashtags(channels.reels.hashtags, "reels");

  if (!channels.threads.posts.length) {
    throw new Error("channels.threads.posts[]가 필요합니다.");
  }
  if (channels.threads.posts.length > 4) {
    throw new Error("threads posts는 최대 4개입니다.");
  }
  if (
    channels.threads.attachCover !== undefined &&
    typeof channels.threads.attachCover !== "boolean"
  ) {
    throw new Error("channels.threads.attachCover는 boolean이어야 합니다.");
  }
  if (channels.threads.topic !== undefined) {
    if (typeof channels.threads.topic !== "string") {
      throw new Error("threads.topic은 문자열이어야 합니다.");
    }
    if (channels.threads.topic.length > THREADS_TOPIC_MAX) {
      throw new Error(
        `threads.topic이 ${THREADS_TOPIC_MAX}자를 초과합니다 (${channels.threads.topic.length}자).`,
      );
    }
  }
  for (const [i, text] of channels.threads.posts.entries()) {
    if (text.length > THREADS_MAX_CHARS) {
      throw new Error(
        `threads posts ${i + 1}번째가 ${THREADS_MAX_CHARS}자를 초과합니다 (${text.length}자).`,
      );
    }
  }

  if (!channels.facebook.post) {
    throw new Error("channels.facebook.post가 필요합니다.");
  }

  if (!channels.youtube.title) {
    throw new Error("channels.youtube.title이 필요합니다.");
  }
  if (channels.youtube.title.length > SHORTS_TITLE_MAX) {
    throw new Error(
      `youtube.title이 ${SHORTS_TITLE_MAX}자를 초과합니다 (${channels.youtube.title.length}자).`,
    );
  }
  if (!channels.youtube.description) {
    throw new Error("channels.youtube.description이 필요합니다.");
  }
  const descBytes = utf8ByteLength(channels.youtube.description);
  if (descBytes > YT_DESC_MAX_BYTES) {
    throw new Error(
      `youtube.description이 ${YT_DESC_MAX_BYTES}바이트를 초과합니다 (${descBytes}바이트).`,
    );
  }
  assertHashtags(channels.youtube.hashtags, "youtube");

  if (!channels.community.text) {
    throw new Error("channels.community.text가 필요합니다.");
  }
  if (channels.community.pollOptions) {
    const n = channels.community.pollOptions.length;
    if (n < 2 || n > 4) {
      throw new Error(
        `channels.community.pollOptions는 2~4개여야 합니다 (${n}개).`,
      );
    }
  }
  if (
    channels.community.pollQuestion !== undefined &&
    typeof channels.community.pollQuestion !== "string"
  ) {
    throw new Error("channels.community.pollQuestion은 문자열이어야 합니다.");
  }

  if (channels.tiktok) {
    if (!channels.tiktok.caption) {
      throw new Error("channels.tiktok.caption이 비어 있습니다.");
    }
    assertHashtags(channels.tiktok.hashtags, "tiktok");
  }

  if (!Array.isArray(p.verify)) {
    throw new Error("verify는 배열이어야 합니다.");
  }
}

/** 검증 + 정규화된 Post 반환 */
export function parseAndNormalizePost(raw: unknown): Post {
  validatePost(raw);
  return normalizePost(raw);
}
