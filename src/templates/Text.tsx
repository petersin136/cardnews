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
import type { ResolvedBg, TextSlide } from "../types.js";
import { Chrome, VisualCenter } from "./Chrome.js";

export function TextSlideView({
  slide,
  colors,
  theme,
  page,
  total,
  handle,
  series,
  resolvedBg = null,
}: {
  slide: TextSlide;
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
        {paper ? (
          slide.lead ? (
            <div
              data-check-clip
              style={{
                fontFamily: fonts.label,
                fontSize: scaleSubPx(Math.round(paperType.textLead * L.fontScale), typo),
                fontWeight: 600,
                color: colors.accent,
                lineHeight: 1.35,
                marginBottom: space.sm,
                wordBreak: "keep-all",
              }}
            >
              <RichText text={slide.lead} colors={colors} />
            </div>
          ) : null
        ) : (
          <Lead text={slide.lead} colors={colors} marginBottom={space.sm} />
        )}

        <div
          data-check-clip
          style={{
            ...titleCss,
            fontSize: scaleTitlePx(
              paper
                ? Math.round(paperType.textTitle * L.fontScale)
                : ts("textTitle", L.fontScale),
              typo,
            ),
            color: colors.text,
          }}
        >
          <RichText text={slide.title} colors={colors} />
        </div>

        <div
          style={{
            marginTop: space.md,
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
                fontSize: scaleBodyPx(
                  paper
                    ? Math.round(paperType.textBody * L.fontScale)
                    : ts("textBody", L.fontScale),
                  typo,
                ),
                color: paper ? colors.text : colors.sub,
                paddingBottom:
                  i === slide.body.length - 1 && !slide.ref
                    ? textPadBottom
                    : undefined,
              }}
            >
              <RichText text={para} colors={colors} />
            </div>
          ))}
        </div>

        {slide.ref ? (
          <div
            data-check-clip
            style={{
              marginTop: space.lg,
              fontFamily: fonts.label,
              fontSize: scaleSubPx(ts("textRef", L.fontScale), typo),
              fontWeight: 600,
              color: paper ? colors.accent : colors.text,
              lineHeight: 1.3,
              paddingBottom: textPadBottom,
            }}
          >
            {slide.ref}
          </div>
        ) : null}
      </VisualCenter>
    </Chrome>
  );
}
