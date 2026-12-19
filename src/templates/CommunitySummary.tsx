import React from "react";
import { useLayout } from "../LayoutContext.js";
import { ts } from "../layoutMode.js";
import {
  fonts,
  space,
  textPadBottom,
  type ThemeColors,
  type ThemeName,
} from "../theme.js";
import {
  bodyTextStyle,
  scaleBodyPx,
  scaleTitlePx,
  titleTextStyle,
} from "../typo.js";
import { useTypo } from "../TypoContext.js";
import type { ResolvedBg } from "../types.js";
import { Chrome } from "./Chrome.js";

/** 커뮤니티 전용 요약 카드 — 핵심 질문 + 성경 구절 1줄 */
export function CommunitySummaryView({
  question,
  verse,
  verseRef,
  colors,
  theme,
  handle,
  series,
  resolvedBg = null,
}: {
  question: string;
  verse?: string;
  verseRef?: string;
  colors: ThemeColors;
  theme: ThemeName;
  handle: string;
  series?: string;
  resolvedBg?: ResolvedBg;
}) {
  const L = useLayout();
  const typo = useTypo();
  const titleCss = titleTextStyle(typo);
  const bodyCss = bodyTextStyle(typo);

  return (
    <Chrome
      colors={colors}
      theme={theme}
      page={1}
      total={1}
      handle={handle}
      series={series}
      resolvedBg={resolvedBg}
    >
      <div
        data-text-block
        style={{
          position: "absolute",
          left: L.safeX,
          right: L.safeRight,
          top: L.safeTop + space.md,
          bottom: L.safeBottom,
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: space.md,
          paddingBottom: textPadBottom,
        }}
      >
        <div
          data-check-clip
          style={{
            fontFamily: fonts.label,
            fontSize: ts("lead", L.fontScale),
            fontWeight: 600,
            color: colors.accent,
            lineHeight: 1.35,
          }}
        >
          커뮤니티
        </div>
        <div
          data-check-clip
          style={{
            ...titleCss,
            fontSize: scaleTitlePx(ts("textTitle", L.fontScale), typo),
            color: colors.text,
            wordBreak: "keep-all",
          }}
        >
          {question}
        </div>
        {verse ? (
          <div
            data-check-clip
            style={{
              ...bodyCss,
              fontSize: scaleBodyPx(ts("textBody", L.fontScale), typo),
              color: colors.sub,
              borderTop: `1px solid ${colors.sub}33`,
              paddingTop: space.sm,
              wordBreak: "keep-all",
            }}
          >
            {verse}
            {verseRef ? (
              <span style={{ display: "block", marginTop: 8, opacity: 0.85 }}>
                {verseRef}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </Chrome>
  );
}
