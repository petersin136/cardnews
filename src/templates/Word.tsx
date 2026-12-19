import React from "react";
import { useLayout } from "../LayoutContext.js";
import { ts } from "../layoutMode.js";
import { Lead, RichText } from "../text.js";
import {
  fonts,
  isPaper,
  lineHeight,
  paperLineHeight,
  paperType,
  space,
  textPadBottom,
  type ThemeColors,
  type ThemeName,
} from "../theme.js";
import {
  bodyTextStyle,
  scaleBodyPx,
  scaleSubPx,
  titleTextStyle,
} from "../typo.js";
import { useTypo } from "../TypoContext.js";
import type { ResolvedBg, WordSlide } from "../types.js";
import { Chrome, VisualCenter } from "./Chrome.js";

export function WordSlideView({
  slide,
  colors,
  theme,
  page,
  total,
  handle,
  series,
  resolvedBg = null,
}: {
  slide: WordSlide;
  colors: ThemeColors;
  theme: ThemeName;
  page: number;
  total: number;
  handle: string;
  series?: string;
  resolvedBg?: ResolvedBg;
}) {
  const L = useLayout();
  const typo = useTypo();
  const titleCss = titleTextStyle(typo);
  const bodyCss = bodyTextStyle(typo);
  const paper = isPaper(theme);
  const isHebrew = slide.lang === "hebrew";
  const originalFont = paper
    ? isHebrew
      ? fonts.hebrewSans
      : fonts.greekSans
    : isHebrew
      ? fonts.hebrew
      : fonts.greek;

  return (
    <Chrome
      colors={colors}
      theme={theme}
      page={page}
      total={total}
      handle={handle}
      series={series}
      resolvedBg={resolvedBg}
    >
      <VisualCenter align={paper ? "left" : "center"}>
        {!paper ? (
          <Lead text={slide.lead} colors={colors} marginBottom={space.sm} />
        ) : null}

        <div
          data-check-clip
          dir={isHebrew ? "rtl" : undefined}
          lang={isHebrew ? "he" : "el"}
          className={isHebrew ? "hebrew" : "greek"}
          style={{
            fontFamily: originalFont,
            fontSize: paper
              ? Math.round(paperType.wordOriginal * L.fontScale)
              : ts("wordOriginal", L.fontScale),
            fontWeight: paper ? 900 : 400,
            color: paper ? colors.accent : colors.text,
            lineHeight: paper
              ? paperLineHeight.wordOriginal
              : lineHeight.wordOriginal,
            paddingTop: paper ? 0 : ts("wordOriginalPadY", L.fontScale),
            paddingBottom: paper ? 0 : ts("wordOriginalPadY", L.fontScale),
          }}
        >
          {slide.original}
        </div>

        <div
          data-check-clip
          style={{
            marginTop: space.md,
            fontFamily: fonts.label,
            fontSize: scaleSubPx(
              paper
                ? Math.round(paperType.wordPron * L.fontScale)
                : ts("wordPron", L.fontScale),
              typo,
            ),
            fontWeight: 600,
            color: paper ? colors.text : colors.text,
            letterSpacing: "0.05em",
            lineHeight: 1.3,
          }}
        >
          {slide.pron}
        </div>

        <div
          data-check-clip
          style={{
            ...titleCss,
            marginTop: space.sm,
            fontWeight: 700,
            fontSize: scaleSubPx(
              paper
                ? Math.round(paperType.wordMeaning * L.fontScale)
                : ts("wordMeaning", L.fontScale),
              typo,
            ),
            color: paper ? colors.text : colors.accent,
          }}
        >
          <RichText text={slide.meaning} colors={colors} />
        </div>

        <div
          style={{
            marginTop: space.md,
            width: paper
              ? Math.round(paperType.wordRuleWidth * L.fontScale)
              : ts("wordRuleWidth", L.fontScale),
            height: Math.max(1, Math.round(1 * L.fontScale)),
            backgroundColor: paper ? colors.line : colors.sub,
          }}
        />

        <div
          data-check-clip
          style={{
            ...bodyCss,
            marginTop: space.md,
            fontSize: scaleBodyPx(
              paper
                ? Math.round(paperType.wordNote * L.fontScale)
                : ts("wordNote", L.fontScale),
              typo,
            ),
            color: paper ? colors.text : colors.text,
            opacity: paper ? 1 : 0.94,
            textAlign: paper ? "left" : "center",
            paddingBottom: textPadBottom,
          }}
        >
          <RichText text={slide.note} colors={colors} />
        </div>
      </VisualCenter>
    </Chrome>
  );
}
