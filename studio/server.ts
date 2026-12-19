import { execFileSync, execSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import multer from "multer";
import sharp from "sharp";
import { listBrandKitOnDisk, renderBrandKit } from "../src/brandKit.js";
import { normalizeBgFilter } from "../src/bgFilter.js";
import { normalizePost } from "../src/normalize.js";
import {
  formatWrapWarnings,
  inspectChannelWrap,
  wrapChannels,
} from "../src/textWrap.js";
import { FONT_OPTIONS, normalizeTypo } from "../src/typo.js";
import type { UploadStatus } from "../src/types.js";
import { generateStudioPreviews } from "./bgPreview.js";
import { ROOT, ensureDir, listPostIds, safeJoin } from "./paths.js";
import { renderStudioSlideHtml } from "./previewRender.js";
import { parsePostsInput } from "./zodPost.js";

const HOST = "127.0.0.1";
const PORT = 4321;
const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const BRAND_PATH = path.join(ROOT, "brand.config.json");
const BRAND_PUBLIC = path.join(PUBLIC, "brand.config.json");

const app = express();
app.use(express.json({ limit: "8mb" }));
app.use(express.static(PUBLIC));
app.use("/output", express.static(path.join(ROOT, "output")));
app.use(
  "/backgrounds",
  express.static(path.join(ROOT, "assets", "backgrounds")),
);
app.use("/fonts", express.static(path.join(ROOT, "assets", "fonts")));

function readBrand(): Record<string, unknown> {
  try {
    return JSON.parse(fs.readFileSync(BRAND_PATH, "utf8")) as Record<
      string,
      unknown
    >;
  } catch {
    return { handle: "@handle", defaultTheme: "night" };
  }
}

function writeBrand(data: Record<string, unknown>) {
  const text = JSON.stringify(data, null, 2) + "\n";
  fs.writeFileSync(BRAND_PATH, text, "utf8");
  try {
    fs.writeFileSync(BRAND_PUBLIC, text, "utf8");
  } catch {
    /* public sync optional */
  }
}

function brandDefaultTypo() {
  const brand = readBrand();
  return normalizeTypo(
    brand.defaultTypo && typeof brand.defaultTypo === "object"
      ? (brand.defaultTypo as Parameters<typeof normalizeTypo>[0])
      : undefined,
  );
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

function readPostRaw(id: string) {
  const file = safeJoin("posts", `${id}.json`);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function readPost(id: string) {
  return normalizePost(readPostRaw(id));
}

function writePost(id: string, data: unknown) {
  const file = safeJoin("posts", `${id}.json`);
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function statusPath(id: string) {
  return safeJoin("output", id, "status.json");
}

function readStatus(id: string): UploadStatus {
  const p = statusPath(id);
  if (!fs.existsSync(p)) return {};
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return {};
  }
}

function writeStatus(id: string, status: UploadStatus) {
  const p = statusPath(id);
  ensureDir(path.dirname(p));
  fs.writeFileSync(p, JSON.stringify(status, null, 2) + "\n", "utf8");
}

function previewUrls(id: string) {
  const dir = path.join(ROOT, "output", id, "_studio_preview");
  const stamp = Date.now();
  const keys = ["feed", "vertical", "square", "threads"] as const;
  const out: Record<string, string | null> = {};
  for (const k of keys) {
    const f = path.join(dir, `${k}.jpg`);
    out[k] = fs.existsSync(f)
      ? `/output/${encodeURIComponent(id)}/_studio_preview/${k}.jpg?t=${stamp}`
      : null;
  }
  return out;
}

async function bgFileMeta(src: string | undefined | null) {
  if (!src) return null;
  const abs = path.isAbsolute(src) ? src : path.join(ROOT, src);
  if (!fs.existsSync(abs)) return null;
  try {
    const st = fs.statSync(abs);
    const meta = await sharp(abs).metadata();
    return {
      width: meta.width ?? 0,
      height: meta.height ?? 0,
      bytes: st.size,
      url: src.startsWith("assets/backgrounds/")
        ? `/backgrounds/${path.basename(src)}`
        : `/${src.replace(/^\/+/, "")}`,
    };
  } catch {
    return null;
  }
}

/** GET /api/posts */
app.get("/api/posts", async (_req, res) => {
  try {
    const ids = listPostIds();
    const posts = await Promise.all(
      ids.map(async (id) => {
        const p = readPost(id);
        const outDir = path.join(ROOT, "output", id);
        const cover = path.join(outDir, "01_instagram_feed", "01.png");
        const postPath = safeJoin("posts", `${id}.json`);
        const status = readStatus(id);
        const bgMeta = await bgFileMeta(p.bg?.src ?? null);
        const built = fs.existsSync(cover);
        let postMtime = 0;
        let buildMtime = 0;
        let bgMtime = 0;
        try {
          postMtime = fs.statSync(postPath).mtimeMs;
        } catch {
          /* ignore */
        }
        if (p.bg?.src) {
          try {
            const bgAbs = path.isAbsolute(p.bg.src)
              ? p.bg.src
              : path.join(ROOT, p.bg.src);
            bgMtime = fs.statSync(bgAbs).mtimeMs;
          } catch {
            /* ignore */
          }
        }
        if (built) {
          try {
            buildMtime = fs.statSync(cover).mtimeMs;
          } catch {
            /* ignore */
          }
        }
        const sourceMtime = Math.max(postMtime, bgMtime);
        const tiktokMp4 = path.join(outDir, "07_tiktok", "tiktok.mp4");
        const missingTiktok = built && !fs.existsSync(tiktokMp4);
        const slides = Array.isArray(p.slides) ? p.slides : [];
        const coverSlide = slides.find(
          (s) => s && (s as { type?: string }).type === "cover",
        ) as
          | { title?: string; sub?: string; label?: string }
          | undefined;
        const bodySlide = slides.find(
          (s) =>
            s &&
            ((s as { type?: string }).type === "text" ||
              (s as { type?: string }).type === "closing"),
        ) as
          | { title?: string; body?: string[]; type?: string }
          | undefined;
        const cleanText = (raw: unknown, max = 120) =>
          String(raw ?? "")
            .replace(/\[|\]/g, "")
            .replace(/\\n/g, "\n")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, max);
        const coverTitleFull = cleanText(
          coverSlide?.title || p.series || id,
          80,
        );
        const coverTitle = coverTitleFull.slice(0, 24);
        const coverSub = cleanText(coverSlide?.sub || "", 100);
        const bodyTitle = cleanText(
          bodySlide?.title || coverTitleFull,
          80,
        );
        const bodyLine = cleanText(
          Array.isArray(bodySlide?.body) && bodySlide.body[0]
            ? bodySlide.body[0]
            : coverSub || p.series || "",
          120,
        );
        return {
          id,
          series: p.series,
          coverTitle,
          previewCopy: {
            series: String(p.series || ""),
            coverLabel: cleanText(coverSlide?.label || p.series || "", 40),
            coverTitle: coverTitleFull,
            coverSub,
            bodyTitle,
            bodyLine,
          },
          theme: p.theme,
          slideCount: slides.length,
          hasBg: Boolean(p.bg?.src),
          bgSrc: p.bg?.src ?? null,
          bgMeta,
          focus: p.bg?.focus ?? null,
          coverStrength: p.bg?.coverStrength ?? 0.55,
          slideStrength: p.bg?.slideStrength ?? 0.2,
          filter: p.bg?.filter ?? null,
          typo: p.typo ?? null,
          built,
          coverUrl: built
            ? `/output/${encodeURIComponent(id)}/01_instagram_feed/01.png`
            : null,
          postMtime: sourceMtime,
          buildMtime,
          needsRebuild: Boolean(
            built && (sourceMtime > buildMtime || missingTiktok),
          ),
          missingTiktok,
          status,
          channels: p.channels,
          previews: previewUrls(id),
        };
      }),
    );
    res.json({ posts });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

app.post("/api/posts/validate", (req, res) => {
  try {
    const { posts, errors } = parsePostsInput(req.body);
    const warnings = posts.flatMap((p, i) =>
      formatWrapWarnings(inspectChannelWrap(p.channels)).map((msg) =>
        posts.length > 1 ? `${i + 1}번째 게시물 · ${msg}` : msg,
      ),
    );
    res.json({
      ok: errors.length === 0,
      count: posts.length,
      ids: posts.map((p) => p.id),
      errors,
      warnings,
      existing: posts
        .filter((p) => fs.existsSync(safeJoin("posts", `${p.id}.json`)))
        .map((p) => p.id),
      posts,
    });
  } catch (e) {
    res.status(400).json({ ok: false, errors: [String(e)] });
  }
});

app.post("/api/text/wrap", (req, res) => {
  try {
    const raw = req.body?.data ?? req.body;
    const list = Array.isArray(raw) ? raw : [raw];
    const wrapped = list.map((item) => {
      if (!item || typeof item !== "object") return item;
      const src = item as Record<string, unknown>;
      const channels = wrapChannels(normalizePost(item).channels);
      const original =
        src.channels && typeof src.channels === "object"
          ? (src.channels as Record<string, unknown>)
          : {};
      const nextChannels: Record<string, unknown> = { ...original };
      const ig = (original.instagram && typeof original.instagram === "object"
        ? { ...(original.instagram as object) }
        : {}) as Record<string, unknown>;
      if (typeof ig.caption === "string") ig.caption = channels.instagram.caption;
      nextChannels.instagram = ig;
      const reels = (original.reels && typeof original.reels === "object"
        ? { ...(original.reels as object) }
        : {}) as Record<string, unknown>;
      if (typeof reels.caption === "string") reels.caption = channels.reels.caption;
      nextChannels.reels = reels;
      const threads = (original.threads && typeof original.threads === "object"
        ? { ...(original.threads as object) }
        : {}) as Record<string, unknown>;
      if (Array.isArray(threads.posts)) threads.posts = channels.threads.posts;
      nextChannels.threads = threads;
      const facebook = (original.facebook && typeof original.facebook === "object"
        ? { ...(original.facebook as object) }
        : {}) as Record<string, unknown>;
      if (typeof facebook.post === "string") facebook.post = channels.facebook.post;
      if (typeof facebook.reelsCaption === "string" && channels.facebook.reelsCaption) {
        facebook.reelsCaption = channels.facebook.reelsCaption;
      }
      nextChannels.facebook = facebook;
      const youtube = (original.youtube && typeof original.youtube === "object"
        ? { ...(original.youtube as object) }
        : {}) as Record<string, unknown>;
      if (typeof youtube.description === "string") {
        youtube.description = channels.youtube.description;
      }
      nextChannels.youtube = youtube;
      const community = (original.community && typeof original.community === "object"
        ? { ...(original.community as object) }
        : {}) as Record<string, unknown>;
      if (typeof community.text === "string") community.text = channels.community.text;
      nextChannels.community = community;
      if (original.tiktok && typeof original.tiktok === "object" && channels.tiktok) {
        const tiktok = { ...(original.tiktok as object) } as Record<string, unknown>;
        if (typeof tiktok.caption === "string") tiktok.caption = channels.tiktok.caption;
        nextChannels.tiktok = tiktok;
      }
      return { ...src, channels: nextChannels };
    });
    res.json({ ok: true, data: Array.isArray(raw) ? wrapped : wrapped[0] });
  } catch (e) {
    res.status(400).json({ ok: false, error: String(e) });
  }
});

app.post("/api/posts/save", (req, res) => {
  try {
    const overwrite = Boolean(req.body?.overwrite);
    const { posts, errors } = parsePostsInput(req.body?.data ?? req.body);
    if (errors.length) {
      res.status(400).json({ ok: false, errors });
      return;
    }
    const conflicts = posts.filter((p) =>
      fs.existsSync(safeJoin("posts", `${p.id}.json`)),
    );
    if (conflicts.length && !overwrite) {
      res.status(409).json({
        ok: false,
        conflicts: conflicts.map((p) => p.id),
        message: "같은 id가 있습니다. 덮어쓸까요?",
      });
      return;
    }
    for (const p of posts) {
      let existingBg: unknown;
      try {
        existingBg = readPostRaw(p.id).bg;
      } catch {
        existingBg = undefined;
      }
      writePost(p.id, {
        id: p.id,
        series: p.series,
        theme: p.theme,
        ...(p.bg ? { bg: p.bg } : existingBg ? { bg: existingBg } : {}),
        slides: p.slides,
        channels: p.channels,
        verify: p.verify,
      });
    }
    res.json({ ok: true, saved: posts.map((p) => p.id) });
  } catch (e) {
    res.status(500).json({ ok: false, errors: [String(e)] });
  }
});

app.post("/api/bg/:id", upload.single("file"), async (req, res) => {
  try {
    const id = req.params.id;
    if (id.includes("..")) throw new Error("잘못된 id");
    const raw = readPostRaw(id);
    if (!req.file) {
      res.status(400).json({ error: "이미지 파일이 없습니다." });
      return;
    }
    const dest = safeJoin("backgrounds", `${id}.jpg`);
    ensureDir(path.dirname(dest));
    const confirm =
      req.query.confirm === "1" ||
      req.query.confirm === "true" ||
      String(req.body?.confirm || "") === "1";
    const hadBg = Boolean(raw.bg?.src) && fs.existsSync(dest);
    if (hadBg && !confirm) {
      const m = id.match(/^(\d{4})-(\d{2})-(\d{2})/);
      let label = id;
      if (m) {
        const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        const dow = ["일", "월", "화", "수", "목", "금", "토"][dt.getDay()];
        label = `${Number(m[2])}월 ${Number(m[3])}일 (${dow})`;
      }
      res.status(409).json({
        needsConfirm: true,
        id,
        message: `${label} 게시물의 배경을 바꿉니다. 계속할까요?`,
      });
      return;
    }
    if (hadBg) {
      const histDir = safeJoin("backgrounds", "_history");
      ensureDir(histDir);
      const stamp = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const tag = `${stamp.getFullYear()}${pad(stamp.getMonth() + 1)}${pad(stamp.getDate())}-${pad(stamp.getHours())}${pad(stamp.getMinutes())}`;
      const histName = `${id}_${tag}.jpg`;
      fs.renameSync(dest, path.join(histDir, histName));
    }
    await sharp(req.file.buffer).rotate().jpeg({ quality: 92 }).toFile(dest);

    const rel = `assets/backgrounds/${id}.jpg`;
    raw.bg = {
      ...(raw.bg ?? {}),
      src: rel,
      coverStrength: raw.bg?.coverStrength ?? 0.55,
      slideStrength: raw.bg?.slideStrength ?? 0.2,
      focus: raw.bg?.focus,
    };
    writePost(id, raw);

    const theme = raw.theme === "paper" || raw.theme === "day" ? raw.theme : "night";
    const result = await generateStudioPreviews(id, dest, raw.bg, theme);
    res.json({
      ok: true,
      src: rel,
      previews: result.previews,
      coverStrength: raw.bg.coverStrength,
      slideStrength: raw.bg.slideStrength,
      focus: raw.bg.focus ?? null,
      lowRes: result.lowRes,
      minSide: result.minSide,
      warning: result.lowRes
        ? "해상도가 낮아 흐릿할 수 있습니다"
        : null,
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** GET /api/bg/:id/history — 이전 배경 목록 */
app.get("/api/bg/:id/history", (req, res) => {
  try {
    const id = req.params.id;
    const histDir = safeJoin("backgrounds", "_history");
    if (!fs.existsSync(histDir)) {
      res.json({ files: [] });
      return;
    }
    const files = fs
      .readdirSync(histDir)
      .filter((f) => f.startsWith(`${id}_`) && f.endsWith(".jpg"))
      .sort()
      .reverse()
      .map((f) => ({
        name: f,
        url: `/backgrounds/_history/${encodeURIComponent(f)}`,
        mtime: fs.statSync(path.join(histDir, f)).mtimeMs,
      }));
    res.json({ files });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** POST /api/bg/:id/restore — { name } 히스토리 파일을 현재 배경으로 */
app.post("/api/bg/:id/restore", async (req, res) => {
  try {
    const id = req.params.id;
    const name = String(req.body?.name || "");
    if (!name || name.includes("..") || !name.startsWith(`${id}_`)) {
      res.status(400).json({ error: "잘못된 파일명" });
      return;
    }
    const histPath = safeJoin("backgrounds", "_history", name);
    if (!fs.existsSync(histPath)) {
      res.status(404).json({ error: "히스토리 없음" });
      return;
    }
    const dest = safeJoin("backgrounds", `${id}.jpg`);
    ensureDir(path.dirname(dest));
    if (fs.existsSync(dest)) {
      const histDir = safeJoin("backgrounds", "_history");
      const stamp = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const tag = `${stamp.getFullYear()}${pad(stamp.getMonth() + 1)}${pad(stamp.getDate())}-${pad(stamp.getHours())}${pad(stamp.getMinutes())}`;
      fs.renameSync(dest, path.join(histDir, `${id}_${tag}.jpg`));
    }
    fs.copyFileSync(histPath, dest);
    const raw = readPostRaw(id);
    const rel = `assets/backgrounds/${id}.jpg`;
    raw.bg = {
      ...(raw.bg ?? {}),
      src: rel,
      coverStrength: raw.bg?.coverStrength ?? 0.55,
      slideStrength: raw.bg?.slideStrength ?? 0.2,
      focus: raw.bg?.focus,
    };
    writePost(id, raw);
    const theme = raw.theme === "paper" || raw.theme === "day" ? raw.theme : "night";
    const result = await generateStudioPreviews(id, dest, raw.bg, theme);
    res.json({ ok: true, src: rel, previews: result.previews });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

app.patch("/api/bg/:id/strength", async (req, res) => {
  try {
    const id = req.params.id;
    const raw = readPostRaw(id);
    if (!raw.bg?.src) {
      res.status(400).json({ error: "배경이 없습니다." });
      return;
    }
    const coverStrength = Number(req.body?.coverStrength);
    const slideStrength = Number(req.body?.slideStrength);
    if (!Number.isFinite(coverStrength) || !Number.isFinite(slideStrength)) {
      res.status(400).json({ error: "강도 값이 올바르지 않습니다." });
      return;
    }
    raw.bg.coverStrength = Math.min(1, Math.max(0, coverStrength));
    raw.bg.slideStrength = Math.min(1, Math.max(0, slideStrength));
    writePost(id, raw);

    const srcAbs = safeJoin("backgrounds", `${id}.jpg`);
    let previews;
    let lowRes = false;
    let warning: string | null = null;
    if (fs.existsSync(srcAbs)) {
      const theme = raw.theme === "paper" || raw.theme === "day" ? raw.theme : "night";
      const result = await generateStudioPreviews(id, srcAbs, raw.bg, theme);
      previews = result.previews;
      lowRes = result.lowRes;
      warning = result.lowRes ? "해상도가 낮아 흐릿할 수 있습니다" : null;
    }
    res.json({ ok: true, bg: raw.bg, previews, lowRes, warning });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** PATCH /api/bg/:id/filter — { filter: BgFilter } */
app.patch("/api/bg/:id/filter", async (req, res) => {
  try {
    const id = req.params.id;
    const raw = readPostRaw(id);
    if (!raw.bg?.src) {
      res.status(400).json({ error: "배경이 없습니다." });
      return;
    }
    const incoming = req.body?.filter;
    if (!incoming || typeof incoming !== "object") {
      res.status(400).json({ error: "filter 객체가 필요합니다." });
      return;
    }
    raw.bg.filter = normalizeBgFilter(incoming);
    writePost(id, raw);
    res.json({ ok: true, filter: raw.bg.filter });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** PATCH /api/bg/:id/settings — strength + filter + typo 저장 */
app.patch("/api/bg/:id/settings", async (req, res) => {
  try {
    const id = req.params.id;
    const raw = readPostRaw(id);
    const hasTypo = req.body?.typo && typeof req.body.typo === "object";
    const wantsBg =
      Number.isFinite(Number(req.body?.coverStrength)) ||
      Number.isFinite(Number(req.body?.slideStrength)) ||
      (req.body?.filter && typeof req.body.filter === "object");

    if (wantsBg && !raw.bg?.src) {
      res.status(400).json({ error: "배경이 없습니다." });
      return;
    }
    if (!wantsBg && !hasTypo) {
      res.status(400).json({ error: "저장할 설정이 없습니다." });
      return;
    }

    if (raw.bg?.src) {
      const coverStrength = Number(req.body?.coverStrength);
      const slideStrength = Number(req.body?.slideStrength);
      if (Number.isFinite(coverStrength)) {
        raw.bg.coverStrength = Math.min(1, Math.max(0, coverStrength));
      }
      if (Number.isFinite(slideStrength)) {
        raw.bg.slideStrength = Math.min(1, Math.max(0, slideStrength));
      }
      if (req.body?.filter && typeof req.body.filter === "object") {
        raw.bg.filter = normalizeBgFilter(req.body.filter);
      }
    }

    if (hasTypo) {
      raw.typo = normalizeTypo(req.body.typo);
    }

    writePost(id, raw);
    res.json({
      ok: true,
      coverStrength: raw.bg?.coverStrength,
      slideStrength: raw.bg?.slideStrength,
      filter: raw.bg?.filter
        ? normalizeBgFilter(raw.bg.filter)
        : undefined,
      typo: normalizeTypo(raw.typo, brandDefaultTypo()),
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** GET /api/fonts — 드롭다운 옵션 */
app.get("/api/fonts", (_req, res) => {
  res.json({ ok: true, fonts: FONT_OPTIONS });
});

/** POST /api/preview/:id/card — 실측 카드 HTML (라이브 typo/filter) */
app.post("/api/preview/:id/card", (req, res) => {
  try {
    const id = req.params.id;
    if (id.includes("..")) throw new Error("잘못된 id");
    const post = readPost(id);
    const brand = readBrand();
    const modeRaw = String(req.body?.mode || "feed");
    const mode =
      modeRaw === "vertical" || modeRaw === "square" ? modeRaw : "feed";
    const slideIndex = Number(req.body?.slideIndex ?? 0);
    const result = renderStudioSlideHtml({
      post,
      id,
      slideIndex: Number.isFinite(slideIndex) ? slideIndex : 0,
      mode,
      handle: String(brand.handle || "@handle"),
      typo: req.body?.typo,
      filter: req.body?.filter,
      coverStrength:
        typeof req.body?.coverStrength === "number"
          ? req.body.coverStrength
          : undefined,
      slideStrength:
        typeof req.body?.slideStrength === "number"
          ? req.body.slideStrength
          : undefined,
    });
    res.json({ ok: true, ...result });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** GET /api/brand — brand.config.json */
app.get("/api/brand", (_req, res) => {
  try {
    const brand = readBrand();
    res.json({
      ok: true,
      brand: {
        ...brand,
        defaultTypo: brandDefaultTypo(),
      },
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** PATCH /api/brand/defaultTypo — 전체 기본 타이포 저장 */
app.patch("/api/brand/defaultTypo", (req, res) => {
  try {
    if (!req.body || typeof req.body !== "object") {
      res.status(400).json({ error: "typo 객체가 필요합니다." });
      return;
    }
    const typo = normalizeTypo(req.body);
    const brand = readBrand();
    brand.defaultTypo = typo;
    writeBrand(brand);
    res.json({ ok: true, defaultTypo: typo });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** PATCH /api/brand/weekMeta — { weekKey: YYYY-MM-DD(월), theme?: string, focusMode?: boolean } */
app.patch("/api/brand/weekMeta", (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== "object") {
      res.status(400).json({ error: "본문이 필요합니다." });
      return;
    }
    const weekKey = String((body as { weekKey?: unknown }).weekKey || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(weekKey)) {
      res.status(400).json({ error: "weekKey는 YYYY-MM-DD(월요일)이어야 합니다." });
      return;
    }
    const brand = readBrand();
    const prev =
      brand.weekMeta && typeof brand.weekMeta === "object"
        ? (brand.weekMeta as Record<string, Record<string, unknown>>)
        : {};
    const cur = { ...(prev[weekKey] || {}) };
    if (typeof (body as { theme?: unknown }).theme === "string") {
      cur.theme = String((body as { theme: string }).theme);
    }
    if (typeof (body as { focusMode?: unknown }).focusMode === "boolean") {
      cur.focusMode = (body as { focusMode: boolean }).focusMode;
    }
    brand.weekMeta = { ...prev, [weekKey]: cur };
    writeBrand(brand);
    res.json({ ok: true, weekKey, meta: cur });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** GET /api/brand-kit — 로고·배너 목록 */
app.get("/api/brand-kit", (_req, res) => {
  try {
    res.json({ ok: true, assets: listBrandKitOnDisk() });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** POST /api/brand-kit/render — Playwright로 브랜드 키트 재생성 */
app.post("/api/brand-kit/render", async (_req, res) => {
  try {
    const result = await renderBrandKit();
    res.json({
      ok: true,
      files: result.files,
      assets: listBrandKitOnDisk(),
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e) });
  }
});

/** GET /api/posts/:id — 원본 JSON */
app.get("/api/posts/:id", (req, res) => {
  try {
    const id = req.params.id;
    if (id.includes("..")) throw new Error("잘못된 id");
    const raw = readPostRaw(id);
    res.json({ ok: true, post: raw });
  } catch (e) {
    res.status(404).json({ ok: false, error: String(e) });
  }
});

/** PATCH /api/bg/:id/focus — { x, y } 0~1 */
app.patch("/api/bg/:id/focus", async (req, res) => {
  try {
    const id = req.params.id;
    const raw = readPostRaw(id);
    if (!raw.bg?.src) {
      res.status(400).json({ error: "배경이 없습니다." });
      return;
    }
    const x = Number(req.body?.x);
    const y = Number(req.body?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      res.status(400).json({ error: "focus x,y가 필요합니다." });
      return;
    }
    raw.bg.focus = {
      x: Math.min(1, Math.max(0, x)),
      y: Math.min(1, Math.max(0, y)),
    };
    writePost(id, raw);
    const srcAbs = safeJoin("backgrounds", `${id}.jpg`);
    const theme = raw.theme === "paper" || raw.theme === "day" ? raw.theme : "night";
    const result = await generateStudioPreviews(id, srcAbs, raw.bg, theme);
    res.json({
      ok: true,
      focus: raw.bg.focus,
      previews: result.previews,
      lowRes: result.lowRes,
      warning: result.lowRes ? "해상도가 낮아 흐릿할 수 있습니다" : null,
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

app.get("/api/build/stream", (req, res) => {
  const ids = String(req.query.ids || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!ids.length) {
    res.status(400).end("ids 필요");
    return;
  }
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  let cancelled = false;
  req.on("close", () => {
    cancelled = true;
  });

  (async () => {
    for (const id of ids) {
      if (cancelled) break;
      if (id.includes("..")) {
        send("error", { id, message: "잘못된 id" });
        continue;
      }
      const postFile = path.join(ROOT, "posts", `${id}.json`);
      if (!fs.existsSync(postFile)) {
        send("error", { id, message: "원고 없음" });
        continue;
      }
      send("start", { id });
      await new Promise<void>((resolve) => {
        const child = spawn(
          "npm",
          ["run", "build", `posts/${id}.json`],
          {
            cwd: ROOT,
            env: { ...process.env },
            shell: true,
          },
        );
        const onData = (buf: Buffer) => {
          const text = buf.toString();
          send("log", { id, text });
          if (/잘림/.test(text) && !/잘림 검사 통과/.test(text)) {
            send("clip", { id, text });
          }
        };
        child.stdout.on("data", onData);
        child.stderr.on("data", onData);
        child.on("close", (code) => {
          send("done", { id, code });
          resolve();
        });
      });
    }
    send("finished", { ok: true });
    res.end();
  })().catch((e) => {
    send("error", { message: String(e) });
    res.end();
  });
});

app.get("/api/result/:id", (req, res) => {
  try {
    const id = req.params.id;
    const post = readPost(id);
    const out = safeJoin("output", id);
    const feedDir = path.join(out, "01_instagram_feed");
    const images = fs.existsSync(feedDir)
      ? fs
          .readdirSync(feedDir)
          .filter((f) => f.endsWith(".png"))
          .sort()
          .map((f) => `/output/${encodeURIComponent(id)}/01_instagram_feed/${f}`)
      : [];
    const fbImages = fs.existsSync(path.join(out, "04_facebook"))
      ? fs
          .readdirSync(path.join(out, "04_facebook"))
          .filter((f) => f.endsWith(".png"))
          .sort()
          .map((f) => `/output/${encodeURIComponent(id)}/04_facebook/${f}`)
      : [];
    const readTxt = (rel: string) => {
      const p = path.join(out, rel);
      return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
    };
    const ch = wrapChannels(post.channels);
    res.json({
      id,
      series: post.series,
      theme: post.theme,
      channels: ch,
      status: readStatus(id),
      images,
      fbImages,
      coverUrl: images[0] ?? null,
      threadsCover:
        ch.threads.attachCover !== false &&
        fs.existsSync(path.join(out, "03_threads", "cover.png"))
          ? `/output/${encodeURIComponent(id)}/03_threads/cover.png`
          : null,
      reels: fs.existsSync(path.join(out, "02_instagram_reels", "reels.mp4"))
        ? `/output/${encodeURIComponent(id)}/02_instagram_reels/reels.mp4`
        : null,
      reelsStyles: (() => {
        const stylePath = path.join(out, "02_instagram_reels", "style.json");
        if (!fs.existsSync(stylePath)) return null;
        try {
          const meta = JSON.parse(fs.readFileSync(stylePath, "utf8")) as {
            selected: string;
            styles: Array<{
              id: string;
              letter: string;
              label: string;
              blurb: string;
              file: string | null;
              duration: number | null;
            }>;
          };
          return {
            selected: meta.selected,
            styles: (meta.styles || []).map((s) => ({
              ...s,
              url: s.file
                ? `/output/${encodeURIComponent(id)}/02_instagram_reels/${s.file}`
                : null,
            })),
          };
        } catch {
          return null;
        }
      })(),
      reelsCover: images[0]
        ? images[0] // feed cover as placeholder; vertical kit uses video
        : null,
      shorts: fs.existsSync(path.join(out, "05_youtube_shorts", "shorts.mp4"))
        ? `/output/${encodeURIComponent(id)}/05_youtube_shorts/shorts.mp4`
        : null,
      tiktok: fs.existsSync(path.join(out, "07_tiktok", "tiktok.mp4"))
        ? `/output/${encodeURIComponent(id)}/07_tiktok/tiktok.mp4`
        : null,
      communityCover: fs.existsSync(
        path.join(out, "06_youtube_community", "cover_square.png"),
      )
        ? `/output/${encodeURIComponent(id)}/06_youtube_community/cover_square.png`
        : null,
      texts: {
        instagramCaption: ch.instagram.caption,
        instagramHashtags: ch.instagram.hashtags,
        instagramAlt: ch.instagram.alt || "",
        reelsCaption: ch.reels.caption,
        reelsHashtags: ch.reels.hashtags,
        threads: ch.threads.posts.map((text, i) => ({
          index: i + 1,
          text: text || readTxt(`03_threads/post_${i + 1}.txt`),
        })),
        threadsTopic: ch.threads.topic || readTxt("03_threads/topic.txt").trim(),
        facebook: ch.facebook.post || readTxt("04_facebook/post.txt"),
        facebookReelsCaption: ch.facebook.reelsCaption || "",
        shortsTitle: ch.youtube.title || readTxt("05_youtube_shorts/title.txt"),
        shortsDescription:
          ch.youtube.description ||
          readTxt("05_youtube_shorts/description.txt"),
        youtubeHashtags: ch.youtube.hashtags,
        community: ch.community.text || readTxt("06_youtube_community/community.txt"),
        pollQuestion:
          ch.community.pollQuestion ||
          readTxt("06_youtube_community/poll_question.txt").trim(),
        pollOptions: (() => {
          if (Array.isArray(ch.community.pollOptions) && ch.community.pollOptions.length) {
            return ch.community.pollOptions;
          }
          const raw = readTxt("06_youtube_community/poll_options.txt").trim();
          return raw ? raw.split(/\n+/).map((s) => s.trim()).filter(Boolean) : [];
        })(),
        tiktokCaption: ch.tiktok?.caption || readTxt("07_tiktok/caption.txt").trim(),
        tiktokHook: ch.tiktok?.hookText || readTxt("07_tiktok/hook.txt").trim(),
        tiktokHashtags: ch.tiktok?.hashtags || [],
      },
      folder: out,
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

/** 릴스는 단일 모션 마스터만 만든다. 예전 A/B/C 스타일 교체는 받지 않는다. */
app.post("/api/result/:id/video-style", (_req, res) => {
  res.status(410).json({
    error: "릴스는 단일 마스터 영상만 생성합니다. 스타일 선택은 없습니다.",
  });
});

app.get("/api/status/:id", (req, res) => {
  try {
    res.json({ ok: true, status: readStatus(req.params.id) });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

app.put("/api/status/:id", (req, res) => {
  try {
    const id = req.params.id;
    const cur = readStatus(id);
    const next = { ...cur, ...(req.body || {}) } as UploadStatus;
    writeStatus(id, next);
    res.json({ ok: true, status: next });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

app.post("/api/open-folder", (req, res) => {
  try {
    const id = String(req.body?.id || "");
    const dir = safeJoin("output", id);
    if (!fs.existsSync(dir)) {
      res.status(404).json({ error: "결과 폴더가 없습니다. 먼저 빌드하세요." });
      return;
    }
    spawn("open", [dir], { detached: true, stdio: "ignore" }).unref();
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

function streamZipDownload(
  res: import("express").Response,
  cwd: string,
  files: string[],
  downloadName: string,
  zipArgs: string[],
) {
  res.setHeader("Content-Type", "application/zip");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${downloadName}"`,
  );
  const child = spawn("zip", [...zipArgs, "-", ...files], { cwd });
  child.stdout.pipe(res);
  child.stderr.on("data", () => {
    /* zip progress on stderr */
  });
  child.on("close", (code) => {
    if (code !== 0 && !res.headersSent) {
      res.status(500).json({ error: "zip 생성 실패" });
      return;
    }
    if (code !== 0) res.end();
  });
}

app.get("/api/zip/:id", (req, res) => {
  try {
    const id = req.params.id;
    const feed = safeJoin("output", id, "01_instagram_feed");
    if (!fs.existsSync(feed)) {
      res.status(404).json({ error: "피드 이미지 없음" });
      return;
    }
    const pngs = fs
      .readdirSync(feed)
      .filter((f) => f.endsWith(".png"))
      .sort();
    streamZipDownload(res, feed, pngs, `${id}_feed.zip`, ["-j", "-q"]);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

function collectOriginalMasters(id: string): string[] {
  const rootDir = safeJoin("output", id);
  const found: string[] = [];
  const skip = new Set(["_bg", "_studio_preview", "_bg_variants"]);
  function walk(rel: string) {
    const abs = rel ? path.join(rootDir, rel) : rootDir;
    if (!fs.existsSync(abs)) return;
    const st = fs.statSync(abs);
    if (st.isDirectory()) {
      const name = path.basename(abs);
      if (rel && (skip.has(name) || name.startsWith("_"))) return;
      for (const child of fs.readdirSync(abs)) {
        walk(rel ? `${rel}/${child}` : child);
      }
      return;
    }
    if (/\.(png|mp4)$/i.test(rel)) found.push(rel);
  }
  walk("");
  return found.sort();
}

app.get("/api/zip-original/:id", (req, res) => {
  try {
    const id = req.params.id;
    const rootDir = safeJoin("output", id);
    if (!fs.existsSync(rootDir)) {
      res.status(404).json({ error: "빌드 결과 없음" });
      return;
    }
    const files = collectOriginalMasters(id);
    if (!files.length) {
      res.status(404).json({ error: "원본 PNG/MP4 없음" });
      return;
    }
    streamZipDownload(
      res,
      rootDir,
      files,
      `${id}_original.zip`,
      ["-0", "-q"],
    );
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

function findCursorAgent(): string | null {
  const homeBin = path.join(process.env.HOME || "", ".local/bin/cursor-agent");
  if (
    process.env.CURSOR_AGENT_PATH &&
    fs.existsSync(process.env.CURSOR_AGENT_PATH)
  ) {
    return process.env.CURSOR_AGENT_PATH;
  }
  if (fs.existsSync(homeBin)) return homeBin;
  for (const name of ["cursor-agent", "agent"]) {
    try {
      execFileSync("which", [name], { stdio: "ignore" });
      return name;
    } catch {
      /* continue */
    }
  }
  return null;
}

app.post("/api/design-request", async (req, res) => {
  const agent = findCursorAgent();
  if (!agent) {
    res.status(503).json({
      ok: false,
      error:
        "Cursor CLI가 설치되어 있지 않습니다. cursor-agent(또는 agent)를 PATH에 두거나 CURSOR_AGENT_PATH를 설정하세요.",
    });
    return;
  }
  const id = String(req.body?.id || "");
  const userPrompt = String(req.body?.prompt || "").trim();
  if (!id || !userPrompt) {
    res.status(400).json({ error: "id와 prompt가 필요합니다." });
    return;
  }

  const prefix =
    "docs/brand-rules.md를 따를 것. src/ 와 docs/ 만 수정 가능. posts/, assets/ 는 절대 수정·삭제 금지.\n\n";
  const full = `${prefix}게시물 id: ${id}\n수정 요청:\n${userPrompt}`;

  const logs: string[] = [];
  await new Promise<void>((resolve) => {
    const child = spawn(
      agent,
      ["-p", "--force", "--output-format", "text", full],
      { cwd: ROOT, env: process.env, shell: false },
    );
    child.stdout.on("data", (b) => logs.push(b.toString()));
    child.stderr.on("data", (b) => logs.push(b.toString()));
    child.on("close", () => resolve());
    child.on("error", (err) => {
      logs.push(String(err));
      resolve();
    });
  });

  let changed: string[] = [];
  try {
    const out = execSync("git status --porcelain", {
      cwd: ROOT,
      encoding: "utf8",
    });
    changed = out
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => l.replace(/^..\s+/, "").replace(/^.* -> /, ""))
      .filter((f) => f.startsWith("src/") || f.startsWith("docs/"));
  } catch {
    changed = [];
  }

  const buildLogs: string[] = [];
  await new Promise<void>((resolve) => {
    const child = spawn("npm", ["run", "build", `posts/${id}.json`], {
      cwd: ROOT,
      shell: true,
    });
    child.stdout.on("data", (b) => buildLogs.push(b.toString()));
    child.stderr.on("data", (b) => buildLogs.push(b.toString()));
    child.on("close", () => resolve());
  });

  res.json({
    ok: true,
    agent,
    changed,
    agentLog: logs.join("").slice(-8000),
    buildLog: buildLogs.join("").slice(-4000),
  });
});

function purgeDiskZips(dir: string) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const abs = path.join(dir, name);
    const st = fs.statSync(abs);
    if (st.isDirectory()) purgeDiskZips(abs);
    else if (name.endsWith(".zip")) fs.unlinkSync(abs);
  }
}

app.listen(PORT, HOST, () => {
  purgeDiskZips(path.join(ROOT, "output"));
  console.log(`스튜디오: http://${HOST}:${PORT}`);
  console.log(`         http://studio.localhost:${PORT}`);
  console.log("(127.0.0.1만 수신 — hosts에 studio.localhost → 127.0.0.1)");
});
