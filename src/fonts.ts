import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fontsDir = path.join(root, "assets", "fonts");

function dataUrl(filename: string, mime: string): string {
  const buf = fs.readFileSync(path.join(fontsDir, filename));
  return `data:${mime};base64,${buf.toString("base64")}`;
}

function face(
  family: string,
  file: string,
  weight: number,
  format: "opentype" | "truetype" | "woff2" | "woff",
  mime: string,
): string {
  return `@font-face {
  font-family: "${family}";
  src: url("${dataUrl(file, mime)}") format("${format}");
  font-weight: ${weight};
  font-style: normal;
  font-display: block;
}`;
}

/** Playwright setContent에서도 로드되도록 data URI로 등록. CDN 없음. */
export function fontFaceCss(): string {
  return [
    // MaruBuri
    face("MaruBuri", "MaruBuri-Regular.otf", 400, "opentype", "font/otf"),
    face("MaruBuri", "MaruBuri-Bold.otf", 700, "opentype", "font/otf"),
    // Pretendard
    face("Pretendard", "Pretendard-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Pretendard", "Pretendard-Medium.woff2", 500, "woff2", "font/woff2"),
    face("Pretendard", "Pretendard-SemiBold.woff2", 600, "woff2", "font/woff2"),
    face("Pretendard", "Pretendard-Bold.woff2", 700, "woff2", "font/woff2"),
    face("Pretendard", "Pretendard-ExtraBold.woff2", 800, "woff2", "font/woff2"),
    face("Pretendard", "Pretendard-Black.woff2", 900, "woff2", "font/woff2"),
    // Noto Serif KR
    face("Noto Serif KR", "NotoSerifKR-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Noto Serif KR", "NotoSerifKR-Bold.woff2", 700, "woff2", "font/woff2"),
    face("Noto Serif KR", "NotoSerifKR-Latin-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Noto Serif KR", "NotoSerifKR-Latin-Bold.woff2", 700, "woff2", "font/woff2"),
    // Gowun Batang
    face("Gowun Batang", "GowunBatang-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Gowun Batang", "GowunBatang-Bold.woff2", 700, "woff2", "font/woff2"),
    face("Gowun Batang", "GowunBatang-Latin-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Gowun Batang", "GowunBatang-Latin-Bold.woff2", 700, "woff2", "font/woff2"),
    // RIDIBatang (단일 파일 → 400/700 동일 매핑)
    face("RIDIBatang", "RIDIBatang.woff", 400, "woff", "font/woff"),
    face("RIDIBatang", "RIDIBatang.woff", 700, "woff", "font/woff"),
    // Nanum Myeongjo
    face("Nanum Myeongjo", "NanumMyeongjo-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Nanum Myeongjo", "NanumMyeongjo-Bold.woff2", 700, "woff2", "font/woff2"),
    face("Nanum Myeongjo", "NanumMyeongjo-Latin-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Nanum Myeongjo", "NanumMyeongjo-Latin-Bold.woff2", 700, "woff2", "font/woff2"),
    // Hahmlet
    face("Hahmlet", "Hahmlet-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Hahmlet", "Hahmlet-Bold.woff2", 700, "woff2", "font/woff2"),
    face("Hahmlet", "Hahmlet-Latin-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Hahmlet", "Hahmlet-Latin-Bold.woff2", 700, "woff2", "font/woff2"),
    // Gowun Dodum (400 only → 700 동일)
    face("Gowun Dodum", "GowunDodum-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Gowun Dodum", "GowunDodum-Regular.woff2", 700, "woff2", "font/woff2"),
    face("Gowun Dodum", "GowunDodum-Latin-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Gowun Dodum", "GowunDodum-Latin-Regular.woff2", 700, "woff2", "font/woff2"),
    // IBM Plex Sans KR
    face("IBM Plex Sans KR", "IBMPlexSansKR-Regular.woff2", 400, "woff2", "font/woff2"),
    face("IBM Plex Sans KR", "IBMPlexSansKR-Bold.woff2", 700, "woff2", "font/woff2"),
    face("IBM Plex Sans KR", "IBMPlexSansKR-Latin-Regular.woff2", 400, "woff2", "font/woff2"),
    face("IBM Plex Sans KR", "IBMPlexSansKR-Latin-Bold.woff2", 700, "woff2", "font/woff2"),
    // Nanum Gothic
    face("Nanum Gothic", "NanumGothic-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Nanum Gothic", "NanumGothic-Bold.woff2", 700, "woff2", "font/woff2"),
    face("Nanum Gothic", "NanumGothic-Latin-Regular.woff2", 400, "woff2", "font/woff2"),
    face("Nanum Gothic", "NanumGothic-Latin-Bold.woff2", 700, "woff2", "font/woff2"),
    // 원어 fallback
    face("Noto Serif", "NotoSerif-Regular.ttf", 400, "truetype", "font/ttf"),
    face("Noto Serif Hebrew", "NotoSerifHebrew-Regular.ttf", 400, "truetype", "font/ttf"),
    face("Noto Sans", "NotoSans-Black.ttf", 900, "truetype", "font/ttf"),
    face("Noto Sans Hebrew", "NotoSansHebrew-Black.ttf", 900, "truetype", "font/ttf"),
  ].join("\n");
}

/** 스튜디오용 — /fonts 경로 상대 URL (CDN 없음) */
export function studioFontFaceCss(): string {
  const f = (
    family: string,
    file: string,
    weight: number,
    format: string,
  ) => `@font-face{font-family:"${family}";src:url("/fonts/${file}") format("${format}");font-weight:${weight};font-style:normal;font-display:swap;}`;
  return [
    f("MaruBuri", "MaruBuri-Regular.otf", 400, "opentype"),
    f("MaruBuri", "MaruBuri-Bold.otf", 700, "opentype"),
    f("Pretendard", "Pretendard-Regular.woff2", 400, "woff2"),
    f("Pretendard", "Pretendard-Bold.woff2", 700, "woff2"),
    f("Noto Serif KR", "NotoSerifKR-Regular.woff2", 400, "woff2"),
    f("Noto Serif KR", "NotoSerifKR-Bold.woff2", 700, "woff2"),
    f("Gowun Batang", "GowunBatang-Regular.woff2", 400, "woff2"),
    f("Gowun Batang", "GowunBatang-Bold.woff2", 700, "woff2"),
    f("RIDIBatang", "RIDIBatang.woff", 400, "woff"),
    f("RIDIBatang", "RIDIBatang.woff", 700, "woff"),
    f("Nanum Myeongjo", "NanumMyeongjo-Regular.woff2", 400, "woff2"),
    f("Nanum Myeongjo", "NanumMyeongjo-Bold.woff2", 700, "woff2"),
    f("Hahmlet", "Hahmlet-Regular.woff2", 400, "woff2"),
    f("Hahmlet", "Hahmlet-Bold.woff2", 700, "woff2"),
    f("Gowun Dodum", "GowunDodum-Regular.woff2", 400, "woff2"),
    f("Gowun Dodum", "GowunDodum-Regular.woff2", 700, "woff2"),
    f("IBM Plex Sans KR", "IBMPlexSansKR-Regular.woff2", 400, "woff2"),
    f("IBM Plex Sans KR", "IBMPlexSansKR-Bold.woff2", 700, "woff2"),
    f("Nanum Gothic", "NanumGothic-Regular.woff2", 400, "woff2"),
    f("Nanum Gothic", "NanumGothic-Bold.woff2", 700, "woff2"),
  ].join("\n");
}

export { root, fontsDir };
