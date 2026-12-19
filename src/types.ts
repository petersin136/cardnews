import type { ThemeName } from "./theme.js";
import type { BgFilter } from "./bgFilter.js";
import type { Typo } from "./typo.js";

export type { Typo };
export type Lang = "greek" | "hebrew";

export type FocusPoint = { x: number; y: number };

export type { BgFilter };

export type PostBg = {
  src: string;
  /** 레거시 gravity 또는 클릭 초점(0~1) */
  focus?: "center" | "top" | "bottom" | FocusPoint;
  coverStrength?: number;
  slideStrength?: number;
  /** 흑백·밝기·대비·오버레이. 없으면 기본값 */
  filter?: BgFilter;
};

export type SlideBg = {
  position?: string;
  strength?: number;
  off?: boolean;
};

type SlideBase = {
  lead?: string;
  bg?: SlideBg;
};

export type CoverSlide = SlideBase & {
  type: "cover";
  label: string;
  title: string;
  mark?: string;
  sub?: string;
  /** @deprecated 구스키마 호환 */
  big?: string;
};

export type WordSlide = SlideBase & {
  type: "word";
  original: string;
  lang: Lang;
  pron: string;
  meaning: string;
  note: string;
};

export type TextSlide = SlideBase & {
  type: "text";
  title: string;
  body: string[];
  ref?: string;
};

export type VerseSlide = SlideBase & {
  type: "verse";
  verse: string;
  ref: string;
};

export type ClosingSlide = SlideBase & {
  type: "closing";
  title: string;
  body: string[];
  cta: string;
};

export type Slide =
  | CoverSlide
  | WordSlide
  | TextSlide
  | VerseSlide
  | ClosingSlide;

export type VerifyItem = {
  claim: string;
  how: string;
};

export type Channels = {
  instagram: {
    caption: string;
    hashtags: string[];
    alt?: string;
  };
  reels: {
    caption: string;
    hashtags: string[];
  };
  threads: {
    posts: string[];
    topic?: string;
    /** true면 cover.png 1장만. 카드 6장은 넣지 않음. 기본 true */
    attachCover?: boolean;
  };
  facebook: {
    /** 5060 장년층용 장문 목회 칼럼 (카드 없이도 완독 가능) */
    post: string;
    reelsCaption?: string;
  };
  youtube: {
    title: string;
    description: string;
    hashtags: string[];
  };
  community: {
    text: string;
    /** 유튜브 커뮤니티 투표 질문 */
    pollQuestion?: string;
    /** 투표 보기 2~4개 */
    pollOptions?: string[];
  };
  /** 틱톡(1020) — 없으면 reels 기반으로 폴백 생성 */
  tiktok?: {
    caption: string;
    /** 첫 1.5초 상단 훅 배너 */
    hookText?: string;
    hashtags: string[];
  };
};

export type Post = {
  id: string;
  series: string;
  theme: ThemeName;
  slides: Slide[];
  channels: Channels;
  verify: VerifyItem[];
  bg?: PostBg;
  /** 글씨체·굵기·줄높이·자간. 없으면 brand.defaultTypo → DEFAULT_TYPO */
  typo?: Typo;
  /** 릴스 기본 스타일 calm|snap|kinetic (빌드 시 환경변수로도 덮어씀) */
  videoStyle?: "calm" | "snap" | "kinetic";
};

export type BrandConfig = {
  brandName?: string;
  handle: string;
  shortHandle?: string;
  defaultTheme?: ThemeName;
  defaultTypo?: Partial<Typo>;
};

/** 슬라이드에 넘길 전처리된 배경 */
export type ResolvedBg = {
  dataUrl: string;
  strength: number;
  position: string;
  overlayBoost: number;
  /** 어둡게 덮기 0~1 (bg.filter.overlay) */
  overlay?: number;
  /** paper: 하단 사진 띠 높이 비율 (카드 높이 대비). 없으면 전체 배경 */
  bandRatio?: number;
  /** 스튜디오 라이브 미리보기용 CSS filter (빌드 캐시 없을 때) */
  cssFilter?: string;
} | null;

export type UploadStatus = {
  instagram?: boolean;
  reels?: boolean;
  threads?: boolean;
  facebook?: boolean;
  shorts?: boolean;
  community?: boolean;
  tiktok?: boolean;
};
