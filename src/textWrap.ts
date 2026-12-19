/**
 * 모바일 SNS용 한국어 스마트 줄바꿈.
 * 어절(단어)을 쪼개지 않고, 호흡·조사·연결어미 뒤에서 끊는다.
 */
import type { Channels } from "./types.js";

export const WRAP_MOBILE = 18;
export const WRAP_THREADS = 18;
export const WRAP_WIDE = 22;
export const WRAP_WARN = 22;
export const THREADS_POST_MAX = 500;

const COMBINING = /\p{M}/u;
const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;
const CJK =
  /[\u2E80-\u2EFF\u2F00-\u2FDF\u3040-\u30FF\u3100-\u312F\u31A0-\u31BF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
const FULLWIDTH = /[\uFF01-\uFF60\uFFE0-\uFFE6]/;

const CONNECTIVE_ENDINGS = [
  "는데",
  "지만",
  "어서",
  "아서",
  "니까",
  "면서",
  "거나",
  "고",
  "며",
  "면",
  "어",
  "아",
];

const PARTICLE_ENDINGS = [
  "에서",
  "으로",
  "에게",
  "한테",
  "께서",
  "부터",
  "까지",
  "처럼",
  "보다",
  "은",
  "는",
  "이",
  "가",
  "을",
  "를",
  "에",
  "의",
  "와",
  "과",
  "도",
  "만",
  "로",
];

export type WrapWarning = {
  field: string;
  line: number;
  width: number;
  text: string;
};

function charWidth(ch: string): number {
  if (!ch || COMBINING.test(ch)) return 0;
  if (ch === " " || ch === "\u00a0" || ch === "\t") return 1;
  if (HANGUL.test(ch) || CJK.test(ch) || FULLWIDTH.test(ch)) return 1;
  const cp = ch.codePointAt(0) ?? 0;
  if (cp <= 0x7f) return 0.55;
  return 0.7;
}

/** 공백 포함 시각 폭. 한글 1, 라틴·원어는 좁게 본다. */
export function visualWidth(text: string): number {
  let w = 0;
  for (const ch of text) w += charWidth(ch);
  return Math.round(w * 100) / 100;
}

function stripTrailPunct(token: string): string {
  return token.replace(/[.,!?…·'"”’)\]\}]+$/g, "");
}

export function isHashtagLine(line: string): boolean {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every((t) => t.startsWith("#"));
}

function splitTrailingHashtags(line: string): { body: string; tags: string } {
  const trimmed = line.trim();
  const m = trimmed.match(/^(.*?)(\s+(?:#[^\s#]+)(?:\s+#[^\s#]+)*)$/);
  if (!m) return { body: trimmed, tags: "" };
  const body = m[1].trim();
  const tags = m[2].trim();
  if (!body || !tags) return { body: trimmed, tags: "" };
  return { body, tags };
}

function breakRank(token: string): number {
  if (/[.!?。]["”’')\]]*$/.test(token)) return 3;
  if (/[,，、]$/.test(token)) return 2;
  const stem = stripTrailPunct(token);
  if (!stem) return 0;
  if (CONNECTIVE_ENDINGS.some((end) => stem.endsWith(end) && stem.length > end.length)) {
    return 2;
  }
  if (
    PARTICLE_ENDINGS.some((end) => stem.endsWith(end) && stem.length > end.length)
  ) {
    return 1;
  }
  return 0;
}

function isPreferredBreak(token: string): boolean {
  return breakRank(token) > 0;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?。]["”’')\]]*)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function joinTokens(tokens: string[]): string {
  return tokens.join(" ");
}

/** 따옴표·괄호 구절과 (롬 3:23) 같은 참조를 한 덩어리로 본다. */
function tokenize(text: string, max: number): string[] {
  const raw =
    text.match(
      /“[^”]*”(?:\([^)]*\))?[^\s]*|‘[^’]*’(?:\([^)]*\))?[^\s]*|"[^"]*"(?:\([^)]*\))?[^\s]*|'[^']*'(?:\([^)]*\))?[^\s]*|[^\s(]*\([^)]*\)[^\s]*|\S+/g,
    ) || [];
  const out: string[] = [];
  for (const part of raw) {
    if (visualWidth(part) <= max) {
      out.push(part);
      continue;
    }
    const peeled = part.match(/^(.*\S)\s*(\([^)]*\))([^\s]*)$/);
    if (peeled && visualWidth(peeled[1]!) <= max) {
      out.push(peeled[1]!);
      out.push(peeled[2]! + (peeled[3] || ""));
      continue;
    }
    const qm = part.match(/^(“|‘|"|'|\()([\s\S]*)(”|’|"|'|\))([^\s]*)$/);
    if (!qm) {
      out.push(part);
      continue;
    }
    const open = qm[1]!;
    const close = qm[3]! + (qm[4] || "");
    const inner = tokenize(qm[2]!, max);
    if (!inner.length) {
      out.push(part);
      continue;
    }
    inner[0] = open + inner[0];
    inner[inner.length - 1] = inner[inner.length - 1] + close;
    out.push(...inner);
  }

  // "롬 3:23"처럼 책 이름 + 장절은 붙여 둔다.
  const merged: string[] = [];
  for (let i = 0; i < out.length; i++) {
    const cur = out[i]!;
    const next = out[i + 1];
    if (
      next &&
      /^[가-힣A-Za-z]+$/.test(cur) &&
      /^\d+:\d+/.test(next)
    ) {
      merged.push(`${cur} ${next}`);
      i += 1;
    } else {
      merged.push(cur);
    }
  }
  return merged;
}

function tokensWidth(tokens: string[]): number {
  return visualWidth(joinTokens(tokens));
}

function bestBalancedSplit(tokens: string[], max: number): string[] | null {
  if (tokens.length < 2) return null;
  let best: { i: number; score: number } | null = null;
  for (let i = 1; i < tokens.length; i++) {
    const left = tokens.slice(0, i);
    const right = tokens.slice(i);
    const lw = tokensWidth(left);
    const rw = tokensWidth(right);
    if (lw > max || rw > max) continue;
    const orphan =
      (right.length === 1 && rw <= 5) || (left.length === 1 && lw <= 5);
    const pref = isPreferredBreak(left[left.length - 1]!) ? 0 : 1.4;
    const score = Math.abs(lw - rw) + pref + (orphan ? 8 : 0);
    if (!best || score < best.score) best = { i, score };
  }
  if (!best) return null;
  return [joinTokens(tokens.slice(0, best.i)), joinTokens(tokens.slice(best.i))];
}

function wrapTokens(tokens: string[], max: number): string[] {
  if (!tokens.length) return [];
  const total = tokensWidth(tokens);
  if (total <= max) return [joinTokens(tokens)];

  // 두 줄로 끝나는 길이는 앞뒤를 맞춰 외톨이 단어를 막는다.
  if (total <= max * 2) {
    const balanced = bestBalancedSplit(tokens, max);
    if (balanced) return balanced;
  }

  const lines: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    let j = i;
    while (j < tokens.length) {
      const next = tokens.slice(i, j + 1);
      if (j > i && tokensWidth(next) > max) break;
      j += 1;
      if (tokensWidth(tokens.slice(i, j)) > max && j === i + 1) break;
    }
    if (j <= i) j = i + 1;

    let breakAt = j;
    if (j < tokens.length) {
      let bestRank = 0;
      let preferred = -1;
      for (let k = i + 1; k <= j; k++) {
        const rank = breakRank(tokens[k - 1]!);
        if (rank > bestRank || (rank === bestRank && rank > 0)) {
          bestRank = rank;
          preferred = k;
        }
      }
      if (preferred > i) breakAt = preferred;
    }

    // 남은 토큰이 너무 짧으면 한 단어를 다음 줄로 넘겨 균형을 맞춘다.
    const rest = tokens.slice(breakAt);
    if (
      rest.length === 1 &&
      tokensWidth(rest) <= 5 &&
      breakAt - i > 1 &&
      tokensWidth(tokens.slice(i, breakAt - 1)) >= 6
    ) {
      breakAt -= 1;
    }

    if (breakAt <= i) breakAt = i + 1;
    lines.push(joinTokens(tokens.slice(i, breakAt)));
    i = breakAt;
  }

  return rebalanceOrphans(lines, max);
}

function isOrphanLine(line: string): boolean {
  const words = line.split(/\s+/).filter(Boolean);
  return words.length === 1 && visualWidth(line) <= 7;
}

function rebalanceOrphans(lines: string[], max: number): string[] {
  if (lines.length < 2) return lines;
  let out = [...lines];
  for (let sweep = 0; sweep < 3; sweep++) {
    let changed = false;
    const next: string[] = [];
    for (let i = 0; i < out.length; i++) {
      const line = out[i]!;
      if (!isOrphanLine(line)) {
        next.push(line);
        continue;
      }
      const prev = next[next.length - 1];
      if (prev) {
        const merged = tokenize(`${prev} ${line}`, max);
        if (tokensWidth(merged) <= max) {
          next[next.length - 1] = joinTokens(merged);
          changed = true;
          continue;
        }
        const balanced = bestBalancedSplit(merged, max);
        if (balanced && !balanced.some(isOrphanLine)) {
          next[next.length - 1] = balanced[0]!;
          next.push(balanced[1]!);
          changed = true;
          continue;
        }
      }
      const following = out[i + 1];
      if (following) {
        const merged = tokenize(`${line} ${following}`, max);
        if (tokensWidth(merged) <= max) {
          next.push(joinTokens(merged));
          i += 1;
          changed = true;
          continue;
        }
        const balanced = bestBalancedSplit(merged, max);
        if (balanced && !balanced.some(isOrphanLine)) {
          next.push(...balanced);
          i += 1;
          changed = true;
          continue;
        }
      }
      next.push(line);
    }
    out = next;
    if (!changed) break;
  }
  return out;
}

function wrapOneLine(line: string, max: number): string[] {
  const trimmed = line.trim();
  if (!trimmed) return [""];
  if (isHashtagLine(trimmed)) return [trimmed];

  const { body, tags } = splitTrailingHashtags(trimmed);
  const wrapped: string[] = [];
  for (const sentence of splitSentences(body)) {
    const tokens = tokenize(sentence, max);
    wrapped.push(...wrapTokens(tokens, max));
  }
  if (!wrapped.length) wrapped.push(body);
  if (tags) wrapped.push(tags);
  return wrapped;
}

/** 문단 빈 줄은 유지하고, 긴 줄만 의미 단위로 나눈다. */
export function wrapChannelText(text: string, maxCharsPerLine: number): string {
  const src = String(text ?? "").replace(/\r\n/g, "\n");
  if (!src) return "";
  const lines = src.split("\n");
  const out: string[] = [];
  for (const line of lines) {
    if (line.trim() === "") {
      out.push("");
      continue;
    }
    out.push(...wrapOneLine(line, maxCharsPerLine));
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

export function wrapChannels(channels: Channels): Channels {
  const threadsPosts = channels.threads.posts.map((post) => {
    const wrapped = wrapChannelText(post, WRAP_THREADS);
    return wrapped.length > THREADS_POST_MAX ? post : wrapped;
  });

  return {
    ...channels,
    instagram: {
      ...channels.instagram,
      caption: wrapChannelText(channels.instagram.caption, WRAP_MOBILE),
    },
    reels: {
      ...channels.reels,
      caption: wrapChannelText(channels.reels.caption, WRAP_MOBILE),
    },
    threads: {
      ...channels.threads,
      posts: threadsPosts,
    },
    facebook: {
      ...channels.facebook,
      post: wrapChannelText(channels.facebook.post, WRAP_WIDE),
      reelsCaption: channels.facebook.reelsCaption
        ? wrapChannelText(channels.facebook.reelsCaption, WRAP_MOBILE)
        : channels.facebook.reelsCaption,
    },
    youtube: {
      ...channels.youtube,
      description: wrapChannelText(channels.youtube.description, WRAP_MOBILE),
    },
    community: {
      ...channels.community,
      text: wrapChannelText(channels.community.text, WRAP_WIDE),
    },
    tiktok: channels.tiktok
      ? {
          ...channels.tiktok,
          caption: wrapChannelText(channels.tiktok.caption, WRAP_MOBILE),
        }
      : channels.tiktok,
  };
}

function collectFieldWarnings(
  field: string,
  text: string,
  limit = WRAP_WARN,
): WrapWarning[] {
  const warnings: WrapWarning[] = [];
  String(text ?? "")
    .split("\n")
    .forEach((line, idx) => {
      if (!line.trim() || isHashtagLine(line)) return;
      const { body } = splitTrailingHashtags(line);
      const width = visualWidth(body || line);
      if (width > limit) {
        warnings.push({
          field,
          line: idx + 1,
          width,
          text: line,
        });
      }
    });
  return warnings;
}

export function inspectChannelWrap(channels: Channels): WrapWarning[] {
  const out: WrapWarning[] = [];
  out.push(...collectFieldWarnings("인스타 캡션", channels.instagram.caption));
  out.push(...collectFieldWarnings("릴스 캡션", channels.reels.caption));
  channels.threads.posts.forEach((post, i) => {
    out.push(...collectFieldWarnings(`Threads ${i + 1}번 글`, post));
  });
  out.push(...collectFieldWarnings("페이스북 글", channels.facebook.post));
  if (channels.facebook.reelsCaption) {
    out.push(
      ...collectFieldWarnings("페이스북 릴스 캡션", channels.facebook.reelsCaption),
    );
  }
  out.push(
    ...collectFieldWarnings("쇼츠 설명", channels.youtube.description),
  );
  out.push(
    ...collectFieldWarnings("커뮤니티 글", channels.community.text),
  );
  if (channels.tiktok?.caption) {
    out.push(...collectFieldWarnings("틱톡 캡션", channels.tiktok.caption));
  }
  return out;
}

export function formatWrapWarnings(warnings: WrapWarning[]): string[] {
  return warnings.map(
    (w) =>
      `⚠️ 모바일 줄바꿈 필요: ${w.field} ${w.line}번째 줄이 너무 깁니다`,
  );
}
