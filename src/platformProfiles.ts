/** 플랫폼별 렌더 프리셋 — 연령·채널 특성에 맞춘 조판·안전영역·모션 */

import type { LayoutMode } from "./layoutMode.js";
import type { Typo } from "./typo.js";
import type { VideoStyleId } from "./videoStyles.js";

export type PlatformId =
  | "instagram"
  | "reels"
  | "threads"
  | "facebook"
  | "shorts"
  | "community"
  | "tiktok";

export type PlatformProfile = {
  id: PlatformId;
  /** 출력 폴더명 */
  folder: string;
  /** 스튜디오 탭 라벨 */
  label: string;
  short: string;
  /** 상단 안내 배지 */
  badge: string;
  ageBand: string;
  layoutMode: LayoutMode;
  /** 기본 typo에 곱할 배율·강제값 */
  typo: {
    titleSizeMul?: number;
    bodySizeMul?: number;
    fontFamily?: Typo["fontFamily"];
    titleWeight?: 400 | 700;
    bodyWeight?: 400 | 700;
    letterSpacing?: number;
  };
  /** overlay 하한 (0~1). 지정 시 max(기존, 이 값) */
  overlayMin?: number;
  /** 중앙 정렬 임팩트 */
  textAlign?: "start" | "center";
  /** 영상 스타일 (없으면 릴스 기본) */
  videoStyle?: VideoStyleId;
  /** 슬라이드당 고정 hold(초). 있으면 문자 수 기반 hold 대신 사용 */
  fixedHoldSec?: number;
};

export const PLATFORM_PROFILES: Record<PlatformId, PlatformProfile> = {
  instagram: {
    id: "instagram",
    folder: "01_instagram_feed",
    label: "인스타 피드 (2030)",
    short: "인스타",
    ageBand: "2030",
    badge: "2030 에디토리얼: 선택한 명조·조판 유지 · 1080×1350 카드",
    layoutMode: "feed",
    typo: {},
    textAlign: "start",
  },
  reels: {
    id: "reels",
    folder: "02_instagram_reels",
    label: "릴스 (2030)",
    short: "릴스",
    ageBand: "2030",
    badge: "피드와 다른 큰글씨 릴스 · 1080×1920 · 무음. 쇼츠·틱톡과 같은 파일",
    layoutMode: "vertical",
    typo: {},
    textAlign: "start",
  },
  threads: {
    id: "threads",
    folder: "03_threads",
    label: "Threads (2040)",
    short: "Threads",
    ageBand: "2040",
    badge: "2040 텍스트 타겟: 표지 1장 + 호흡 나뉜 글타래 post_1~3",
    layoutMode: "feed",
    typo: {},
    textAlign: "start",
  },
  facebook: {
    id: "facebook",
    folder: "04_facebook",
    label: "페이스북 (5060 큰글씨)",
    short: "페북",
    ageBand: "5060",
    badge:
      "5060 장년층 맞춤: 글자 크기 +25% 확대 · 고대비 가독성 카드 + 장문 칼럼 캡션",
    layoutMode: "feed",
    typo: {
      titleSizeMul: 1.22,
      bodySizeMul: 1.25,
      bodyWeight: 700,
      titleWeight: 700,
    },
    overlayMin: 0.75,
    textAlign: "start",
  },
  shorts: {
    id: "shorts",
    folder: "05_youtube_shorts",
    label: "유튜브 쇼츠",
    short: "쇼츠",
    ageBand: "3060",
    badge: "릴스 마스터와 같은 1080×1920 무음 영상",
    layoutMode: "shorts",
    typo: {
      titleSizeMul: 1.15,
      bodySizeMul: 1.15,
      titleWeight: 700,
      bodyWeight: 700,
    },
    overlayMin: 0.6,
    textAlign: "start",
    videoStyle: "snap",
  },
  community: {
    id: "community",
    folder: "06_youtube_community",
    label: "커뮤니티 (투표)",
    short: "커뮤니티",
    ageBand: "all",
    badge: "구독자 참여용 요약 카드 + 커뮤니티 투표(Poll) 항목 복사 지원",
    layoutMode: "square",
    typo: {
      titleSizeMul: 1.1,
      bodySizeMul: 1.08,
      titleWeight: 700,
    },
    overlayMin: 0.65,
    textAlign: "start",
  },
  tiktok: {
    id: "tiktok",
    folder: "07_tiktok",
    label: "틱톡 (1020)",
    short: "틱톡",
    ageBand: "1020",
    badge: "릴스 마스터와 같은 1080×1920 무음 영상",
    layoutMode: "vertical",
    typo: {
      fontFamily: "pretendard",
      titleWeight: 700,
      bodyWeight: 700,
      titleSizeMul: 1.2,
      bodySizeMul: 1.2,
      letterSpacing: -0.03,
    },
    overlayMin: 0.55,
    textAlign: "center",
    videoStyle: "kinetic",
    fixedHoldSec: 3.25,
  },
};

