import { z } from "zod";
import { normalizePost, utf8ByteLength } from "../src/normalize.js";
import {
  HASHTAG_MAX,
  SHORTS_TITLE_MAX,
  THREADS_MAX_CHARS,
  THREADS_TOPIC_MAX,
  YT_DESC_MAX_BYTES,
} from "../src/theme.js";

const slideBg = z
  .object({
    position: z.string().optional(),
    strength: z.number().optional(),
    off: z.boolean().optional(),
  })
  .optional();

const coverSlide = z.object({
  type: z.literal("cover"),
  label: z.string().min(1),
  title: z.string().min(1),
  mark: z.string().optional(),
  sub: z.string().optional(),
  lead: z.string().optional(),
  big: z.string().optional(),
  bg: slideBg,
});

const textSlide = z.object({
  type: z.literal("text"),
  title: z.string().min(1),
  body: z.array(z.string()).min(1),
  ref: z.string().optional(),
  lead: z.string().optional(),
  bg: slideBg,
});

const wordSlide = z.object({
  type: z.literal("word"),
  original: z.string().min(1),
  lang: z.enum(["greek", "hebrew"]),
  pron: z.string().min(1),
  meaning: z.string().min(1),
  note: z.string().min(1),
  lead: z.string().optional(),
  bg: slideBg,
});

const verseSlide = z.object({
  type: z.literal("verse"),
  verse: z.string().min(1),
  ref: z.string().min(1),
  lead: z.string().optional(),
  bg: slideBg,
});

const closingSlide = z.object({
  type: z.literal("closing"),
  title: z.string().min(1),
  body: z.array(z.string()).min(1),
  cta: z.string().min(1),
  lead: z.string().optional(),
  bg: slideBg,
});

const slideSchema = z.discriminatedUnion("type", [
  coverSlide,
  textSlide,
  wordSlide,
  verseSlide,
  closingSlide,
]);

const focusSchema = z.union([
  z.enum(["center", "top", "bottom"]),
  z.object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
  }),
]);

const hashtagsSchema = z
  .array(z.string())
  .max(HASHTAG_MAX, `해시태그는 최대 ${HASHTAG_MAX}개`);

export const postSchema = z.object({
  id: z.string().min(1),
  series: z.string().min(1),
  theme: z.enum(["paper", "night", "day"]),
  bg: z
    .object({
      src: z.string().min(1),
      focus: focusSchema.optional(),
      coverStrength: z.number().optional(),
      slideStrength: z.number().optional(),
      filter: z
        .object({
          grayscale: z.boolean().optional(),
          grayAmount: z.number().optional(),
          brightness: z.number().optional(),
          contrast: z.number().optional(),
          overlay: z.number().optional(),
        })
        .optional(),
    })
    .optional(),
  slides: z.array(slideSchema).min(1),
  channels: z.object({
    instagram: z.object({
      caption: z.string().min(1),
      hashtags: hashtagsSchema,
      alt: z.string().optional(),
    }),
    reels: z.object({
      caption: z.string().min(1),
      hashtags: hashtagsSchema,
    }),
    threads: z.object({
      posts: z
        .array(z.string())
        .min(1)
        .max(4, "threads posts는 최대 4개")
        .superRefine((posts, ctx) => {
          posts.forEach((p, i) => {
            if (p.length > THREADS_MAX_CHARS) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: `threads posts ${i + 1}번째가 ${THREADS_MAX_CHARS}자 초과 (${p.length}자)`,
                path: [i],
              });
            }
          });
        }),
      topic: z
        .string()
        .max(
          THREADS_TOPIC_MAX,
          `topic은 ${THREADS_TOPIC_MAX}자 이하여야 합니다`,
        )
        .optional(),
      attachCover: z.boolean().optional(),
    }),
    facebook: z.object({
      post: z.string().min(1),
      reelsCaption: z.string().optional(),
    }),
    youtube: z.object({
      title: z
        .string()
        .min(1)
        .max(
          SHORTS_TITLE_MAX,
          `title은 ${SHORTS_TITLE_MAX}자 이하여야 합니다`,
        ),
      description: z.string().min(1).superRefine((desc, ctx) => {
        const bytes = utf8ByteLength(desc);
        if (bytes > YT_DESC_MAX_BYTES) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `description이 ${YT_DESC_MAX_BYTES}바이트 초과 (${bytes}바이트)`,
          });
        }
      }),
      hashtags: hashtagsSchema,
    }),
    community: z.object({
      text: z.string().min(1),
      pollQuestion: z.string().optional(),
      pollOptions: z.array(z.string()).min(2).max(4).optional(),
    }),
    tiktok: z
      .object({
        caption: z.string().min(1),
        hookText: z.string().optional(),
        hashtags: hashtagsSchema,
      })
      .optional(),
  }),
  verify: z.array(
    z.object({
      claim: z.string(),
      how: z.string(),
    }),
  ),
});

export type ZodPost = z.infer<typeof postSchema>;

function pathLabel(path: (string | number)[]): string {
  const parts: string[] = [];
  for (let i = 0; i < path.length; i++) {
    const p = path[i];
    if (p === "slides" && typeof path[i + 1] === "number") {
      parts.push(`${(path[i + 1] as number) + 1}장`);
      i++;
      continue;
    }
    if (typeof p === "number") {
      parts.push(`${p + 1}번째`);
      continue;
    }
    parts.push(String(p));
  }
  return parts.join(" ");
}

export function formatZodErrors(
  err: z.ZodError,
  postIndex?: number,
): string[] {
  const prefix =
    postIndex !== undefined ? `${postIndex + 1}번째 게시물 ` : "";
  return err.issues.map((issue) => {
    const where = pathLabel(issue.path);
    let msg = issue.message;
    if (issue.code === "invalid_type" && issue.received === "undefined") {
      msg = "누락";
    } else if (issue.code === "too_small") {
      msg = "비어 있음";
    }
    const path = issue.path;
    const last = path[path.length - 1];
    const leaf =
      typeof last === "string" && last !== "slides" ? String(last) : "";
    const parentPath = leaf ? path.slice(0, -1) : path;
    const parent = pathLabel(parentPath);
    if (leaf && (msg === "누락" || msg === "비어 있음")) {
      const loc = parent ? `${parent}: ` : "";
      return `${prefix}${loc}${leaf} ${msg}`;
    }
    const field = where || "원고";
    return `${prefix}${field}: ${msg}`;
  });
}

export function parsePostsInput(raw: unknown): {
  posts: ZodPost[];
  errors: string[];
} {
  const list = Array.isArray(raw) ? raw : [raw];
  const posts: ZodPost[] = [];
  const errors: string[] = [];

  list.forEach((item, i) => {
    let normalized: unknown;
    try {
      normalized = normalizePost(item);
    } catch (e) {
      errors.push(
        `${list.length > 1 ? `${i + 1}번째 게시물 ` : ""}${String(e)}`,
      );
      return;
    }
    const r = postSchema.safeParse(normalized);
    if (r.success) posts.push(r.data);
    else
      errors.push(
        ...formatZodErrors(r.error, list.length > 1 ? i : undefined),
      );
  });

  return { posts, errors };
}
