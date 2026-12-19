import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

const ALLOWED_ROOTS = [
  path.join(ROOT, "posts"),
  path.join(ROOT, "assets", "backgrounds"),
  path.join(ROOT, "output"),
] as const;

/** posts|backgrounds|output 안에서만. ../ 차단 */
export function safeJoin(
  kind: "posts" | "backgrounds" | "output",
  ...segments: string[]
): string {
  for (const seg of segments) {
    if (
      seg.includes("..") ||
      seg.includes("\0") ||
      path.isAbsolute(seg) ||
      seg.startsWith("/") ||
      seg.startsWith("\\")
    ) {
      throw new Error("경로 조작이 차단되었습니다.");
    }
  }
  const base =
    kind === "posts"
      ? ALLOWED_ROOTS[0]
      : kind === "backgrounds"
        ? ALLOWED_ROOTS[1]
        : ALLOWED_ROOTS[2];
  const resolved = path.resolve(base, ...segments);
  const baseResolved = path.resolve(base);
  if (
    resolved !== baseResolved &&
    !resolved.startsWith(baseResolved + path.sep)
  ) {
    throw new Error("허용된 디렉터리 밖입니다.");
  }
  return resolved;
}

export function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

export function listPostIds(): string[] {
  const dir = path.join(ROOT, "posts");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""))
    .sort();
}