export function platformList(): PlatformProfile[] {
  return [
    PLATFORM_PROFILES.instagram,
    PLATFORM_PROFILES.reels,
    PLATFORM_PROFILES.tiktok,
    PLATFORM_PROFILES.threads,
    PLATFORM_PROFILES.facebook,
    PLATFORM_PROFILES.shorts,
    PLATFORM_PROFILES.community,
  ];
}

/** 게시물 typo에 플랫폼 배율을 적용 (클램프 상한 1.65) */
export function applyProfileTypo(
  base: Typo,
  profile: PlatformProfile,
): Typo {
  const t = profile.typo;
  const clamp = (n: number, min: number, max: number) =>
    Math.min(max, Math.max(min, n));
  const step = (n: number) => Math.round(n / 0.05) * 0.05;

  const titleSizeScale = clamp(
    step(base.titleSizeScale * (t.titleSizeMul ?? 1)),
    0.7,
    2,
  );
  const bodySizeScale = clamp(
    step(base.bodySizeScale * (t.bodySizeMul ?? 1)),
    0.7,
    2,
  );
  const subSizeScale = clamp(
    step((base.subSizeScale ?? 1.15) * (t.bodySizeMul ?? 1)),
    0.7,
    2,
  );

  return {
    fontFamily: t.fontFamily ?? base.fontFamily,
    titleWeight: t.titleWeight ?? base.titleWeight,
    bodyWeight: t.bodyWeight ?? base.bodyWeight,
    titleLineHeight: base.titleLineHeight,
    bodyLineHeight: base.bodyLineHeight,
    letterSpacing:
      typeof t.letterSpacing === "number" ? t.letterSpacing : base.letterSpacing,
    titleSizeScale: Number(titleSizeScale.toFixed(2)),
    bodySizeScale: Number(bodySizeScale.toFixed(2)),
    subSizeScale: Number(subSizeScale.toFixed(2)),
  };
}

/** ResolvedBg overlay(0~1)에 하한 적용 */
export function applyProfileOverlay(
  overlay01: number | undefined,
  profile: PlatformProfile,
): number | undefined {
  if (profile.overlayMin == null) return overlay01;
  const cur = typeof overlay01 === "number" ? overlay01 : 0;
  return Math.max(cur, profile.overlayMin);
}

/** 커뮤니티 투표 폴백 — 표지 제목·기본 보기 */
export function ensureCommunityPoll(input: {
  pollQuestion?: string;
  pollOptions?: string[];
  coverTitle?: string;
  series?: string;
}): { question: string; options: string[] } {
  const existingQ = input.pollQuestion?.trim();
  const existingOpts = (input.pollOptions || []).filter(Boolean);
  if (existingQ && existingOpts.length >= 2) {
    return { question: existingQ, options: existingOpts.slice(0, 4) };
  }
  const question =
    existingQ ||
    input.coverTitle?.replace(/\n/g, " ").trim() ||
    input.series ||
    "오늘 말씀, 어디에 와 닿았나요?";
  const options =
    existingOpts.length >= 2
      ? existingOpts.slice(0, 4)
      : [
          "말씀에 찔렸다",
          "다시 읽고 싶다",
          "주변에 나누고 싶다",
          "기도로 남긴다",
        ];
  return { question, options };
}
