/** 릴스/쇼츠 모션 스타일 — 빌드 시 3안을 모두 뽑고 고를 수 있게 한다. */

import { VIDEO } from "./theme.js";

export type VideoStyleId = "calm" | "snap" | "kinetic";

export type VideoStyleDef = {
  id: VideoStyleId;
  /** 화면 표시용 */
  label: string;
  /** 한 줄 설명 */
  blurb: string;
  letter: "A" | "B" | "C";
  zoomEnd: number;
  crossfade: number;
  /** hold 배수 (1 = 기본) */
  holdScale: number;
  /** ffmpeg xfade transition 순환 */
  transitions: string[];
  /**
   * 장마다 Ken Burns 방향.
   * center = 중앙 줌, left/right/up/down = 팬
   */
  pans: Array<"center" | "left" | "right" | "up" | "down">;
};

export const VIDEO_STYLES: VideoStyleDef[] = [
  {
    id: "calm",
    letter: "A",
    label: "잔잔",
    blurb: "부드러운 페이드 · 아주 약한 줌. 카드 느낌이 남아도 괜찮은 기본안.",
    zoomEnd: 1.05,
    crossfade: 0.45,
    holdScale: 1,
    transitions: ["fade", "fade", "fade"],
    pans: ["center", "center", "center", "center", "center", "center"],
  },
  {
    id: "snap",
    letter: "B",
    label: "스냅",
    blurb: "좌·우·위로 장이 밀려 들어옴 · 중간 줌. 영상인지 바로 느껴짐.",
    zoomEnd: 1.12,
    crossfade: 0.35,
    holdScale: 0.92,
    transitions: ["slideleft", "slideright", "slideup", "slidedown", "wipeleft"],
    pans: ["left", "right", "up", "down", "left", "right"],
  },
  {
    id: "kinetic",
    letter: "C",
    label: "키네틱",
    blurb: "빠른 밀림 + 강한 줌·팬. 글자가 장마다 방향이 바뀌어 스크롤 스톱용.",
    zoomEnd: 1.2,
    crossfade: 0.28,
    holdScale: 0.85,
    transitions: [
      "slideup",
      "slideleft",
      "slidedown",
      "slideright",
      "circlecrop",
      "diagtl",
    ],
    pans: ["up", "left", "down", "right", "up", "left"],
  },
];

export function videoStyleById(id: string | undefined | null): VideoStyleDef {
  return VIDEO_STYLES.find((s) => s.id === id) ?? VIDEO_STYLES[1];
}

export function zoompanExpr(
  style: VideoStyleDef,
  slideIndex: number,
  frames: number,
): string {
  const pan = style.pans[slideIndex % style.pans.length];
  const z = style.zoomEnd;
  const zExpr = `1+${(z - 1).toFixed(4)}*on/${frames}`;
  // Ken Burns 팬: 줌인하면서 시점을 이동
  let x: string;
  let y: string;
  switch (pan) {
    case "left":
      x = `iw/2-(iw/zoom/2)-((iw-iw/zoom)*on/${frames})`;
      y = `ih/2-(ih/zoom/2)`;
      break;
    case "right":
      x = `iw/2-(iw/zoom/2)+((iw-iw/zoom)*on/${frames})`;
      y = `ih/2-(ih/zoom/2)`;
      break;
    case "up":
      x = `iw/2-(iw/zoom/2)`;
      y = `ih/2-(ih/zoom/2)-((ih-ih/zoom)*on/${frames})`;
      break;
    case "down":
      x = `iw/2-(iw/zoom/2)`;
      y = `ih/2-(ih/zoom/2)+((ih-ih/zoom)*on/${frames})`;
      break;
    default:
      x = `iw/2-(iw/zoom/2)`;
      y = `ih/2-(ih/zoom/2)`;
  }
  return `zoompan=z='${zExpr}':x='${x}':y='${y}':d=${frames}:s=${VIDEO.width}x${VIDEO.height}:fps=${VIDEO.fps}`;
}
