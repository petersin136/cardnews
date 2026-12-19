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
import {
  bodyTextStyle,
  scaleBodyPx,
  scaleSubPx,
  scaleTitlePx,
  titleTextStyle,
} from "../typo.js";
import { useTypo } from "../TypoContext.js";
import type { ClosingSlide, ResolvedBg } from "../types.js";
import { Chrome, VisualCenter } from "./Chrome.js";

export function ClosingSlideView({
  slide,
  colors,
  theme,
  page,
  total,
  handle,
  series,
  resolvedBg = null,
}: {
  slide: ClosingSlide;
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
  const ctaInFlow = L.mode === "vertical";

  const ctaStyle: React.CSSProperties = {
    fontFamily: fonts.label,
    fontSize: scaleSubPx(
      paper
        ? Math.round(paperType.closingCta * L.fontScale)
        : ts("closingCta", L.fontScale),
      typo,
    ),
    fontWeight: paper ? 600 : 600,
    color: colors.accent,
    lineHeight: 1.3,
    wordBreak: "keep-all",
  };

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
            ...titleCss,
            fontSize: scaleTitlePx(
              paper
                ? Math.round(paperType.closingTitle * L.fontScale)
                : ts("closingTitle", L.fontScale),
              typo,
            ),
            color: colors.text,
          }}
        >
          <RichText text={slide.title} colors={colors} />
        </div>

        {!paper ? (
          <div
            style={{
              marginTop: space.lg,
              display: "flex",
              flexDirection: "column",
              gap: space.md,
            }}
          >
            {slide.body.map((para, i) => (
              <div
                key={i}
                data-check-clip
                style={{
                  ...bodyCss,
                  fontSize: scaleBodyPx(ts("textBody", L.fontScale), typo),
                  color: colors.sub,
                  paddingBottom:
                    i === slide.body.length - 1 && ctaInFlow
                      ? undefined
                      : i === slide.body.length - 1
                        ? textPadBottom
                        : undefined,
                }}
              >
                <RichText text={para} colors={colors} />
              </div>
            ))}
          </div>
        ) : null}

        {ctaInFlow ? (
          <div
            data-check-clip
            style={{ ...ctaStyle, marginTop: space.lg, paddingBottom: textPadBottom }}
          >
            {slide.cta}
          </div>
        ) : null}
      </VisualCenter>

      {!ctaInFlow ? (
        <div
          data-check-clip
          style={{
            ...ctaStyle,
            position: "absolute",
            left: L.safeX,
            right: L.safeRight,
            bottom: L.ctaBottom,
            zIndex: 2,
            paddingBottom: textPadBottom,
          }}
        >
          {slide.cta}
        </div>
      ) : null}
    </Chrome>
  );
}
