(() => {
  "use strict";

  const DOW = ["월", "화", "수", "목", "금", "토", "일"];
  const STORAGE_BUILD = "studio.buildMeta";
  const STORAGE_SAVED = "studio.savedAt";
  const STORAGE_FAIL = "studio.failMsg";
  const STORAGE_MODE = "studio.colorMode";
  const STORAGE_CURRENT = "studio.currentPostId";
  /** src/bgFilter.ts DEFAULT_BG_FILTER 와 동일 */
  const DEFAULT_FILTER = {
    grayscale: true,
    grayAmount: 100,
    brightness: -15,
    contrast: 15,
    overlay: 55,
  };
  /** src/typo.ts DEFAULT_TYPO 와 동일 */
  const DEFAULT_TYPO = {
    fontFamily: "notoserif",
    titleWeight: 700,
    bodyWeight: 400,
    titleLineHeight: 1.32,
    bodyLineHeight: 1.6,
    letterSpacing: -0.02,
    titleSizeScale: 1.1,
    bodySizeScale: 1.15,
    subSizeScale: 1.15,
  };
  const FONT_OPTIONS = [
    { id: "notoserif", label: "본명조 — 정통 성경·단행본 명조" },
    { id: "gowun", label: "고운바탕 — 단정하고 세련된 현대 명조" },
    { id: "ridi", label: "리디바탕 — 전자책 최고 가독성 바탕" },
    { id: "maruburi", label: "마루부리 — 부드러운 현대 명조" },
    { id: "nanummyeongjo", label: "나눔명조 — 클래식 출판 명조" },
    { id: "hahmlet", label: "함렛 — 묵직한 현대 에디토리얼 세리프" },
    { id: "pretendard", label: "프리텐다드 — 정교한 현대 표준 고딕" },
    { id: "gowundodum", label: "고운돋움 — 따뜻하고 차분한 돋움" },
    { id: "ibmplex", label: "IBM Plex Sans KR — 지적인 매거진 고딕" },
    { id: "nanumgothic", label: "나눔고딕 — 검증된 표준 고딕" },
  ];
  const FONT_IDS = new Set(FONT_OPTIONS.map((f) => f.id));
  const PLATFORMS = [
    {
      key: "instagram",
      label: "인스타 피드 (2030)",
      short: "인스타",
      badge: "2030 에디토리얼: 선택한 명조·조판 유지 · 1080×1350 카드",
    },
    {
      key: "reels",
      label: "릴스 (2030)",
      short: "릴스",
      badge: "피드와 다른 큰글씨 릴스 · 1080×1920 · 무음. 쇼츠·틱톡과 같은 파일",
    },
    {
      key: "tiktok",
      label: "틱톡 (1020)",
      short: "틱톡",
      badge: "릴스 마스터와 같은 1080×1920 무음 영상",
    },
    {
      key: "threads",
      label: "Threads (2040)",
      short: "Threads",
      badge: "2040 텍스트 타겟: 표지 1장 + 호흡 나뉜 글타래 post_1~3",
    },
    {
      key: "facebook",
      label: "페이스북 (5060 큰글씨)",
      short: "페북",
      badge:
        "5060 장년층 맞춤: 글자 크기 +25% 확대 · 고대비 가독성 카드 + 장문 칼럼 캡션",
    },
    {
      key: "shorts",
      label: "유튜브 쇼츠",
      short: "쇼츠",
      badge: "릴스 마스터와 같은 1080×1920 무음 영상",
    },
    {
      key: "community",
      label: "커뮤니티 (투표)",
      short: "커뮤니티",
      badge: "구독자 참여용 요약 카드 + 커뮤니티 투표(Poll) 항목 복사 지원",
    },
  ];
  const NAV_ORDER = ["home", "paste", "bg", "build", "result"];
  /** 월~일 고정 코너 편성 */
  const DAY_PLAN = [
    {
      series: "원어 한 단어",
      format: "카드 6장",
      themeHint: "밤 테마",
      theme: "night",
      focus: true,
      slug: "word",
    },
    {
      series: "말씀 바로 읽기",
      format: "문맥 카드",
      themeHint: "옛 종이 테마",
      theme: "paper",
      focus: false,
      slug: "context",
    },
    {
      series: "설교 한 조각",
      format: "릴스/쇼츠 영상",
      themeHint: "영상",
      theme: "night",
      focus: true,
      slug: "sermon",
    },
    {
      series: "1분 교리",
      format: "카드 6장",
      themeHint: "밤/청회색",
      theme: "night",
      focus: false,
      slug: "doctrine",
    },
    {
      series: "묵상 한 줄",
      format: "1장 + 긴 캡션",
      themeHint: "청회색",
      theme: "night",
      focus: true,
      slug: "meditation",
    },
    {
      series: "자유 · 삶 나눔",
      format: "직접 작성",
      themeHint: "자유",
      theme: "night",
      focus: false,
      slug: "life",
    },
    {
      series: "주일 쉼",
      format: "Threads 말씀 한 줄",
      themeHint: "쉼",
      theme: "night",
      focus: false,
      slug: "rest",
    },
  ];
  const STORAGE_FOCUS = "studio.focusMode";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  function utf8Bytes(s) {
    return new TextEncoder().encode(s).length;
  }

  const state = {
    tab: "home",
    posts: [],
    currentPostId: null,
    bgId: null,
    coverStrength: 0.55,
    slideStrength: 0.2,
    filter: { ...DEFAULT_FILTER },
    typo: { ...DEFAULT_TYPO },
    defaultTypo: { ...DEFAULT_TYPO },
    bgSaved: null,
    bgDirty: false,
    bgSavedForId: null,
    showSafe: false,
    showType: true,
    previewFormat: "feed",
    previewViewMode: "all",
    bodySlideIndex: 1,
    slideCount: 0,
    previewTimer: null,
    weekAnchor: null,
    resultDayId: null,
    resultData: null,
    platform: "instagram",
    overview: false,
    overwriteArmed: false,
    validateTimer: null,
    pasteValid: false,
    pasteSelectedId: null,
    goToResultAfterBuild: false,
    building: false,
    errLines: new Set(),
    lightboxUrls: [],
    lightboxIndex: 0,
    focusMode: false,
    weekMeta: {},
    weekThemeTimer: null,
  };

  function normalizeFilter(raw) {
    const d = DEFAULT_FILTER;
    if (!raw || typeof raw !== "object") return { ...d };
    return {
      grayscale: typeof raw.grayscale === "boolean" ? raw.grayscale : d.grayscale,
      grayAmount: clampNum(raw.grayAmount, 0, 100, d.grayAmount),
      brightness: clampNum(raw.brightness, -50, 50, d.brightness),
      contrast: clampNum(raw.contrast, -30, 30, d.contrast),
      overlay: clampNum(raw.overlay, 0, 80, d.overlay),
    };
  }

  function normalizeTypo(raw, brandDefault) {
    const d = { ...DEFAULT_TYPO, ...(brandDefault || {}) };
    if (!raw || typeof raw !== "object") return { ...d };
    const fam = raw.fontFamily;
    const fontFamily = FONT_IDS.has(fam) ? fam : d.fontFamily;
    const asW = (n, fb) =>
      n === 700 || n === "700" ? 700 : n === 400 || n === "400" ? 400 : fb;
    const stepScale = (n, min, max, fb) => {
      const v = Number(n);
      if (!Number.isFinite(v)) return fb;
      return clampNum(Math.round(v / 0.05) * 0.05, min, max, fb);
    };
    return {
      fontFamily,
      titleWeight: asW(raw.titleWeight, d.titleWeight),
      bodyWeight: asW(raw.bodyWeight, d.bodyWeight),
      titleLineHeight: clampNum(raw.titleLineHeight, 1.15, 1.6, d.titleLineHeight),
      bodyLineHeight: clampNum(raw.bodyLineHeight, 1.3, 2, d.bodyLineHeight),
      letterSpacing: clampNum(raw.letterSpacing, -0.06, 0.04, d.letterSpacing),
      titleSizeScale: stepScale(raw.titleSizeScale, 0.7, 2, d.titleSizeScale),
      bodySizeScale: stepScale(raw.bodySizeScale, 0.7, 2, d.bodySizeScale),
      subSizeScale: stepScale(
        raw.subSizeScale != null ? raw.subSizeScale : d.subSizeScale,
        0.7,
        2,
        d.subSizeScale,
      ),
    };
  }

  function typoEqual(a, b) {
    if (!a || !b) return false;
    return (
      a.fontFamily === b.fontFamily &&
      a.titleWeight === b.titleWeight &&
      a.bodyWeight === b.bodyWeight &&
      a.titleLineHeight === b.titleLineHeight &&
      a.bodyLineHeight === b.bodyLineHeight &&
      a.letterSpacing === b.letterSpacing &&
      a.titleSizeScale === b.titleSizeScale &&
      a.bodySizeScale === b.bodySizeScale &&
      a.subSizeScale === b.subSizeScale
    );
  }

  function fillFontSelect() {
    const sel = $("#typoFontSelect");
    if (!sel) return;
    sel.innerHTML = FONT_OPTIONS.map(
      (f) =>
        `<option value="${f.id}">${escapeHtml(f.label)}</option>`,
    ).join("");
  }

  function clampNum(n, min, max, fallback) {
    const v = Number(n);
    if (!Number.isFinite(v)) return fallback;
    return Math.min(max, Math.max(min, v));
  }

  /** bgFilter.cssFilterValue 와 동일 */
  function cssFilterValue(f) {
    const g = f.grayscale ? f.grayAmount / 100 : 0;
    const b = 1 + f.brightness / 100;
    const c = 1 + f.contrast / 100;
    return `grayscale(${g}) brightness(${b}) contrast(${c})`;
  }

  function applyColorMode(mode) {
    const next = mode === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-mode", next);
    try {
      localStorage.setItem(STORAGE_MODE, next);
    } catch {
      /* ignore */
    }
    const btn = $("#modeToggle");
    if (btn) {
      btn.setAttribute(
        "aria-label",
        next === "dark" ? "밝은 모드로 전환" : "어두운 모드로 전환",
      );
    }
  }

  function initColorMode() {
    let mode = "light";
    try {
      const saved = localStorage.getItem(STORAGE_MODE);
      if (saved === "light" || saved === "dark") mode = saved;
      else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        mode = "dark";
      }
    } catch {
      /* ignore */
    }
    applyColorMode(mode);
  }

  /* —— utils —— */
  function toast(text, kind = "") {
    const el = document.createElement("div");
    el.className = "toast" + (kind ? ` toast--${kind}` : "");
    el.textContent = text;
    $("#toasts").appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function parseIdDate(id) {
    const m = String(id).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function postDateLabel(id) {
    const d = parseIdDate(id);
    if (!d) return id || "—";
    const dow = DOW[(d.getDay() + 6) % 7];
    return `${d.getMonth() + 1}월 ${d.getDate()}일 (${dow})`;
  }

  function coverTitleOf(p) {
    if (!p) return "";
    return p.coverTitle || p.series || p.id || "";
  }

  function updateWorkingPostBanner() {
    const id = state.currentPostId;
    const p = id ? state.posts.find((x) => x.id === id) : null;
    const dateText = p ? postDateLabel(id) : "—";
    const titleText = p ? coverTitleOf(p) : "게시물 없음";
    const text = p
      ? `작업 중: ${dateText} · ${titleText}`
      : "작업 중: 게시물 없음";
    $$("[data-working-post]").forEach((el) => {
      el.textContent = text;
    });
    const dateEl = $("#currentWorkDate");
    const titleEl = $("#currentWorkTitle");
    if (dateEl) dateEl.textContent = dateText;
    if (titleEl) {
      titleEl.textContent = titleText;
      titleEl.title = titleText;
    }
  }

  function setCurrentPostId(id, { syncPaste } = {}) {
    const valid = Boolean(id && state.posts.some((p) => p.id === id));
    if (valid) {
      state.currentPostId = id;
      state.bgId = id;
      state.resultDayId = id;
      try {
        localStorage.setItem(STORAGE_CURRENT, id);
      } catch {
        /* ignore */
      }
      if (syncPaste) state.pasteSelectedId = id;
    }
    updateWorkingPostBanner();
  }

  function startOfWeek(d) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const day = (x.getDay() + 6) % 7;
    x.setDate(x.getDate() - day);
    return x;
  }

  function formatYMD(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatRange(monday) {
    const sun = new Date(monday);
    sun.setDate(sun.getDate() + 6);
    const a = `${monday.getMonth() + 1}.${monday.getDate()}`;
    const b = `${sun.getMonth() + 1}.${sun.getDate()}`;
    return `${monday.getFullYear()}년 ${a} – ${b}`;
  }

  function weekLabel(monday) {
    const y = monday.getFullYear();
    const m = monday.getMonth() + 1;
    const weekNum = Math.floor((monday.getDate() - 1) / 7) + 1;
    const ordinal =
      ["", "첫째", "둘째", "셋째", "넷째", "다섯째"][weekNum] ||
      `${weekNum}번째`;
    return `${y}년 ${m}월 ${ordinal} 주`;
  }

  function formatWeekHeadline(monday) {
    const sun = new Date(monday);
    sun.setDate(sun.getDate() + 6);
    const a = `${monday.getMonth() + 1}.${monday.getDate()}`;
    const b = `${sun.getMonth() + 1}.${sun.getDate()}`;
    return `${weekLabel(monday)} (${a} ~ ${b})`;
  }

  function postForDate(ymd) {
    return state.posts.find((p) => String(p.id).startsWith(`${ymd}_`) || p.id === ymd) || null;
  }

  function postProgressBadge(p) {
    if (!p) return null;
    if (isUploadComplete(p)) return { stage: "upload", label: "업로드 완료" };
    if (p.built && !p.needsRebuild) return { stage: "build", label: "빌드 완료" };
    if (p.hasBg) return { stage: "bg", label: "배경 완료" };
    return { stage: "paste", label: "원고 완료" };
  }

  function emptyPostTemplate(ymd, plan) {
    const id = `${ymd}_${plan.slug}`;
    return {
      id,
      series: plan.series,
      theme: plan.theme,
      slides: [
        {
          type: "cover",
          label: plan.series,
          title: "표지 제목을 입력하세요",
          sub: "부제를 입력하세요",
        },
        {
          type: "text",
          title: "본문 제목",
          body: ["본문 내용을 입력하세요."],
        },
        {
          type: "closing",
          title: "마무리 제목",
          body: ["마무리 본문을 입력하세요."],
          cta: "다음 카드에서 이어집니다",
        },
      ],
      channels: {
        instagram: {
          caption: "캡션을 입력하세요.",
          hashtags: ["카드뉴스"],
          alt: "대체 텍스트",
        },
        reels: {
          caption: "릴스 캡션을 입력하세요.",
          hashtags: ["카드뉴스"],
        },
        threads: {
          posts: ["첫 글", "이어지는 글"],
          topic: plan.series,
          attachCover: true,
        },
        facebook: {
          post: "페이스북 게시글을 입력하세요.",
          reelsCaption: "페이스북 릴스 캡션",
        },
        youtube: {
          title: "쇼츠 제목",
          description: "쇼츠 설명",
          hashtags: ["카드뉴스"],
        },
        community: {
          text: "커뮤니티 글을 입력하세요.",
        },
      },
      verify: [{ claim: "검증할 주장", how: "확인 방법" }],
    };
  }

  function loadMap(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || "{}");
    } catch {
      return {};
    }
  }

  function saveMap(key, obj) {
    localStorage.setItem(key, JSON.stringify(obj));
  }

  function postsThisWeek(monday = state.weekAnchor || startOfWeek(new Date())) {
    const mon = formatYMD(monday);
    const sunD = new Date(monday);
    sunD.setDate(sunD.getDate() + 6);
    const sun = formatYMD(sunD);
    return state.posts.filter((p) => {
      const d = parseIdDate(p.id);
      if (!d) return false;
      const k = formatYMD(d);
      return k >= mon && k <= sun;
    });
  }

  function pickDefaultWeek() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = formatYMD(today);
    const dated = state.posts
      .map((p) => ({ id: p.id, d: parseIdDate(p.id) }))
      .filter((x) => x.d)
      .sort((a, b) => a.d - b.d);
    const upcoming = dated.filter((x) => formatYMD(x.d) >= todayKey);
    if (upcoming.length) return startOfWeek(upcoming[0].d);
    if (dated.length) return startOfWeek(dated[dated.length - 1].d);
    return startOfWeek(new Date());
  }

  function ensureWeekAnchor() {
    if (!state.weekAnchor) state.weekAnchor = pickDefaultWeek();
  }

  function shiftWeek(delta) {
    ensureWeekAnchor();
    const next = new Date(state.weekAnchor);
    next.setDate(next.getDate() + delta * 7);
    state.weekAnchor = next;
    if (state.tab === "home") renderHome();
    fillWeekBar();
    updateStepMarks();
    if (state.tab === "result") {
      if (state.overview) renderOverview();
      else {
        const week = postsThisWeek();
        const pick =
          state.currentPostId && week.some((p) => p.id === state.currentPostId)
            ? state.currentPostId
            : state.resultDayId && week.some((p) => p.id === state.resultDayId)
              ? state.resultDayId
              : week[0]?.id;
        if (pick) loadResult(pick);
        else renderKitEmpty();
      }
    }
  }

  function formatBytes(n) {
    if (n == null || Number.isNaN(n)) return "—";
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function postStatus(p) {
    const fails = loadMap(STORAGE_FAIL);
    const builds = loadMap(STORAGE_BUILD);
    const saved = loadMap(STORAGE_SAVED);
    if (fails[p.id]) return { key: "fail", label: fails[p.id] };
    const builtAt = builds[p.id];
    const savedAt = saved[p.id];
    if (p.built && savedAt && builtAt && savedAt > builtAt) {
      return { key: "dirty", label: "수정됨" };
    }
    if (p.built) return { key: "built", label: "빌드됨" };
    if (savedAt && !p.built) return { key: "dirty", label: "수정됨" };
    return { key: "idle", label: "대기" };
  }

  function formatBuildTime(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const mi = String(d.getMinutes()).padStart(2, "0");
    return `${mm}-${dd} ${hh}:${mi}`;
  }

  function isPlatformDone(status, key) {
    return Boolean(status && status[key]);
  }

  function isUploadComplete(p) {
    const st = p.status || {};
    return PLATFORMS.every((pl) => isPlatformDone(st, pl.key));
  }

  async function hydrateBuildTimes() {
    const builds = loadMap(STORAGE_BUILD);
    await Promise.all(
      state.posts.map(async (p) => {
        if (!p.coverUrl || builds[p.id]) return;
        try {
          const res = await fetch(p.coverUrl, { method: "HEAD" });
          const lm = res.headers.get("Last-Modified");
          if (lm) {
            builds[p.id] = new Date(lm).getTime();
            saveMap(STORAGE_BUILD, builds);
          }
        } catch {
          /* ignore */
        }
      }),
    );
  }

  /* —— nav —— */
  function ensureResultWeekHasPosts() {
    if (!state.posts.length) return;
    ensureWeekAnchor();
    if (postsThisWeek(state.weekAnchor).length) return;
    state.weekAnchor = pickDefaultWeek();
  }

  async function setTab(tab) {
    if (state.tab === "bg" && tab !== "bg" && state.bgDirty) {
      const ok = window.confirm(
        "저장하지 않은 변경이 있습니다. 적용할까요?",
      );
      if (ok) {
        const saved = await applyBgSettings();
        if (!saved) return;
      } else {
        revertBgSettings(false);
      }
    }
    state.tab = tab;
    $$(".nav-steps button").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === tab);
    });
    $$(".panel").forEach((p) => {
      p.classList.toggle("is-active", p.dataset.panel === tab);
    });
    updateStepMarks();
    if (tab === "result") ensureResultWeekHasPosts();
    if (tab === "home") renderHome();
    if (tab === "paste") fillPostList();
    if (tab === "bg" || tab === "build" || tab === "result" || tab === "home") {
      await refreshPosts();
    }
    if (tab === "bg") {
      if (state.currentPostId && state.posts.some((p) => p.id === state.currentPostId)) {
        state.bgId = state.currentPostId;
      }
      fillBgSelect();
      refreshBgHistory();
    }
    if (tab === "build") {
      fillBuildTable();
    }
    if (tab === "result" && !state.overview) {
      const week = postsThisWeek();
      const pick =
        state.currentPostId && week.some((p) => p.id === state.currentPostId)
          ? state.currentPostId
          : week[0]?.id;
      if (pick) await loadResult(pick);
      else renderKitEmpty();
    }
  }

  function weekStageInfo() {
    const week = postsThisWeek(state.weekAnchor);
    const total = week.length;
    const bgDone = week.filter((p) => p.hasBg).length;
    const builtFresh = week.filter(
      (p) => p.built && !p.needsRebuild && !(p.postMtime > p.buildMtime),
    ).length;
    const needsRebuild = week.some(
      (p) => p.needsRebuild || (p.built && p.postMtime > p.buildMtime),
    );
    const uploadDone = week.filter((p) => isUploadComplete(p)).length;
    return {
      paste: { done: total > 0 ? total : 0, total, complete: total > 0 },
      bg: {
        done: bgDone,
        total,
        complete: total > 0 && bgDone >= total,
        partial: total > 0 && bgDone > 0 && bgDone < total,
      },
      build: {
        done: builtFresh,
        total,
        complete: total > 0 && builtFresh >= total,
        stale: needsRebuild,
        partial:
          total > 0 &&
          week.filter((p) => p.built).length > 0 &&
          builtFresh < total &&
          !needsRebuild,
      },
      result: {
        done: uploadDone,
        total,
        complete: total > 0 && uploadDone >= total,
        partial: total > 0 && uploadDone > 0 && uploadDone < total,
      },
    };
  }

  function updateStepMarks() {
    ensureWeekAnchor();
    const info = weekStageInfo();
    const week = postsThisWeek(state.weekAnchor);
    $$(".nav-steps button").forEach((btn) => {
      const t = btn.dataset.tab;
      const dot = btn.querySelector(".nav-dot");
      if (!dot) return;
      let done = false;
      if (t === "home") {
        done = week.length > 0;
      } else {
        const c = info[t];
        done = Boolean(c && c.complete);
      }
      dot.dataset.done = done ? "true" : "false";
      if (t === "build" && info.build?.stale) {
        dot.title = "다시 빌드 필요";
      } else {
        dot.removeAttribute("title");
      }
    });
  }

  /* —— posts —— */
  async function refreshPosts() {
    try {
      const res = await fetch("/api/posts");
      const data = await res.json();
      state.posts = data.posts || [];
    } catch {
      state.posts = [];
    }
    if (
      state.currentPostId &&
      !state.posts.some((p) => p.id === state.currentPostId)
    ) {
      state.currentPostId = null;
    }
    const preferred =
      (state.currentPostId &&
      state.posts.some((p) => p.id === state.currentPostId)
        ? state.currentPostId
        : null) || state.posts[0]?.id || null;
    if (!state.bgId || !state.posts.some((p) => p.id === state.bgId)) {
      state.bgId = preferred;
    }
    ensureWeekAnchor();
    if (
      state.resultDayId &&
      !state.posts.some((p) => p.id === state.resultDayId)
    ) {
      state.resultDayId = null;
      state.resultData = null;
    }
    await hydrateBuildTimes();
    if (state.tab === "home") renderHome();
    fillBgSelect();
    fillBuildTable();
    fillWeekBar();
    if (state.tab === "result") {
      if (state.overview) renderOverview();
      else if (state.resultDayId) loadResult(state.resultDayId);
      else renderKitEmpty();
    }
    updateStepMarks();
    updateWorkingPostBanner();
  }

  /* —— Home —— */
  function syncHomeThemeInput() {
    ensureWeekAnchor();
    const key = formatYMD(state.weekAnchor);
    const meta = state.weekMeta[key] || {};
    const input = $("#homeWeekTheme");
    if (input && document.activeElement !== input) {
      input.value = typeof meta.theme === "string" ? meta.theme : "";
    }
    const focusEl = $("#homeFocusMode");
    if (focusEl) focusEl.checked = Boolean(state.focusMode);
  }

  async function saveWeekMetaPatch(patch) {
    ensureWeekAnchor();
    const weekKey = formatYMD(state.weekAnchor);
    const prev = { ...(state.weekMeta[weekKey] || {}) };
    const next = { ...prev, ...patch };
    state.weekMeta[weekKey] = next;
    try {
      const res = await fetch("/api/brand/weekMeta", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekKey, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "주간 메타 저장 실패");
      state.weekMeta[weekKey] = data.meta || next;
    } catch (e) {
      toast(String(e.message || e), "err");
    }
  }

  async function openDayTemplate(ymd, plan) {
    const draft = emptyPostTemplate(ymd, plan);
    $("#jsonInput").value = JSON.stringify(draft, null, 2);
    state.pasteSelectedId = null;
    state.overwriteArmed = false;
    setPasteSaveEnabled(false);
    fillPostList();
    await setTab("paste");
    await autoValidate();
  }

  async function goDayAction(postId, tab) {
    setCurrentPostId(postId, { syncPaste: tab === "paste" });
    if (tab === "paste") {
      await loadPostIntoEditor(postId);
      await setTab("paste");
      return;
    }
    if (tab === "bg") state.bgId = postId;
    if (tab === "result") {
      state.overview = false;
      const chk = $("#chkOverview");
      if (chk) chk.checked = false;
      state.resultDayId = postId;
    }
    await setTab(tab);
  }

  function renderHome() {
    ensureWeekAnchor();
    const monday = state.weekAnchor;
    const rangeEl = $("#homeWeekRange");
    if (rangeEl) rangeEl.textContent = formatWeekHeadline(monday);
    syncHomeThemeInput();
    updateStepMarks();

    const board = $("#weekBoard");
    if (board) {
      const cells = [];
      for (let i = 0; i < 7; i++) {
        const day = new Date(monday);
        day.setDate(monday.getDate() + i);
        const ymd = formatYMD(day);
        const plan = DAY_PLAN[i];
        const post = postForDate(ymd);
        const dimmed = state.focusMode && !plan.focus;
        const focusCls = state.focusMode && plan.focus ? " is-focus" : "";
        const dimCls = dimmed ? " is-dimmed" : "";
        const dateLabel = `${DOW[i]} · ${day.getMonth() + 1}/${day.getDate()}`;
        let body = "";
        let actions = "";
        if (post) {
          const badge = postProgressBadge(post);
          const thumb = post.coverUrl
            ? `<img class="day-card__thumb" src="${escapeHtml(post.coverUrl)}?t=${Date.now()}" alt="" />`
            : `<div class="day-card__thumb-ph">미리보기 없음</div>`;
          body = `${thumb}
            <p class="day-card__title" title="${escapeHtml(coverTitleOf(post))}">${escapeHtml(coverTitleOf(post))}</p>
            <span class="day-card__status" data-stage="${escapeHtml(badge.stage)}">${escapeHtml(badge.label)}</span>`;
          actions = `<div class="day-card__actions">
              <button type="button" class="btn btn--ghost" data-day-action="paste" data-id="${escapeHtml(post.id)}">원고 수정</button>
              <button type="button" class="btn btn--ghost" data-day-action="bg" data-id="${escapeHtml(post.id)}">배경·글씨</button>
              <button type="button" class="btn btn--ghost" data-day-action="result" data-id="${escapeHtml(post.id)}">결과 보기</button>
            </div>`;
        } else {
          body = `<button type="button" class="day-empty" data-day-create="${escapeHtml(ymd)}" data-day-idx="${i}">+ 이 요일 원고 만들기</button>`;
        }
        cells.push(`<article class="day-card${focusCls}${dimCls}" data-ymd="${escapeHtml(ymd)}">
          <div class="day-card__head">
            <p class="day-card__date">${escapeHtml(dateLabel)}</p>
            <span class="day-card__badge">${escapeHtml(plan.series)}</span>
            <p class="day-card__meta">${escapeHtml(plan.format)} · ${escapeHtml(plan.themeHint)}</p>
          </div>
          <div class="day-card__body">${body}</div>
          ${actions}
        </article>`);
      }
      board.innerHTML = cells.join("");
      $$("[data-day-create]", board).forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.dayIdx);
          const plan = DAY_PLAN[idx];
          if (!plan) return;
          openDayTemplate(btn.dataset.dayCreate, plan);
        });
      });
      $$("[data-day-action]", board).forEach((btn) => {
        btn.addEventListener("click", () => {
          goDayAction(btn.dataset.id, btn.dataset.dayAction);
        });
      });
    }

    const week = postsThisWeek(monday);
    const rows = $("#uploadRows");
    if (rows) {
      if (!week.length) {
        rows.innerHTML = `<li class="empty-hint">이번 주 게시물이 없습니다</li>`;
      } else {
        rows.innerHTML = week
          .map((p) => {
            const d = parseIdDate(p.id);
            const dow = d ? DOW[(d.getDay() + 6) % 7] : "—";
            const chips = PLATFORMS.map((pl) => {
              const on = isPlatformDone(p.status, pl.key);
              return `<button type="button" class="plat-chip${on ? " is-on" : ""}" data-upload-toggle="${escapeHtml(p.id)}" data-key="${pl.key}" aria-pressed="${on ? "true" : "false"}">${escapeHtml(pl.short)}</button>`;
            }).join("");
            return `<li class="upload-row">
              <div class="upload-row__meta">
                <span class="upload-row__dow">${escapeHtml(dow)}</span>
                <span class="upload-row__title" title="${escapeHtml(coverTitleOf(p))}">${escapeHtml(coverTitleOf(p))}</span>
              </div>
              <div class="upload-row__plats">${chips}</div>
            </li>`;
          })
          .join("");
        $$("[data-upload-toggle]", rows).forEach((btn) => {
          btn.addEventListener("click", () => toggleUploadChip(btn));
        });
      }
    }
  }

  async function toggleUploadChip(btn) {
    const id = btn.dataset.uploadToggle;
    const key = btn.dataset.key;
    const on = btn.classList.contains("is-on");
    const next = !on;
    try {
      const res = await fetch(`/api/status/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [key]: next }),
      });
      const data = await res.json();
      if (!res.ok) return toast(data.error || "상태 저장 실패", "err");
      const post = state.posts.find((p) => p.id === id);
      if (post) post.status = data.status;
      if (state.resultData && state.resultData.id === id) {
        state.resultData.status = data.status;
      }
      btn.classList.toggle("is-on", next);
      btn.setAttribute("aria-pressed", next ? "true" : "false");
      fillWeekBar();
      updateStepMarks();
      toast(next ? "업로드 완료로 표시" : "업로드 완료 해제", "ok");
    } catch (e) {
      toast(String(e), "err");
    }
  }

  /* —— Paste —— */
  function syncLineNums() {
    const text = $("#jsonInput").value;
    const lines = text.split("\n");
    const count = Math.max(lines.length, 1);
    $("#lineNums").innerHTML = Array.from({ length: count }, (_, i) => {
      const n = i + 1;
      const cls = state.errLines.has(n) ? ' class="is-err"' : "";
      return `<span${cls}>${n}</span>`;
    }).join("");
  }

  function syncLineScroll() {
    $("#lineNums").scrollTop = $("#jsonInput").scrollTop;
  }

  function findErrorLines(raw, errors) {
    const lines = new Set();
    const split = raw.split("\n");
    for (const err of errors) {
      const fieldMatch = err.match(/:\s*([a-zA-Z_]+)\s|([a-zA-Z_]+)\s+누락/);
      const field =
        (fieldMatch && (fieldMatch[1] || fieldMatch[2])) ||
        (err.includes("title")
          ? "title"
          : err.includes("body")
            ? "body"
            : null);
      const slideMatch = err.match(/(\d+)장/);
      if (slideMatch) {
        let slideIdx = 0;
        for (let i = 0; i < split.length; i++) {
          if (/"type"\s*:/.test(split[i])) {
            slideIdx++;
            if (slideIdx === Number(slideMatch[1])) {
              lines.add(i + 1);
              if (field) {
                for (let j = i; j < Math.min(i + 20, split.length); j++) {
                  if (new RegExp(`"${field}"`).test(split[j])) {
                    lines.add(j + 1);
                    break;
                  }
                }
              }
              break;
            }
          }
        }
      } else if (field) {
        for (let i = 0; i < split.length; i++) {
          if (new RegExp(`"${field}"`).test(split[i])) {
            lines.add(i + 1);
            break;
          }
        }
      }
    }
    return lines;
  }

  function renderSummary(posts) {
    const stack = $("#summaryStack");
    if (!posts.length) {
      stack.innerHTML = `<p class="empty-hint">먼저 원고를 붙여넣으세요</p>`;
      return;
    }
    stack.innerHTML = posts
      .map((p) => {
        const d = parseIdDate(p.id);
        const dow = d ? DOW[(d.getDay() + 6) % 7] : "—";
        const dateStr = d ? `${formatYMD(d)} (${dow})` : p.id;
        const slides = Array.isArray(p.slides) ? p.slides.length : 0;
        const ch = p.channels || {};
        const chips = [
          ch.instagram ? "피드" : null,
          ch.reels ? "릴스" : null,
          ch.threads ? "Threads" : null,
          ch.facebook ? "페이스북" : null,
          ch.youtube ? "쇼츠" : null,
          ch.community ? "커뮤니티" : null,
        ].filter(Boolean);
        return `<article class="summary-card">
          <div class="summary-card__date">${escapeHtml(dateStr)}</div>
          <h3 class="summary-card__title">${escapeHtml(p.series || p.id)}</h3>
          <div class="summary-card__meta">
            <span>${slides}장</span>
            <span class="chip">${escapeHtml(p.theme || "night")}</span>
            ${chips.map((c) => `<span class="chip">${c}</span>`).join("")}
          </div>
        </article>`;
      })
      .join("");
  }

  function setPasteSaveEnabled(on) {
    state.pasteValid = Boolean(on);
    const btn = $("#btnSave");
    if (btn) btn.disabled = !on;
  }

  function fillSummaryMeta(list) {
    const el = $("#summaryMeta");
    if (!el) return;
    if (!list.length) {
      el.textContent = "";
      return;
    }
    const dates = list
      .map((p) => parseIdDate(p.id))
      .filter(Boolean)
      .sort((a, b) => a - b);
    const range =
      dates.length === 0
        ? "—"
        : dates.length === 1
          ? formatYMD(dates[0])
          : `${formatYMD(dates[0])} – ${formatYMD(dates[dates.length - 1])}`;
    el.textContent = `게시물 ${list.length}개 · ${range}`;
  }

  function fillPostList() {
    const list = $("#postList");
    if (!list) return;
    const sorted = [...state.posts].sort((a, b) => {
      const da = parseIdDate(a.id);
      const db = parseIdDate(b.id);
      if (da && db) return da - db;
      return a.id.localeCompare(b.id);
    });
    if (!sorted.length) {
      list.innerHTML = `<li class="empty-hint" style="padding:12px">저장된 원고 없음</li>`;
      return;
    }
    list.innerHTML = sorted
      .map((p) => {
        const d = parseIdDate(p.id);
        const dow = d ? DOW[(d.getDay() + 6) % 7] : "—";
        const dateStr = d
          ? `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} (${dow})`
          : p.id;
        const sel = p.id === state.pasteSelectedId ? "is-selected" : "";
        const series = p.series
          ? `<span class="post-series-label">${escapeHtml(p.series)}</span>`
          : "";
        return `<li><button type="button" data-id="${escapeHtml(p.id)}" class="${sel}"><span class="paste-list__date">${escapeHtml(dateStr)}</span><span class="paste-list__series">${escapeHtml(coverTitleOf(p))}${series}</span></button></li>`;
      })
      .join("");
  }

  async function loadPostIntoEditor(id) {
    try {
      const res = await fetch(`/api/posts/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!res.ok) return toast(data.error || "불러오기 실패", "err");
      $("#jsonInput").value = JSON.stringify(data.post, null, 2);
      setCurrentPostId(id, { syncPaste: true });
      state.overwriteArmed = false;
      fillPostList();
      await autoValidate();
    } catch (e) {
      toast(String(e), "err");
    }
  }

  function clearPasteEditor() {
    $("#jsonInput").value = "";
    state.pasteSelectedId = null;
    state.overwriteArmed = false;
    setPasteSaveEnabled(false);
    $("#pasteErr").classList.remove("is-visible");
    $("#pasteErr").textContent = "";
    const se = $("#summaryErrors");
    if (se) {
      se.hidden = true;
      se.textContent = "";
    }
    $("#editor").classList.remove("is-invalid");
    state.errLines = new Set();
    syncLineNums();
    renderSummary([]);
    fillSummaryMeta([]);
    fillPostList();
  }

  async function autoValidate() {
    const raw = $("#jsonInput").value.trim();
    syncLineNums();
    const errBox = $("#summaryErrors");
    if (!raw) {
      $("#pasteErr").classList.remove("is-visible");
      $("#pasteErr").textContent = "";
      $("#editor").classList.remove("is-invalid");
      state.errLines = new Set();
      syncLineNums();
      renderSummary([]);
      fillSummaryMeta([]);
      if (errBox) {
        errBox.hidden = true;
        errBox.textContent = "";
      }
      setPasteSaveEnabled(false);
      showWrapWarnings([]);
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      $("#editor").classList.add("is-invalid");
      $("#pasteErr").textContent = "JSON 형식이 올바르지 않습니다.";
      $("#pasteErr").classList.add("is-visible");
      state.errLines = new Set([1]);
      syncLineNums();
      renderSummary([]);
      fillSummaryMeta([]);
      if (errBox) {
        errBox.hidden = false;
        errBox.textContent = "JSON 형식이 올바르지 않습니다.";
      }
      showWrapWarnings([]);
      setPasteSaveEnabled(false);
      return;
    }
    const res = await fetch("/api/posts/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed),
    });
    const data = await res.json();
    if (!data.ok) {
      const msgs = data.errors || [];
      $("#editor").classList.add("is-invalid");
      $("#pasteErr").textContent = msgs.join("\n");
      $("#pasteErr").classList.add("is-visible");
      state.errLines = findErrorLines(raw, msgs);
      syncLineNums();
      renderSummary([]);
      fillSummaryMeta([]);
      if (errBox) {
        errBox.hidden = false;
        errBox.textContent = msgs.join("\n");
      }
      showWrapWarnings([]);
      setPasteSaveEnabled(false);
      return;
    }
    $("#editor").classList.remove("is-invalid");
    $("#pasteErr").classList.remove("is-visible");
    state.errLines = new Set();
    syncLineNums();
    const list = Array.isArray(parsed) ? parsed : [parsed];
    renderSummary(list);
    fillSummaryMeta(list);
    if (errBox) {
      errBox.hidden = true;
      errBox.textContent = "";
    }
    showWrapWarnings(data.warnings || []);
    setPasteSaveEnabled(true);
  }

  function showWrapWarnings(warnings) {
    const box = $("#summaryWarnings");
    const btn = $("#btnApplyWrap");
    const list = Array.isArray(warnings) ? warnings.filter(Boolean) : [];
    if (box) {
      box.hidden = list.length === 0;
      box.textContent = list.join("\n");
    }
    if (btn) btn.hidden = list.length === 0;
  }

  async function applyMobileWrap() {
    const raw = $("#jsonInput").value.trim();
    if (!raw) return toast("먼저 원고를 붙여넣으세요", "warn");
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return toast("JSON 형식이 올바르지 않습니다.", "err");
    }
    try {
      const res = await fetch("/api/text/wrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: parsed }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        toast(data.error || "줄바꿈 정렬 실패", "err");
        return;
      }
      $("#jsonInput").value = JSON.stringify(data.data, null, 2);
      syncLineNums();
      await autoValidate();
      toast("모바일 줄바꿈을 적용했습니다.", "ok");
    } catch (e) {
      toast(String(e), "err");
    }
  }

  async function savePosts() {
    if (!state.pasteValid) return toast("오류를 먼저 고치세요.", "warn");
    const raw = $("#jsonInput").value.trim();
    if (!raw) return toast("먼저 원고를 붙여넣으세요", "warn");
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return toast("JSON 형식이 올바르지 않습니다.", "err");
    }
    const check = await fetch("/api/posts/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed),
    });
    const checkData = await check.json();
    let overwrite = state.overwriteArmed;
    if (checkData.existing?.length && !overwrite) {
      const ok = window.confirm(
        `같은 id가 있습니다 (${checkData.existing.join(", ")}). 덮어쓸까요?`,
      );
      if (!ok) return;
      overwrite = true;
    }
    const res = await fetch("/api/posts/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: parsed, overwrite }),
    });
    const data = await res.json();
    if (res.status === 409) {
      const ok = window.confirm(
        `${data.message || "같은 id가 있습니다. 덮어쓸까요?"}`,
      );
      if (!ok) return;
      return savePostsForced(parsed);
    }
    if (!data.ok) {
      toast((data.errors || [data.error || "저장 실패"]).join("\n"), "err");
      return;
    }
    await afterPasteSave(data.saved || []);
  }

  async function savePostsForced(parsed) {
    const res = await fetch("/api/posts/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: parsed, overwrite: true }),
    });
    const data = await res.json();
    if (!data.ok) {
      toast((data.errors || [data.error || "저장 실패"]).join("\n"), "err");
      return;
    }
    await afterPasteSave(data.saved || []);
  }

  async function afterPasteSave(savedIds) {
    const savedMap = loadMap(STORAGE_SAVED);
    const now = Date.now();
    for (const id of savedIds) savedMap[id] = now;
    saveMap(STORAGE_SAVED, savedMap);
    state.overwriteArmed = false;
    toast(`저장됨: ${savedIds.join(", ")}`, "ok");
    await refreshPosts();
    if (savedIds[0]) {
      setCurrentPostId(savedIds[0], { syncPaste: true });
      fillPostList();
    }
  }

  /* —— Background —— */
  function updateSliderFill(input) {
    if (!input) return;
    const min = Number(input.min);
    const max = Number(input.max);
    const val = Number(input.value);
    const span = max - min;
    const pct = span === 0 ? 0 : ((val - min) / span) * 100;
    input.style.setProperty("--fill", `${pct}%`);
  }

  function syncDropzone(post) {
    const empty = $("#dropEmpty");
    const thumb = $("#dropThumb");
    const metaRes = $("#bgMetaRes");
    const metaSize = $("#bgMetaSize");
    const metaLine = $("#bgMetaLine");
    let resText = "—";
    let sizeText = "—";
    if (post?.hasBg && (post.bgMeta || post.bgSrc)) {
      if (empty) empty.hidden = true;
      if (thumb) {
        thumb.hidden = false;
        if (post.bgMeta?.url) {
          thumb.src = `${post.bgMeta.url}?t=${Date.now()}`;
        } else {
          const name = (post.bgSrc || "").split("/").pop();
          thumb.src = `/backgrounds/${name}?t=${Date.now()}`;
        }
      }
      if (post.bgMeta) {
        resText =
          post.bgMeta.width && post.bgMeta.height
            ? `${post.bgMeta.width}×${post.bgMeta.height}`
            : "—";
        sizeText = formatBytes(post.bgMeta.bytes);
      }
    } else {
      if (empty) empty.hidden = false;
      if (thumb) {
        thumb.hidden = true;
        thumb.removeAttribute("src");
      }
    }
    if (metaRes) metaRes.textContent = resText;
    if (metaSize) metaSize.textContent = sizeText;
    if (metaLine) {
      metaLine.textContent =
        resText === "—" && sizeText === "—" ? "—" : `${resText}\n${sizeText}`;
    }
  }

  function fillBgSelect() {
    const list = $("#bgSelectList");
    const label = $("#bgSelectLabel");
    if (!state.posts.length) {
      label.textContent = "게시물 없음";
      list.innerHTML = "";
      renderBgPreviews(null);
      syncDropzone(null);
      state.bgSaved = null;
      state.bgSavedForId = null;
      setBgDirty(false);
      refreshBgHistory();
      return;
    }
    const preferred =
      (state.currentPostId &&
      state.posts.some((p) => p.id === state.currentPostId)
        ? state.currentPostId
        : null) || state.posts[0].id;
    if (!state.bgId || !state.posts.some((p) => p.id === state.bgId)) {
      state.bgId = preferred;
    }
    const cur = state.posts.find((p) => p.id === state.bgId);
    label.textContent = cur.id + (cur.hasBg ? " · 배경있음" : "");
    list.innerHTML = state.posts
      .map(
        (p) =>
          `<li><button type="button" role="option" data-id="${p.id}" class="${p.id === state.bgId ? "is-selected" : ""}">${p.id}${p.hasBg ? " · 배경있음" : ""}</button></li>`,
      )
      .join("");
    const keepLocal =
      state.bgDirty && state.bgSavedForId === state.bgId && state.bgSaved;
    if (!keepLocal) {
      snapshotBgFromPost(cur);
      setBgDirty(false);
    }
    syncBgControls();
    syncDropzone(cur);
    renderBgPreviews(cur);
    refreshBgHistory();
  }

  function snapshotBgFromPost(post) {
    state.coverStrength = post?.coverStrength ?? 0.55;
    state.slideStrength = post?.slideStrength ?? 0.2;
    state.filter = normalizeFilter(post?.filter);
    state.typo = normalizeTypo(post?.typo ?? null, state.defaultTypo);
    state.bgSavedForId = post?.id || null;
    state.bgSaved = {
      coverStrength: state.coverStrength,
      slideStrength: state.slideStrength,
      filter: { ...state.filter },
      typo: { ...state.typo },
    };
  }

  function syncBgControls() {
    const cover = $("#coverStrength");
    const slide = $("#slideStrength");
    if (cover) cover.value = state.coverStrength;
    if (slide) slide.value = state.slideStrength;
    updateSliderFill(cover);
    updateSliderFill(slide);
    const coverVal = $("#coverVal");
    const slideVal = $("#slideVal");
    if (coverVal) coverVal.textContent = Number(state.coverStrength).toFixed(2);
    if (slideVal) slideVal.textContent = Number(state.slideStrength).toFixed(2);
    syncFilterControls();
    syncTypoControls();
  }

  function syncTypoControls() {
    state.typo = normalizeTypo(state.typo, state.defaultTypo);
    const t = state.typo;
    const sel = $("#typoFontSelect");
    if (sel) sel.value = t.fontFamily;
    $$("[data-typo-title-w]").forEach((btn) => {
      btn.classList.toggle("is-on", Number(btn.dataset.typoTitleW) === t.titleWeight);
    });
    $$("[data-typo-body-w]").forEach((btn) => {
      btn.classList.toggle("is-on", Number(btn.dataset.typoBodyW) === t.bodyWeight);
    });
    const setRange = (id, valId, value, fmt) => {
      const range = $(`#${id}`);
      const label = $(`#${valId}`);
      if (!range) return;
      range.value = value;
      updateSliderFill(range);
      if (!label) return;
      if (fmt === "em") label.textContent = `${Number(value).toFixed(2)}em`;
      else if (fmt === "pct100") label.textContent = `${Math.round(Number(value) * 100)}%`;
      else label.textContent = Number(value).toFixed(2);
    };
    setRange("typoTitleScale", "typoTitleScaleVal", t.titleSizeScale, "pct100");
    setRange("typoBodyScale", "typoBodyScaleVal", t.bodySizeScale, "pct100");
    setRange("typoSubScale", "typoSubScaleVal", t.subSizeScale, "pct100");
    setRange("typoTitleLh", "typoTitleLhVal", t.titleLineHeight, "fixed2");
    setRange("typoBodyLh", "typoBodyLhVal", t.bodyLineHeight, "fixed2");
    setRange("typoTracking", "typoTrackingVal", t.letterSpacing, "em");
    scheduleLivePreview();
  }

  function fitPreviewIframe(iframe, width, height) {
    if (!iframe || !iframe.parentElement) return;
    iframe.dataset.w = String(width);
    iframe.dataset.h = String(height);
    const host = iframe.parentElement;
    const hostH = host.clientHeight || 480;
    const hostW = host.clientWidth || Math.round(hostH * (width / height));
    const scale = Math.min(hostW / width, hostH / height);
    iframe.style.width = `${width}px`;
    iframe.style.height = `${height}px`;
    iframe.style.transform = `scale(${scale})`;
  }

  async function fetchCardHtml(slideIndex, mode) {
    if (!state.bgId) return null;
    const res = await fetch(`/api/preview/${encodeURIComponent(state.bgId)}/card`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slideIndex,
        mode,
        typo: state.typo,
        filter: state.filter,
        coverStrength: state.coverStrength,
        slideStrength: state.slideStrength,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "미리보기 실패");
    return data;
  }

  function previewModeForFormat(format) {
    if (format === "vertical") return "vertical";
    if (format === "square") return "square";
    return "feed";
  }

  function ensureStageSlots(count) {
    const host = $("#bgStageCards");
    if (!host) return [];
    while (host.children.length < count) {
      const i = host.children.length;
      const slot = document.createElement("div");
      slot.className = "bg-stage-slot";
      slot.dataset.slot = String(i);
      slot.innerHTML = `
        <div class="bg-stage-frame" data-card-host="${i === 0 ? "cover" : "body"}">
          <iframe class="bg-stage-iframe" title="미리보기 ${i + 1}" sandbox="allow-same-origin"></iframe>
          <span class="bg-stage-safe" aria-hidden="true"></span>
        </div>
        <p class="bg-stage-cap">${i === 0 ? "표지" : `${i + 1}장`}</p>`;
      host.appendChild(slot);
    }
    while (host.children.length > count) {
      host.removeChild(host.lastElementChild);
    }
    return [...host.children];
  }

  async function mountCardToSlot(slot, slideIndex, mode) {
    const data = await fetchCardHtml(slideIndex, mode);
    if (!data || !slot) return data;
    const iframe = slot.querySelector("iframe");
    const cap = slot.querySelector(".bg-stage-cap");
    if (iframe) {
      iframe.srcdoc = data.html;
      fitPreviewIframe(iframe, data.width, data.height);
    }
    if (cap) {
      cap.textContent =
        slideIndex === 0 ? "표지" : `${slideIndex + 1}장`;
    }
    return data;
  }

  async function refreshLivePreview() {
    if (!state.bgId || state.tab !== "bg") return;
    const format = state.previewFormat || "feed";
    const viewMode = state.previewViewMode || "all";
    const mode = previewModeForFormat(format);
    const studio = $("#bgDropTarget");
    if (studio) {
      studio.dataset.format = format;
      studio.dataset.viewMode = viewMode;
      studio.classList.toggle("is-show-safe", Boolean(state.showSafe));
    }
    $$(".bg-format-tab").forEach((btn) => {
      btn.classList.toggle("is-on", btn.dataset.previewFormat === format);
    });
    $$(".bg-view-tab").forEach((btn) => {
      btn.classList.toggle("is-on", btn.dataset.viewMode === viewMode);
    });

    const nav = $("#bgStageNav");
    try {
      if (viewMode === "all") {
        if (nav) nav.hidden = true;
        const first = await fetchCardHtml(0, mode);
        const total = first?.slideCount || 0;
        state.slideCount = total;
        const slots = ensureStageSlots(Math.max(1, total));
        const jobs = slots.map((slot, i) =>
          i === 0
            ? (async () => {
                const iframe = slot.querySelector("iframe");
                if (iframe && first) {
                  iframe.srcdoc = first.html;
                  fitPreviewIframe(iframe, first.width, first.height);
                }
                const cap = slot.querySelector(".bg-stage-cap");
                if (cap) cap.textContent = "표지";
              })()
            : mountCardToSlot(slot, i, mode),
        );
        await Promise.all(jobs);
      } else {
        if (nav) nav.hidden = false;
        const first = await fetchCardHtml(0, mode);
        state.slideCount = first?.slideCount || state.slideCount;
        const maxIdx = Math.max(0, (state.slideCount || 1) - 1);
        if (format === "feed") {
          state.bodySlideIndex = Math.min(
            Math.max(1, state.bodySlideIndex),
            Math.max(1, maxIdx),
          );
          const slots = ensureStageSlots(2);
          await Promise.all([
            (async () => {
              const iframe = slots[0]?.querySelector("iframe");
              if (iframe && first) {
                iframe.srcdoc = first.html;
                fitPreviewIframe(iframe, first.width, first.height);
              }
              const cap = slots[0]?.querySelector(".bg-stage-cap");
              if (cap) cap.textContent = "표지";
            })(),
            mountCardToSlot(slots[1], state.bodySlideIndex, mode),
          ]);
        } else {
          state.bodySlideIndex = Math.min(
            Math.max(0, state.bodySlideIndex),
            maxIdx,
          );
          const slots = ensureStageSlots(1);
          await mountCardToSlot(slots[0], state.bodySlideIndex, mode);
        }
        const label = $("#slideNavLabel");
        if (label) {
          label.textContent = `${state.bodySlideIndex + 1} / ${state.slideCount || "—"}`;
        }
      }
    } catch (e) {
      console.warn(e);
    }
  }

  function scheduleLivePreview() {
    clearTimeout(state.previewTimer);
    state.previewTimer = setTimeout(() => {
      void refreshLivePreview();
    }, 180);
  }

  function applyPreviewTypo() {
    scheduleLivePreview();
  }

  function fillPreviewCopy() {
    /* 실측 iframe 미리보기로 대체 */
  }

  function syncFilterControls() {
    const f = state.filter;
    $("#fltGrayscale").checked = f.grayscale;
    $("#fltGrayAmount").value = f.grayAmount;
    $("#fltBrightness").value = f.brightness;
    $("#fltContrast").value = f.contrast;
    $("#fltOverlay").value = f.overlay;
    $("#fltGrayAmountVal").textContent = `${Math.round(f.grayAmount)}%`;
    $("#fltBrightnessVal").textContent = formatSigned(f.brightness);
    $("#fltContrastVal").textContent = formatSigned(f.contrast);
    $("#fltOverlayVal").textContent = `${Math.round(f.overlay)}%`;
    $("#fltGrayAmountWrap").classList.toggle("is-disabled", !f.grayscale);
    $("#fltGrayAmount").disabled = !f.grayscale;
    updateSliderFill($("#fltGrayAmount"));
    updateSliderFill($("#fltBrightness"));
    updateSliderFill($("#fltContrast"));
    updateSliderFill($("#fltOverlay"));
  }

  function setBgDirty(on) {
    state.bgDirty = Boolean(on);
    const dirty = $("#bgDirtyBadge");
    const saved = $("#bgSavedBadge");
    if (dirty) dirty.hidden = !state.bgDirty;
    if (saved && state.bgDirty) saved.hidden = true;
  }

  function flashBgSaved() {
    const dirty = $("#bgDirtyBadge");
    const saved = $("#bgSavedBadge");
    if (dirty) dirty.hidden = true;
    if (saved) {
      saved.hidden = false;
      clearTimeout(flashBgSaved._t);
      flashBgSaved._t = setTimeout(() => {
        saved.hidden = true;
      }, 1500);
    }
  }

  function markBgDirty() {
    if (!state.bgSaved) return setBgDirty(true);
    const same =
      state.coverStrength === state.bgSaved.coverStrength &&
      state.slideStrength === state.bgSaved.slideStrength &&
      state.filter.grayscale === state.bgSaved.filter.grayscale &&
      state.filter.grayAmount === state.bgSaved.filter.grayAmount &&
      state.filter.brightness === state.bgSaved.filter.brightness &&
      state.filter.contrast === state.bgSaved.filter.contrast &&
      state.filter.overlay === state.bgSaved.filter.overlay &&
      typoEqual(state.typo, state.bgSaved.typo);
    setBgDirty(!same);
  }

  function revertBgSettings(toastMsg = true) {
    if (!state.bgSaved) return;
    state.coverStrength = state.bgSaved.coverStrength;
    state.slideStrength = state.bgSaved.slideStrength;
    state.filter = { ...state.bgSaved.filter };
    state.typo = normalizeTypo(state.bgSaved.typo, state.defaultTypo);
    syncBgControls();
    applyPreviewFilters();
    setBgDirty(false);
    if (toastMsg) toast("되돌렸습니다.", "ok");
  }

  async function applyBgSettings() {
    if (!state.bgId) {
      toast("게시물을 선택하세요.", "warn");
      return false;
    }
    const post = state.posts.find((p) => p.id === state.bgId);
    const payload = { typo: state.typo };
    if (post?.hasBg) {
      payload.coverStrength = state.coverStrength;
      payload.slideStrength = state.slideStrength;
      payload.filter = state.filter;
    }
    try {
      const res = await fetch(
        `/api/bg/${encodeURIComponent(state.bgId)}/settings`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "저장 실패", "err");
        return false;
      }
      if (data.coverStrength != null) state.coverStrength = data.coverStrength;
      if (data.slideStrength != null) state.slideStrength = data.slideStrength;
      if (data.filter) state.filter = normalizeFilter(data.filter);
      state.typo = normalizeTypo(data.typo || state.typo, state.defaultTypo);
      state.bgSavedForId = state.bgId;
      state.bgSaved = {
        coverStrength: state.coverStrength,
        slideStrength: state.slideStrength,
        filter: { ...state.filter },
        typo: { ...state.typo },
      };
      if (post) {
        post.coverStrength = state.coverStrength;
        post.slideStrength = state.slideStrength;
        post.filter = { ...state.filter };
        post.typo = { ...state.typo };
      }
      syncTypoControls();
      setBgDirty(false);
      flashBgSaved();
      return true;
    } catch (e) {
      toast(String(e), "err");
      return false;
    }
  }

  async function saveTypoAsDefault() {
    try {
      const res = await fetch("/api/brand/defaultTypo", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state.typo),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "기본값 저장 실패", "err");
        return;
      }
      state.defaultTypo = normalizeTypo(data.defaultTypo || state.typo);
      toast("전체 기본 글씨 설정을 저장했습니다.", "ok");
    } catch (e) {
      toast(String(e), "err");
    }
  }

  function formatSigned(n) {
    const v = Number(n);
    return v > 0 ? `+${v}` : String(v);
  }

  function applyPreviewFilters() {
    scheduleLivePreview();
  }

  function renderBgPreviews(post) {
    if (post?.slideCount) state.slideCount = post.slideCount;
    if (state.bodySlideIndex < 1) state.bodySlideIndex = 1;
    scheduleLivePreview();
  }

  function applySafeVisibility() {
    /* 실측 미리보기에서는 안전영역 오버레이 미사용 */
  }


  async function setFocus(kind, x, y) {
    if (!state.bgId) return;
    const post = state.posts.find((p) => p.id === state.bgId);
    if (!post?.hasBg) return toast("먼저 배경을 업로드하세요.", "warn");
    try {
      const res = await fetch(
        `/api/bg/${encodeURIComponent(state.bgId)}/focus`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ x, y }),
        },
      );
      const data = await res.json();
      if (!res.ok) return toast(data.error || "초점 저장 실패", "err");
      if (data.warning) toast(data.warning, "warn");
      if (data.previews) {
        post.previews = data.previews;
        post.focus = data.focus;
        renderBgPreviews(post);
      }
      void kind;
    } catch (e) {
      toast(String(e), "err");
    }
  }

  async function uploadBg(file, { confirm } = {}) {
    if (!state.bgId) return toast("게시물을 선택하세요.", "err");
    const fd = new FormData();
    fd.append("file", file);
    toast("업로드 중…");
    const q = confirm ? "?confirm=1" : "";
    const res = await fetch(
      `/api/bg/${encodeURIComponent(state.bgId)}${q}`,
      {
        method: "POST",
        body: fd,
      },
    );
    const data = await res.json();
    if (res.status === 409 && data.needsConfirm) {
      const ok = window.confirm(data.message || "배경을 바꿀까요?");
      if (!ok) return;
      return uploadBg(file, { confirm: true });
    }
    if (!res.ok) return toast(data.error || "실패", "err");
    if (data.warning) toast(data.warning, "warn");
    else toast(`저장: ${data.src}`, "ok");
    await refreshPosts();
    await refreshBgHistory();
  }

  async function refreshBgHistory() {
    const btn = $("#btnRestoreBg");
    if (!btn) return;
    const id = state.bgId || state.currentPostId;
    if (!id) {
      btn.hidden = true;
      btn.dataset.latest = "";
      return;
    }
    try {
      const res = await fetch(`/api/bg/${encodeURIComponent(id)}/history`);
      const data = await res.json();
      const files = data.files || [];
      btn.hidden = !files.length;
      btn.dataset.latest = files[0]?.name || "";
    } catch {
      btn.hidden = true;
      btn.dataset.latest = "";
    }
  }

  /* —— Build —— */
  function fillBuildTable() {
    if (state.building) return;
    const tbody = $("#buildRows");
    if (!state.posts.length) {
      tbody.innerHTML = `<tr><td colspan="5"><p class="empty-hint">먼저 원고를 붙여넣으세요</p></td></tr>`;
      return;
    }
    const builds = loadMap(STORAGE_BUILD);
    tbody.innerHTML = state.posts
      .map((p) => {
        const d = parseIdDate(p.id);
        const dow = d ? DOW[(d.getDay() + 6) % 7] : "—";
        const dateStr = d ? `${formatYMD(d)} (${dow})` : p.id;
        const st = postStatus(p);
        const checked =
          st.key === "dirty" || p.id === state.currentPostId ? "checked" : "";
        const rowCls = st.key === "fail" ? "is-fail" : "";
        const badgeCls =
          st.key === "built"
            ? "badge--built"
            : st.key === "dirty"
              ? "badge--dirty"
              : st.key === "fail"
                ? "badge--fail"
                : "";
        const series = p.series
          ? `<span class="post-series-label">${escapeHtml(p.series)}</span>`
          : "";
        return `<tr class="${rowCls}" data-id="${p.id}">
          <td>
            <label class="chk">
              <input type="checkbox" value="${p.id}" ${checked} />
              <span class="chk__box" aria-hidden="true"></span>
            </label>
          </td>
          <td>${escapeHtml(dateStr)}</td>
          <td>${escapeHtml(coverTitleOf(p))}${series}</td>
          <td>${formatBuildTime(builds[p.id])}</td>
          <td><span class="badge ${badgeCls}">${escapeHtml(st.label)}</span></td>
        </tr>`;
      })
      .join("");
    $$("#buildRows tr[data-id]").forEach((tr) => {
      tr.addEventListener("click", (e) => {
        if (e.target.closest("input, label.chk")) return;
        setCurrentPostId(tr.dataset.id);
      });
    });
    syncChkAll();
  }

  function syncChkAll() {
    const boxes = $$("#buildRows input[type=checkbox]");
    const all = boxes.length && boxes.every((b) => b.checked);
    $("#chkAll").checked = all;
  }

  function inferPhase(text) {
    if (/reels|shorts|ffmpeg|video|영상/i.test(text)) return "영상";
    if (/channels|upload|folder|threads|facebook|checklist|채널/i.test(text))
      return "채널 폴더";
    if (/feed|vertical|png|렌더|slide|잘림/i.test(text)) return "카드 렌더";
    return "카드 렌더";
  }

  function ensureProgress(id) {
    let el = $(`#prog-${CSS.escape(id)}`);
    if (el) return el;
    el = document.createElement("div");
    el.className = "progress-item";
    el.id = `prog-${id}`;
    el.innerHTML = `<div class="progress-item__top"><strong>${escapeHtml(id)}</strong><span class="progress-item__phase">대기</span></div><div class="progress-bar"><span></span></div>`;
    $("#buildProgress").appendChild(el);
    return el;
  }

  function setProgress(id, pct, phase) {
    const el = ensureProgress(id);
    el.querySelector(".progress-item__phase").textContent = phase;
    el.querySelector(".progress-bar > span").style.width = `${pct}%`;
  }

  function startBuild(ids) {
    if (!ids.length) return toast("게시물을 선택하세요.", "warn");
    const buildIds = [...ids];
    state.building = true;
    setTab("build");
    $("#buildLog").textContent = "";
    $("#buildProgress").innerHTML = "";
    $("#buildProgress").classList.add("is-visible");
    $("#btnBuild").disabled = true;
    const fails = loadMap(STORAGE_FAIL);
    buildIds.forEach((id) => {
      delete fails[id];
      setProgress(id, 5, "카드 렌더");
    });
    saveMap(STORAGE_FAIL, fails);

    const es = new EventSource(
      `/api/build/stream?ids=${buildIds.map(encodeURIComponent).join(",")}`,
    );
    const appendLog = (html) => {
      const pre = $("#buildLog");
      pre.insertAdjacentHTML("beforeend", html);
      pre.scrollTop = pre.scrollHeight;
    };

    es.addEventListener("start", (e) => {
      const d = JSON.parse(e.data);
      appendLog(
        `\n▶ 빌드 시작: ${escapeHtml(d.id)} (${escapeHtml(postDateLabel(d.id))})\n`,
      );
      setProgress(d.id, 10, "카드 렌더");
    });
    es.addEventListener("log", (e) => {
      const d = JSON.parse(e.data);
      const phase = inferPhase(d.text);
      const pct = phase === "카드 렌더" ? 40 : phase === "영상" ? 75 : 90;
      setProgress(d.id, pct, phase);
      const clip = /잘림/.test(d.text) && !/잘림 검사 통과/.test(d.text);
      appendLog(
        `<span class="${clip ? "clip" : ""}">${escapeHtml(d.text)}</span>`,
      );
      if (clip) {
        const failMap = loadMap(STORAGE_FAIL);
        const short =
          d.text.match(/\d+장[^\n]{0,40}/)?.[0] ||
          d.text.trim().slice(0, 40);
        failMap[d.id] = short.replace(/^✓\s*/, "");
        saveMap(STORAGE_FAIL, failMap);
        const row = $(`#buildRows tr[data-id="${CSS.escape(d.id)}"]`);
        if (row) {
          row.classList.add("is-fail");
          const badge = row.querySelector(".badge");
          badge.className = "badge badge--fail";
          badge.textContent = failMap[d.id];
        }
      }
    });
    es.addEventListener("clip", (e) => {
      const d = JSON.parse(e.data);
      appendLog(`<span class="clip">${escapeHtml(d.text)}</span>`);
    });
    es.addEventListener("done", (e) => {
      const d = JSON.parse(e.data);
      appendLog(`\n── 완료 ${escapeHtml(d.id)} (code ${d.code}) ──\n`);
      setProgress(d.id, 100, d.code === 0 ? "완료" : "실패");
      if (d.code === 0) {
        const builds = loadMap(STORAGE_BUILD);
        builds[d.id] = Date.now();
        saveMap(STORAGE_BUILD, builds);
        const failMap = loadMap(STORAGE_FAIL);
        delete failMap[d.id];
        saveMap(STORAGE_FAIL, failMap);
      } else {
        const failMap = loadMap(STORAGE_FAIL);
        if (!failMap[d.id]) failMap[d.id] = "빌드 실패";
        saveMap(STORAGE_FAIL, failMap);
      }
    });
    es.addEventListener("finished", async () => {
      es.close();
      state.building = false;
      $("#btnBuild").disabled = false;
      toast("빌드 완료", "ok");
      const goResult = state.goToResultAfterBuild;
      const resultId = goResult ? buildIds[0] : null;
      state.goToResultAfterBuild = false;
      await refreshPosts();
      if (goResult && resultId) {
        setCurrentPostId(resultId);
        state.overview = false;
        $("#chkOverview").checked = false;
        await setTab("result");
        await loadResult(resultId);
      }
    });
    es.onerror = () => {
      /* stream end */
    };
  }

  /* —— Result —— */
  function fillWeekBar() {
    const cells = $("#weekCells");
    if (!state.weekAnchor) {
      const d = state.posts[0] ? parseIdDate(state.posts[0].id) : new Date();
      state.weekAnchor = startOfWeek(d || new Date());
    }
    if (state.tab === "result") ensureResultWeekHasPosts();
    const label = $("#weekLabel");
    if (label) label.textContent = weekLabel(state.weekAnchor);
    const byDate = {};
    for (const p of state.posts) {
      const d = parseIdDate(p.id);
      if (!d) continue;
      byDate[formatYMD(d)] = p;
    }
    const html = [];
    let firstId = null;
    for (let i = 0; i < 7; i++) {
      const day = new Date(state.weekAnchor);
      day.setDate(day.getDate() + i);
      const key = formatYMD(day);
      const p = byDate[key];
      if (!p) {
        html.push(`<button type="button" class="week-cell is-empty" disabled>
          <span class="week-cell__dow">${DOW[i]}</span>
          <span class="week-cell__date">${day.getDate()}</span>
          <span class="week-cell__series">—</span>
        </button>`);
        continue;
      }
      if (!firstId) firstId = p.id;
      const done = isPlatformDone(p.status, state.platform);
      const active = state.resultDayId === p.id ? "is-active" : "";
      const series = p.series
        ? `<span class="post-series-label">${escapeHtml(p.series)}</span>`
        : "";
      html.push(`<button type="button" class="week-cell ${active}" data-id="${p.id}">
        <span class="week-cell__dow">${DOW[i]}</span>
        <span class="week-cell__date">${day.getDate()}</span>
        <span class="week-cell__series">${escapeHtml(coverTitleOf(p))}${series}</span>
        ${done ? '<span class="week-cell__dot" title="업로드 완료"></span>' : ""}
      </button>`);
    }
    cells.innerHTML = html.join("");
    $$(".week-cell[data-id]", cells).forEach((btn) => {
      btn.addEventListener("click", () => {
        setCurrentPostId(btn.dataset.id);
        state.overview = false;
        $("#chkOverview").checked = false;
        loadResult(btn.dataset.id);
      });
    });
    if (state.tab === "result" && !state.overview && !state.resultDayId) {
      const weekPosts = postsThisWeek();
      const pick =
        state.currentPostId &&
        weekPosts.some((p) => p.id === state.currentPostId)
          ? state.currentPostId
          : firstId;
      if (pick) loadResult(pick);
    }
  }

  function renderKitEmpty() {
    $("#kitBody").innerHTML = `<p class="empty-hint">요일을 선택하세요</p>`;
    syncOriginalZip(null, false);
  }

  function syncOriginalZip(id, ready) {
    const a = $("#btnOriginalZip");
    if (!a) return;
    if (!id || !ready) {
      a.hidden = true;
      a.removeAttribute("href");
      return;
    }
    a.hidden = false;
    a.href = `/api/zip-original/${encodeURIComponent(id)}`;
    a.setAttribute("download", `${id}_original.zip`);
  }

  async function loadResult(id) {
    state.resultDayId = id;
    fillWeekBar();
    const post = state.posts.find((p) => p.id === id);
    if (post && (!post.built || post.needsRebuild)) {
      state.resultData = { id, series: post.series };
      renderKit(state.resultData);
      syncOriginalZip(id, false);
      return;
    }
    const res = await fetch(`/api/result/${encodeURIComponent(id)}`);
    const data = await res.json();
    if (!res.ok) {
      if (post && !post.built) {
        state.resultData = { id, series: post.series };
        renderKit(state.resultData);
        syncOriginalZip(id, false);
        return;
      }
      toast(data.error || "결과 없음", "err");
      renderKitEmpty();
      return;
    }
    state.resultData = data;
    if (post) post.status = data.status || post.status;
    renderKit(data);
    syncOriginalZip(id, true);
  }

  function hashTagsLine(tags) {
    const list = Array.isArray(tags) ? tags : [];
    return list
      .slice(0, 5)
      .map((t) => (String(t).startsWith("#") ? t : `#${t}`))
      .join(" ");
  }

  function copyBlockHtml(label, text, opts = {}) {
    const id = "c" + Math.random().toString(36).slice(2, 9);
    const value = text || "";
    let countHtml = "";
    let over = false;
    if (opts.maxChars != null) {
      const n = [...value].length;
      over = n > opts.maxChars;
      countHtml = `<span class="copy-block__count${over ? " is-over" : ""}">${n}/${opts.maxChars}</span>`;
    } else if (opts.maxBytes != null) {
      const n = utf8Bytes(value);
      over = n > opts.maxBytes;
      countHtml = `<span class="copy-block__count${over ? " is-over" : ""}">${n}/${opts.maxBytes}B</span>`;
    }
    return `<div class="copy-block copy-block--mobile${over ? " is-over" : ""}">
      <div class="copy-block__head">
        <span class="copy-block__label">${escapeHtml(label)}</span>
        ${countHtml}
        <button type="button" class="btn btn--ghost" data-copy="${id}">복사</button>
      </div>
      <pre id="${id}">${escapeHtml(value)}</pre>
    </div>`;
  }

  function masterReelHtml(data) {
    if (!data.reels) {
      return `<p class="empty-hint">마스터 영상 없음 — 빌드하면 1080×1920, 약 19초, 무음 영상 1개가 만들어집니다.</p>`;
    }
    const src = `${data.reels}?t=${Date.now()}`;
    const file = `${data.id || "reels"}_reels.mp4`;
    return `<div class="master-reel">
      <video class="media media--reel" controls preload="metadata" src="${escapeHtml(src)}"></video>
      <a class="btn btn--primary" href="${escapeHtml(data.reels)}" download="${escapeHtml(file)}">마스터 영상 다운로드</a>
      <p class="kit-hint">피드 카드와 다른 큰글씨 릴스 · 1080×1920 · 무음. 쇼츠·틱톡은 같은 파일을 사용합니다.</p>
    </div>`;
  }

  function galleryHtml(urls, square = false) {
    const list = (urls || []).slice(0, 6);
    if (!list.length) return `<p class="empty-hint">이미지 없음</p>`;
    return `<div class="gallery${square ? " gallery--square" : ""}">${list
      .map(
        (u, i) =>
          `<button type="button" data-gallery-src="${u}" data-gallery-index="${i}"><img src="${u}?t=${Date.now()}" alt="" /></button>`,
      )
      .join("")}</div>`;
  }

  function bindKitActions(root) {
    $$("[data-build-now]", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.buildNow;
        if (id) startBuild([id]);
      });
    });
    $$("[data-gallery-src]", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        const gallery = btn.closest(".gallery");
        const urls = $$("[data-gallery-src]", gallery).map(
          (el) => el.dataset.gallerySrc,
        );
        const idx = Number(btn.dataset.galleryIndex) || 0;
        openLightbox(urls, idx);
      });
    });
    $$("[data-copy]", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        const pre = document.getElementById(btn.dataset.copy);
        if (!pre) return;
        navigator.clipboard.writeText(pre.textContent).then(() => {
          const prev = btn.textContent;
          btn.textContent = "복사됨";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        });
      });
    });
    $$("[data-copy-combo]", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        const caption = document.getElementById(btn.dataset.caption);
        const tags = document.getElementById(btn.dataset.tags);
        const text = `${caption?.textContent || ""}\n\n${tags?.textContent || ""}`.trim();
        navigator.clipboard.writeText(text).then(() => {
          const prev = btn.textContent;
          btn.textContent = "복사됨";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1500);
        });
      });
    });
    const up = root.querySelector("[data-upload]");
    if (up) {
      up.addEventListener("change", async () => {
        const id = up.dataset.upload;
        const key = up.dataset.key;
        const on = up.checked;
        try {
          const res = await fetch(`/api/status/${encodeURIComponent(id)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ [key]: on }),
          });
          const data = await res.json();
          if (!res.ok) {
            up.checked = !on;
            return toast(data.error || "상태 저장 실패", "err");
          }
          const post = state.posts.find((p) => p.id === id);
          if (post) post.status = data.status;
          if (state.resultData && state.resultData.id === id) {
            state.resultData.status = data.status;
          }
          fillWeekBar();
          if (state.tab === "home") renderHome();
          toast(on ? "업로드 완료로 표시" : "업로드 완료 해제", "ok");
        } catch (e) {
          up.checked = !on;
          toast(String(e), "err");
        }
      });
    }
  }

  function kitHead(data, platformKey) {
    const done = isPlatformDone(data.status, platformKey);
    const pl = PLATFORMS.find((p) => p.key === platformKey);
    const badge = pl?.badge
      ? `<p class="kit-badge" role="note">${escapeHtml(pl.badge)}</p>`
      : "";
    return `<div class="kit-head">
      <div>
        <h2>${escapeHtml(data.series || data.id)}</h2>
        <p>${escapeHtml(data.id)} · ${escapeHtml(pl?.label || platformKey)}</p>
        ${badge}
      </div>
      <div class="kit-head__actions">
        <a class="btn btn--primary btn--compact" href="/api/zip-original/${encodeURIComponent(data.id)}" download="${escapeHtml(data.id)}_original.zip">고화질 원본 ZIP 다운로드 (화질 손실 없음)</a>
        <label class="chk">
          <input type="checkbox" data-upload="${escapeHtml(data.id)}" data-key="${platformKey}" ${done ? "checked" : ""} />
          <span class="chk__box" aria-hidden="true"></span>
          <span>업로드 완료</span>
        </label>
      </div>
    </div>`;
  }

  function renderPlatformKit(data, platform, { omitHead = false } = {}) {
    const t = data.texts || {};
    let body = "";
    if (platform === "instagram") {
      const captionId = "cap" + Math.random().toString(36).slice(2, 8);
      const tagsId = "tag" + Math.random().toString(36).slice(2, 8);
      const tags = hashTagsLine(t.instagramHashtags);
      const tagCount = Array.isArray(t.instagramHashtags)
        ? t.instagramHashtags.length
        : 0;
      const tagsOver = tagCount > 5;
      body =
        galleryHtml(data.images) +
        `<div class="copy-block copy-block--mobile" id="${captionId}-wrap">
          <div class="copy-block__head">
            <span class="copy-block__label">캡션</span>
            <button type="button" class="btn btn--ghost" data-copy="${captionId}">복사</button>
          </div>
          <pre id="${captionId}">${escapeHtml(t.instagramCaption || "")}</pre>
        </div>
        <div class="copy-block${tagsOver ? " is-over" : ""}">
          <div class="copy-block__head">
            <span class="copy-block__label">해시태그</span>
            <span class="copy-block__count${tagsOver ? " is-over" : ""}">${tagCount}/5</span>
            <button type="button" class="btn btn--ghost" data-copy="${tagsId}">복사</button>
          </div>
          <pre id="${tagsId}">${escapeHtml(tags)}</pre>
        </div>
        ${copyBlockHtml("대체 텍스트 (alt)", t.instagramAlt || "")}
        <div class="btn-row btn-row--flush">
          <button type="button" class="btn btn--primary" data-copy-combo data-caption="${captionId}" data-tags="${tagsId}">캡션+해시태그 한 번에 복사</button>
        </div>
        <p class="kit-hint">해시태그는 최대 5개까지 권장합니다.</p>`;
    } else if (platform === "reels") {
      const tags = hashTagsLine(t.reelsHashtags);
      const tagCount = Array.isArray(t.reelsHashtags)
        ? t.reelsHashtags.length
        : 0;
      body =
        masterReelHtml(data) +
        (data.reelsCover
          ? `<p class="kit-hint">커버 이미지: 피드 1장과 동일</p>${galleryHtml([data.reelsCover])}`
          : `<p class="kit-hint">커버 이미지 없음</p>`) +
        copyBlockHtml("캡션", t.reelsCaption || "") +
        `<div class="copy-block${tagCount > 5 ? " is-over" : ""}">
          <div class="copy-block__head">
            <span class="copy-block__label">해시태그</span>
            <span class="copy-block__count${tagCount > 5 ? " is-over" : ""}">${tagCount}/5</span>
            <button type="button" class="btn btn--ghost" data-copy="reels-tags-${data.id}">복사</button>
          </div>
          <pre id="reels-tags-${data.id}">${escapeHtml(tags)}</pre>
        </div>
        <p class="kit-hint">해시태그는 최대 5개까지 권장합니다.</p>`;
    } else if (platform === "threads") {
      const posts = t.threads || [];
      const p1 = posts.find((x) => x.index === 1)?.text || posts[0]?.text || "";
      const p2 = posts.find((x) => x.index === 2)?.text || posts[1]?.text || "";
      const p3 = posts.find((x) => x.index === 3)?.text || posts[2]?.text || "";
      body =
        (data.threadsCover
          ? galleryHtml([data.threadsCover])
          : `<p class="empty-hint">커버 없음</p>`) +
        copyBlockHtml("post1", p1, { maxChars: 500 }) +
        copyBlockHtml("topic", t.threadsTopic || "", { maxChars: 50 }) +
        copyBlockHtml("reply2", p2) +
        copyBlockHtml("reply3", p3) +
        `<p class="kit-hint">첫 글 500자 · 토픽 50자 제한을 확인하세요.</p>`;
    } else if (platform === "facebook") {
      body =
        galleryHtml(data.fbImages?.length ? data.fbImages : data.images) +
        copyBlockHtml("게시글", t.facebook || "") +
        (data.reels
          ? `<video class="media" controls src="${data.reels}"></video>`
          : `<p class="empty-hint">릴스 영상 없음</p>`) +
        copyBlockHtml("릴스 캡션", t.facebookReelsCaption || "");
    } else if (platform === "shorts") {
      const tags = hashTagsLine(t.youtubeHashtags);
      const desc = t.shortsDescription || "";
      const descWithTags = tags ? `${desc}\n\n${tags}`.trim() : desc;
      body =
        (data.shorts
          ? `<video class="media" controls src="${data.shorts}"></video>`
          : `<p class="empty-hint">영상 없음</p>`) +
        copyBlockHtml("제목", t.shortsTitle || "", { maxChars: 100 }) +
        copyBlockHtml("설명", descWithTags, { maxBytes: 5000 }) +
        `<p class="kit-hint">해시태그는 설명 끝에 포함됩니다. 설명은 UTF-8 바이트 기준 5000B입니다.</p>`;
    } else if (platform === "tiktok") {
      const tags = hashTagsLine(t.tiktokHashtags);
      const tagCount = Array.isArray(t.tiktokHashtags)
        ? t.tiktokHashtags.length
        : 0;
      const missingVideo = !data.tiktok;
      body =
        (missingVideo
          ? `<div class="kit-empty">
              <p>틱톡 영상이 없습니다. 플랫폼 개편 이후 다시 빌드해야 07_tiktok이 생성됩니다.</p>
              <button type="button" class="btn btn--primary" data-build-now="${escapeHtml(data.id)}">지금 다시 빌드</button>
            </div>`
          : `<video class="media" controls src="${data.tiktok}"></video>`) +
        copyBlockHtml("훅 (첫 장면)", t.tiktokHook || "") +
        copyBlockHtml("캡션", t.tiktokCaption || "") +
        `<div class="copy-block${tagCount > 5 ? " is-over" : ""}">
          <div class="copy-block__head">
            <span class="copy-block__label">해시태그</span>
            <span class="copy-block__count${tagCount > 5 ? " is-over" : ""}">${tagCount}/5</span>
            <button type="button" class="btn btn--ghost" data-copy="tiktok-tags-${data.id}">복사</button>
          </div>
          <pre id="tiktok-tags-${data.id}">${escapeHtml(tags)}</pre>
        </div>`;
    } else if (platform === "community") {
      const pollOpts = Array.isArray(t.pollOptions) ? t.pollOptions : [];
      const pollBlock =
        t.pollQuestion || pollOpts.length
          ? copyBlockHtml("투표 질문", t.pollQuestion || "") +
            copyBlockHtml(
              "투표 선택지 (한 줄씩 붙여넣기)",
              pollOpts.join("\n"),
            )
          : "";
      body =
        (data.communityCover
          ? galleryHtml([data.communityCover], true)
          : `<p class="empty-hint">정사각 이미지 없음</p>`) +
        copyBlockHtml("커뮤니티 글", t.community || "") +
        pollBlock;
    }
    return (omitHead ? "" : kitHead(data, platform)) + body;
  }

  function renderKit(data) {
    const body = $("#kitBody");
    const id = data?.id;
    const post = id ? state.posts.find((p) => p.id === id) : null;
    if (post && (!post.built || post.needsRebuild)) {
      const reason = !post.built
        ? "아직 빌드하지 않았습니다"
        : post.missingTiktok
          ? "틱톡(07) 등 신규 플랫폼 출력이 없습니다. 다시 빌드하세요."
          : "원고·배경이 바뀌었습니다. 다시 빌드하세요.";
      body.innerHTML = `<div class="kit-empty"><p>${escapeHtml(reason)}</p><button type="button" class="btn btn--primary" data-build-now="${escapeHtml(id)}">지금 빌드</button></div>`;
      bindKitActions(body);
      return;
    }
    body.innerHTML = renderPlatformKit(data, state.platform);
    bindKitActions(body);
  }

  async function renderOverview() {
    const week = postsThisWeek(state.weekAnchor);
    const body = $("#kitBody");
    if (!week.length) {
      body.innerHTML = `<p class="empty-hint">이번 주 게시물이 없습니다</p>`;
      return;
    }
    const parts = [];
    for (const p of week) {
      const d = parseIdDate(p.id);
      const dow = d ? DOW[(d.getDay() + 6) % 7] : "—";
      let data = null;
      try {
        const res = await fetch(`/api/result/${encodeURIComponent(p.id)}`);
        data = await res.json();
        if (!res.ok) data = null;
      } catch {
        data = null;
      }
      parts.push(`<section class="overview-day">
        <h3 class="overview-day__title">${escapeHtml(dow)} · ${escapeHtml(p.series || p.id)}</h3>
        ${
          data
            ? renderPlatformKit(data, state.platform)
            : `<p class="empty-hint">결과 없음 — 빌드가 필요합니다</p>`
        }
      </section>`);
    }
    body.innerHTML = parts.join("");
    bindKitActions(body);
  }

  /* —— lightbox —— */
  function openLightbox(urls, index = 0) {
    const list = Array.isArray(urls) ? urls.filter(Boolean) : [urls].filter(Boolean);
    if (!list.length) return;
    state.lightboxUrls = list;
    state.lightboxIndex = Math.max(0, Math.min(index, list.length - 1));
    const box = $("#lightbox");
    box.hidden = false;
    box.classList.add("is-open");
    showLightboxImage();
  }

  function showLightboxImage() {
    const src = state.lightboxUrls[state.lightboxIndex];
    $("#lightboxImg").src = src || "";
    const multi = state.lightboxUrls.length > 1;
    $("#btnLightboxPrev").hidden = !multi;
    $("#btnLightboxNext").hidden = !multi;
  }

  function stepLightbox(delta) {
    const n = state.lightboxUrls.length;
    if (n < 2) return;
    state.lightboxIndex = (state.lightboxIndex + delta + n) % n;
    showLightboxImage();
  }

  function closeLightbox() {
    const box = $("#lightbox");
    box.classList.remove("is-open");
    box.hidden = true;
    $("#lightboxImg").src = "";
    state.lightboxUrls = [];
    state.lightboxIndex = 0;
  }

  function beginKnobEdit(valEl) {
    const inputId = valEl.dataset.for;
    const range = inputId ? $(`#${inputId}`) : null;
    if (!range || valEl.querySelector("input")) return;
    const prev = valEl.textContent;
    const inp = document.createElement("input");
    inp.type = "text";
    inp.value = range.value;
    valEl.textContent = "";
    valEl.appendChild(inp);
    inp.focus();
    inp.select();
    let cancelled = false;
    const finish = () => {
      if (cancelled) {
        syncBgControls();
        return;
      }
      let n = Number(String(inp.value).replace(/[%+]/g, "").trim());
      if (!Number.isFinite(n)) n = Number(range.value);
      n = Math.min(Number(range.max), Math.max(Number(range.min), n));
      range.value = String(n);
      range.dispatchEvent(new Event("input", { bubbles: true }));
    };
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        inp.blur();
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancelled = true;
        valEl.textContent = prev;
        inp.remove();
        syncBgControls();
      }
    });
    inp.addEventListener("blur", () => {
      if (!cancelled) finish();
    });
  }

  /* —— Brand kit —— */
  function formatBytesShort(n) {
    if (n == null) return "—";
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function renderBrandKitBody(assets) {
    const body = $("#brandKitBody");
    if (!body) return;
    const logos = (assets || []).filter((a) => a.kind === "logo");
    const banners = (assets || []).filter((a) => a.kind === "banner");
    const card = (a, circle) => {
      const bust = a.mtime ? `?t=${Math.floor(a.mtime)}` : `?t=${Date.now()}`;
      const preview = a.exists
        ? `<div class="brand-kit-card__preview${circle ? " is-circle" : a.kind === "banner" ? " is-banner" : ""}"><img src="${escapeHtml(a.url)}${bust}" alt="" /></div>`
        : `<div class="brand-kit-card__preview${circle ? " is-circle" : a.kind === "banner" ? " is-banner" : ""}"><span class="empty-hint">없음</span></div>`;
      return `<article class="brand-kit-card">
        ${preview}
        <p class="brand-kit-card__label">${escapeHtml(a.label)}</p>
        <p class="brand-kit-card__file">${escapeHtml(a.file)}${a.exists ? ` · ${formatBytesShort(a.bytes)}` : ""}</p>
        ${
          a.exists
            ? `<a class="btn btn--ghost btn--compact brand-kit-card__dl" href="${escapeHtml(a.url)}" download="${escapeHtml(a.file)}">다운로드</a>`
            : `<button type="button" class="btn btn--ghost btn--compact brand-kit-card__dl" disabled>파일 없음</button>`
        }
      </article>`;
    };
    body.innerHTML = `
      <p class="brand-kit-section-title">프로필 로고 4종 · 1000×1000 · 원형 미리보기</p>
      <div class="brand-kit-grid">${logos.map((a) => card(a, true)).join("") || `<p class="empty-hint">로고 없음 — 다시 생성</p>`}</div>
      <p class="brand-kit-section-title">유튜브 배너 2종 · 2560×1440</p>
      <div class="brand-kit-banners">${banners.map((a) => card(a, false)).join("") || `<p class="empty-hint">배너 없음 — 다시 생성</p>`}</div>`;
  }

  async function loadBrandKitList() {
    const body = $("#brandKitBody");
    if (body) body.innerHTML = `<p class="empty-hint">불러오는 중…</p>`;
    try {
      const res = await fetch("/api/brand-kit");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "목록 실패");
      renderBrandKitBody(data.assets || []);
      return data.assets || [];
    } catch (e) {
      if (body) body.innerHTML = `<p class="empty-hint">${escapeHtml(String(e.message || e))}</p>`;
      return [];
    }
  }

  async function openBrandKitModal() {
    const modal = $("#brandKitModal");
    if (!modal) return;
    modal.hidden = false;
    modal.classList.add("is-open");
    const assets = await loadBrandKitList();
    const missing = assets.some((a) => !a.exists);
    if (missing) {
      toast("파일이 없어 생성을 시작합니다…", "warn");
      await renderBrandKitAssets();
    }
  }

  function closeBrandKitModal() {
    const modal = $("#brandKitModal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.hidden = true;
  }

  async function renderBrandKitAssets() {
    const btn = $("#btnBrandKitRender");
    if (btn) btn.disabled = true;
    toast("브랜드 키트 생성 중… (Playwright)", "warn");
    try {
      const res = await fetch("/api/brand-kit/render", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "생성 실패");
      renderBrandKitBody(data.assets || []);
      toast(`브랜드 키트 ${data.files?.length || 0}개 생성 완료`, "ok");
    } catch (e) {
      toast(String(e.message || e), "err");
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* —— events —— */
  function bind() {
    $$(".nav-steps button").forEach((btn) => {
      btn.addEventListener("click", () => setTab(btn.dataset.tab));
    });

    $$("#homeQuick [data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => setTab(btn.dataset.goto));
    });
    $("#btnHomeBuildAll").addEventListener("click", () => {
      ensureWeekAnchor();
      const ids = postsThisWeek(state.weekAnchor).map((p) => p.id);
      if (!ids.length) return toast("이번 주 원고가 없습니다.", "warn");
      startBuild(ids);
    });
    $("#homeWeekPrev").addEventListener("click", () => shiftWeek(-1));
    $("#homeWeekNext").addEventListener("click", () => shiftWeek(1));
    $("#homeWeekToday")?.addEventListener("click", () => {
      state.weekAnchor = startOfWeek(new Date());
      if (state.tab === "home") renderHome();
      fillWeekBar();
      updateStepMarks();
    });
    $("#btnBrandKit")?.addEventListener("click", () => openBrandKitModal());
    $("#btnBrandKitClose")?.addEventListener("click", () => closeBrandKitModal());
    $("#btnBrandKitRender")?.addEventListener("click", () => renderBrandKitAssets());
    $("#brandKitModal")?.addEventListener("click", (e) => {
      if (e.target === $("#brandKitModal")) closeBrandKitModal();
    });
    $("#homeFocusMode")?.addEventListener("change", async (e) => {
      state.focusMode = Boolean(e.target.checked);
      try {
        localStorage.setItem(STORAGE_FOCUS, state.focusMode ? "1" : "0");
      } catch {
        /* ignore */
      }
      await saveWeekMetaPatch({ focusMode: state.focusMode });
      renderHome();
    });
    $("#homeWeekTheme")?.addEventListener("input", () => {
      clearTimeout(state.weekThemeTimer);
      state.weekThemeTimer = setTimeout(() => {
        const theme = $("#homeWeekTheme")?.value ?? "";
        saveWeekMetaPatch({ theme });
      }, 450);
    });
    $("#homeWeekTheme")?.addEventListener("change", () => {
      clearTimeout(state.weekThemeTimer);
      const theme = $("#homeWeekTheme")?.value ?? "";
      saveWeekMetaPatch({ theme });
    });

    const ta = $("#jsonInput");
    ta.addEventListener("input", () => {
      state.overwriteArmed = false;
      syncLineNums();
      clearTimeout(state.validateTimer);
      state.validateTimer = setTimeout(autoValidate, 300);
    });
    ta.addEventListener("scroll", syncLineScroll);
    $("#btnSave").addEventListener("click", savePosts);
    $("#btnMobileWrap")?.addEventListener("click", applyMobileWrap);
    $("#btnApplyWrap")?.addEventListener("click", applyMobileWrap);
    $("#btnNewPost").addEventListener("click", clearPasteEditor);
    $("#postList").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-id]");
      if (!btn) return;
      loadPostIntoEditor(btn.dataset.id);
    });

    $("#bgSelectBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      $("#bgSelect").classList.toggle("is-open");
    });
    $("#bgSelectList").addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-id]");
      if (!btn) return;
      const nextId = btn.dataset.id;
      if (nextId !== state.bgId && state.bgDirty) {
        const ok = window.confirm(
          "저장하지 않은 변경이 있습니다. 적용할까요?",
        );
        if (ok) {
          const saved = await applyBgSettings();
          if (!saved) return;
        } else {
          revertBgSettings(false);
        }
      }
      setCurrentPostId(nextId);
      $("#bgSelect").classList.remove("is-open");
      fillBgSelect();
    });
    document.addEventListener("click", () => {
      $("#bgSelect").classList.remove("is-open");
    });

    const openBgPicker = () => $("#bgFile").click();
    $("#btnReplaceBg").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openBgPicker();
    });
    $("#btnRestoreBg")?.addEventListener("click", async () => {
      const id = state.bgId || state.currentPostId;
      const name = $("#btnRestoreBg").dataset.latest;
      if (!id || !name) return;
      try {
        const res = await fetch(`/api/bg/${encodeURIComponent(id)}/restore`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        });
        const data = await res.json();
        if (!res.ok) return toast(data.error || "복원 실패", "err");
        toast("이전 배경으로 복원했습니다.", "ok");
        await refreshPosts();
        await refreshBgHistory();
      } catch (e) {
        toast(String(e), "err");
      }
    });
    const dropTarget = $("#bgDropTarget");
    dropTarget.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropTarget.classList.add("is-over");
    });
    dropTarget.addEventListener("dragleave", (e) => {
      if (!dropTarget.contains(e.relatedTarget)) {
        dropTarget.classList.remove("is-over");
      }
    });
    dropTarget.addEventListener("drop", (e) => {
      e.preventDefault();
      dropTarget.classList.remove("is-over");
      const f = e.dataTransfer.files?.[0];
      if (f) uploadBg(f);
    });
    $("#bgFile").addEventListener("change", () => {
      const f = $("#bgFile").files?.[0];
      if (f) uploadBg(f);
    });

    const stageCards = $("#bgStageCards");
    if (stageCards) {
      stageCards.addEventListener("click", (e) => {
        const frame = e.target.closest(".bg-stage-frame");
        if (!frame) return;
        const rect = frame.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
        const kind =
          state.previewFormat === "vertical"
            ? "vertical"
            : state.previewFormat === "square"
              ? "square"
              : "feed";
        setFocus(kind, x, y);
      });
    }

    $("#modeToggle").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-mode");
      applyColorMode(cur === "dark" ? "light" : "dark");
    });

    const mirrorLocalBg = () => {
      const post = state.posts.find((p) => p.id === state.bgId);
      if (post) {
        post.coverStrength = state.coverStrength;
        post.slideStrength = state.slideStrength;
        post.filter = { ...state.filter };
        post.typo = { ...state.typo };
      }
    };

    const onSlider = (input, key, label) => {
      updateSliderFill(input);
      state[key] = Number(input.value);
      label.textContent = Number(input.value).toFixed(2);
      mirrorLocalBg();
      applyPreviewFilters();
      markBgDirty();
    };
    $("#coverStrength").addEventListener("input", (e) =>
      onSlider(e.target, "coverStrength", $("#coverVal")),
    );
    $("#slideStrength").addEventListener("input", (e) =>
      onSlider(e.target, "slideStrength", $("#slideVal")),
    );

    const onFilterChange = () => {
      state.filter = {
        grayscale: $("#fltGrayscale").checked,
        grayAmount: Number($("#fltGrayAmount").value),
        brightness: Number($("#fltBrightness").value),
        contrast: Number($("#fltContrast").value),
        overlay: Number($("#fltOverlay").value),
      };
      syncFilterControls();
      applyPreviewFilters();
      mirrorLocalBg();
      markBgDirty();
    };
    $("#fltGrayscale").addEventListener("change", onFilterChange);
    ["fltGrayAmount", "fltBrightness", "fltContrast", "fltOverlay"].forEach(
      (id) => {
        $(`#${id}`).addEventListener("input", onFilterChange);
      },
    );
    $("#btnFilterReset").addEventListener("click", () => {
      state.filter = { ...DEFAULT_FILTER };
      state.typo = { ...state.defaultTypo };
      syncFilterControls();
      syncTypoControls();
      applyPreviewFilters();
      mirrorLocalBg();
      markBgDirty();
    });
    $("#btnBgRevert").addEventListener("click", () => revertBgSettings(true));
    $("#btnBgApply").addEventListener("click", () => applyBgSettings());
    $("#btnBgApplyBuild").addEventListener("click", async () => {
      const saved = await applyBgSettings();
      if (!saved) return;
      state.goToResultAfterBuild = true;
      const id = state.currentPostId || state.bgId;
      if (!id) return toast("게시물을 선택하세요.", "warn");
      startBuild([id]);
    });
    const btnTypoSaveDefault = $("#btnTypoSaveDefault");
    if (btnTypoSaveDefault) {
      btnTypoSaveDefault.addEventListener("click", () => saveTypoAsDefault());
    }

    const fontSelect = $("#typoFontSelect");
    if (fontSelect) {
      fontSelect.addEventListener("change", () => {
        state.typo = normalizeTypo(
          { ...state.typo, fontFamily: fontSelect.value },
          state.defaultTypo,
        );
        scheduleLivePreview();
        markBgDirty();
      });
    }
    $$("[data-typo-title-w]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.typo = normalizeTypo(
          {
            ...state.typo,
            titleWeight: Number(btn.dataset.typoTitleW) === 700 ? 700 : 400,
          },
          state.defaultTypo,
        );
        syncTypoControls();
        markBgDirty();
      });
    });
    $$("[data-typo-body-w]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.typo = normalizeTypo(
          {
            ...state.typo,
            bodyWeight: Number(btn.dataset.typoBodyW) === 700 ? 700 : 400,
          },
          state.defaultTypo,
        );
        syncTypoControls();
        markBgDirty();
      });
    });
    const onTypoSlider = (input, key, valEl, fmt) => {
      if (!input) return;
      const n = Number(input.value);
      state.typo = normalizeTypo(
        { ...state.typo, [key]: n },
        state.defaultTypo,
      );
      if (valEl) {
        if (fmt === "em") valEl.textContent = `${n.toFixed(2)}em`;
        else if (fmt === "pct100") valEl.textContent = `${Math.round(n * 100)}%`;
        else valEl.textContent = n.toFixed(2);
      }
      updateSliderFill(input);
      scheduleLivePreview();
      markBgDirty();
    };
    const bindTypoRange = (id, key, valId, fmt) => {
      const el = $(`#${id}`);
      if (!el) return;
      el.addEventListener("input", (e) =>
        onTypoSlider(e.target, key, $(`#${valId}`), fmt),
      );
    };
    bindTypoRange("typoTitleScale", "titleSizeScale", "typoTitleScaleVal", "pct100");
    bindTypoRange("typoBodyScale", "bodySizeScale", "typoBodyScaleVal", "pct100");
    bindTypoRange("typoSubScale", "subSizeScale", "typoSubScaleVal", "pct100");
    bindTypoRange("typoTitleLh", "titleLineHeight", "typoTitleLhVal", "fixed2");
    bindTypoRange("typoBodyLh", "bodyLineHeight", "typoBodyLhVal", "fixed2");
    bindTypoRange("typoTracking", "letterSpacing", "typoTrackingVal", "em");

    $$(".bg-format-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.previewFormat = btn.dataset.previewFormat || "feed";
        if (state.previewFormat !== "feed" && state.bodySlideIndex < 0) {
          state.bodySlideIndex = 0;
        }
        if (state.previewFormat === "feed" && state.bodySlideIndex < 1) {
          state.bodySlideIndex = 1;
        }
        scheduleLivePreview();
      });
    });
    $$(".bg-view-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.previewViewMode = btn.dataset.viewMode || "all";
        scheduleLivePreview();
      });
    });
    const chkSafe = $("#chkSafeArea");
    if (chkSafe) {
      chkSafe.addEventListener("change", () => {
        state.showSafe = chkSafe.checked;
        $("#bgDropTarget")?.classList.toggle("is-show-safe", state.showSafe);
      });
    }
    const btnPrev = $("#btnSlidePrev");
    const btnNext = $("#btnSlideNext");
    if (btnPrev) {
      btnPrev.addEventListener("click", () => {
        const min =
          state.previewFormat === "feed" && state.previewViewMode === "pair"
            ? 1
            : 0;
        state.bodySlideIndex = Math.max(min, state.bodySlideIndex - 1);
        scheduleLivePreview();
      });
    }
    if (btnNext) {
      btnNext.addEventListener("click", () => {
        const max = Math.max(0, (state.slideCount || 1) - 1);
        const min =
          state.previewFormat === "feed" && state.previewViewMode === "pair"
            ? 1
            : 0;
        state.bodySlideIndex = Math.min(
          max,
          Math.max(min, state.bodySlideIndex + 1),
        );
        scheduleLivePreview();
      });
    }
    window.addEventListener("resize", () => {
      $$(".bg-stage-iframe").forEach((iframe) => {
        if (!iframe.dataset.w) return;
        fitPreviewIframe(
          iframe,
          Number(iframe.dataset.w),
          Number(iframe.dataset.h),
        );
      });
    });


    $$(".knob__val[data-editable]").forEach((valEl) => {
      valEl.addEventListener("dblclick", () => beginKnobEdit(valEl));
    });

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        if (state.tab !== "bg") return;
        e.preventDefault();
        applyBgSettings();
      }
    });

    $("#chkAll").addEventListener("change", () => {
      const on = $("#chkAll").checked;
      $$("#buildRows input[type=checkbox]").forEach((b) => {
        b.checked = on;
      });
    });
    $("#buildRows").addEventListener("change", (e) => {
      if (e.target.matches("input[type=checkbox]")) {
        if (e.target.checked) setCurrentPostId(e.target.value);
        syncChkAll();
      }
    });
    $("#btnBuild").addEventListener("click", () => {
      const ids = $$("#buildRows input[type=checkbox]:checked").map(
        (el) => el.value,
      );
      startBuild(ids);
    });

    $("#weekPrev").addEventListener("click", () => shiftWeek(-1));
    $("#weekNext").addEventListener("click", () => shiftWeek(1));

    $$("#platformTabs .file-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.platform = btn.dataset.platform;
        $$("#platformTabs .file-tab").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        fillWeekBar();
        if (state.overview) renderOverview();
        else if (state.resultData) renderKit(state.resultData);
      });
    });

    $("#chkOverview").addEventListener("change", () => {
      state.overview = $("#chkOverview").checked;
      if (state.overview) renderOverview();
      else if (state.resultDayId) loadResult(state.resultDayId);
      else renderKitEmpty();
    });

    $("#btnCloseLightbox").addEventListener("click", closeLightbox);
    $("#btnLightboxPrev").addEventListener("click", (e) => {
      e.stopPropagation();
      stepLightbox(-1);
    });
    $("#btnLightboxNext").addEventListener("click", (e) => {
      e.stopPropagation();
      stepLightbox(1);
    });
    $("#lightbox").addEventListener("click", (e) => {
      if (e.target === $("#lightbox")) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const bk = $("#brandKitModal");
        if (bk && !bk.hidden) {
          closeBrandKitModal();
          return;
        }
      }
      if (!$("#lightbox").classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    });
  }

  async function initBrand() {
    try {
      const res = await fetch("/api/brand");
      const data = await res.json();
      const cfg = data.brand || {};
      if (cfg.brandName && $("#brandName")) $("#brandName").textContent = cfg.brandName;
      const sideHandle = cfg.shortHandle || cfg.handle;
      if (sideHandle) $("#brandHandle").textContent = sideHandle;
      state.defaultTypo = normalizeTypo(cfg.defaultTypo);
      state.weekMeta =
        cfg.weekMeta && typeof cfg.weekMeta === "object" ? cfg.weekMeta : {};
      if (!state.bgSaved) {
        state.typo = { ...state.defaultTypo };
        syncTypoControls();
      }
    } catch {
      try {
        const res = await fetch("./brand.config.json");
        const cfg = await res.json();
        if (cfg.brandName && $("#brandName")) $("#brandName").textContent = cfg.brandName;
        const sideHandle = cfg.shortHandle || cfg.handle;
        if (sideHandle) $("#brandHandle").textContent = sideHandle;
        state.defaultTypo = normalizeTypo(cfg.defaultTypo);
        state.weekMeta =
          cfg.weekMeta && typeof cfg.weekMeta === "object" ? cfg.weekMeta : {};
      } catch {
        /* keep default */
      }
    }
  }

  async function boot() {
    initColorMode();
    fillFontSelect();
    bind();
    try {
      state.focusMode = localStorage.getItem(STORAGE_FOCUS) === "1";
    } catch {
      state.focusMode = false;
    }
    updateSliderFill($("#coverStrength"));
    updateSliderFill($("#slideStrength"));
    syncFilterControls();
    syncLineNums();
    await initBrand();
    state.weekAnchor = null;
    await refreshPosts();
    let restored = null;
    try {
      restored = localStorage.getItem(STORAGE_CURRENT);
    } catch {
      /* ignore */
    }
    if (restored && state.posts.some((p) => p.id === restored)) {
      setCurrentPostId(restored);
    } else if (state.posts[0]) {
      setCurrentPostId(state.posts[0].id);
    } else {
      updateWorkingPostBanner();
    }
    fillBgSelect();
    fillBuildTable();
    renderHome();
  }

  boot();
})();
