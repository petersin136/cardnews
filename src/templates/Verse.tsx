import React from "react";
import { useLayout } from "../LayoutContext.js";
import { ts } from "../layoutMode.js";
import { Lead, RichText } from "../text.js";
import {
  fonts,
  isPaper,
  paperType,
  space,
  textPadBottom,
  type ThemeColors,
  type ThemeName,
} from "../theme.js";
import { bodyTextStyle, scaleBodyPx, scaleSubPx } from "../typo.js";
import { useTypo } from "../TypoContext.js";
import type { ResolvedBg, VerseSlide } from "../types.js";
import { Chrome, VisualCenter } from "./Chrome.js";

export function VerseSlideView({
  slide,
  colors,
  theme,
  page,
  total,
  handle,
  series,
  resolvedBg = null,
}: {
  slide: VerseSlide;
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
  const bodyCss = bodyTextStyle(typo);
  const paper = isPaper(theme);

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
      <VisualCenter>
        {!paper ? (
          <Lead text={slide.lead} colors={colors} marginBottom={space.sm} />
        ) : null}

        <div
          data-check-clip
          style={{
            ...bodyCss,
            fontWeight: paper ? typo.titleWeight : typo.bodyWeight,
            fontSize: scaleBodyPx(
              paper
                ? Math.round(paperType.verse * L.fontScale)
                : ts("verse", L.fontScale),
              typo,
            ),
            color: colors.text,
          }}
        >
          <RichText text={slide.verse} colors={colors} />
        </div>

        <div
          data-check-clip
          style={{
            marginTop: space.md,
            fontFamily: fonts.label,
            fontSize: scaleSubPx(
              paper
                ? Math.round(paperType.verseRef * L.fontScale)
                : ts("verseRef", L.fontScale),
              typo,
            ),
            fontWeight: 600,
            color: colors.accent,
            lineHeight: 1.3,
            paddingBottom: textPadBottom,
          }}
        >
          {slide.ref}
        </div>
      </VisualCenter>
    </Chrome>
  );
}
