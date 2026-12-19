import React from "react";
import { useLayout } from "../LayoutContext.js";
import { ts } from "../layoutMode.js";
import { Lead, RichText } from "../text.js";
import {
  fonts,
  isPaper,
  layout,
  paperLayout,
  paperType,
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
import type { CoverSlide, ResolvedBg } from "../types.js";
import { Chrome } from "./Chrome.js";

export function CoverSlideView({
  slide,
  colors,
  theme,
  page,
  total,
  handle,
  series,
  resolvedBg = null,
}: {
  slide: CoverSlide;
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
  const mark = slide.mark ?? slide.big;
  const hasPhotoBand = Boolean(resolvedBg?.bandRatio);

  if (paper) {
    const leadTop = hasPhotoBand
      ? L.height * paperLayout.coverLeadTop
      : L.height * paperLayout.coverTitleNoPhotoTop;
    const bandRatio = resolvedBg?.bandRatio ?? 0;
    const bottomReserve = Math.max(
      L.safeBottom,
      Math.round(L.height * bandRatio) + space.sm,
    );
    const topStart =
      L.mode === "square"
        ? Math.max(L.safeTop + space.md, L.height * 0.22)
        : leadTop;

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
        <div
          data-text-block
          style={{
            position: "absolute",
            left: L.safeX,
            right: L.safeRight,
            top: topStart,
            bottom: bottomReserve,
            zIndex: 2,
            textAlign: L.textAlign === "center" ? "center" : "left",
            display: "flex",
            flexDirection: "column",
            justifyContent: hasPhotoBand ? "flex-start" : "flex-end",
            paddingBottom: textPadBottom,
          }}
        >
          {slide.lead ? (
            <div
              data-check-clip
              style={{
                fontFamily: fonts.label,
                fontSize: Math.round(paperType.coverLead * L.fontScale),
                fontWeight: 600,
                color: colors.accent,
                lineHeight: 1.35,
                wordBreak: "keep-all",
                marginBottom: space.sm,
                maxWidth: `${paperLayout.coverLeadMaxWidth * 100}%`,
              }}
            >
              <RichText text={slide.lead} colors={colors} />
            </div>
          ) : null}

          <div
            data-check-clip
            style={{
              ...titleCss,
              fontSize: scaleTitlePx(
                Math.round(paperType.coverTitle * L.fontScale),
                typo,
              ),
              color: colors.accent,
            }}
          >
            <RichText text={slide.title} colors={colors} />
          </div>
        </div>
      </Chrome>
    );
  }

  const bottomReserve = Math.max(L.safeBottom, layout.handleBottom + space.lg);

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
      {mark ? (
        <div
          data-mark
          className="greek"
          aria-hidden
          style={{
            position: "absolute",
            top: layout.markTop,
            right: layout.markRight,
            fontFamily: fonts.greek,
            fontSize: ts("coverMark", L.fontScale),
            fontWeight: 400,
            color: colors.accent,
            opacity: layout.markOpacity,
            lineHeight: 1,
            zIndex: 1,
            pointerEvents: "none",
            whiteSpace: "nowrap",
          }}
        >
          {mark}
        </div>
      ) : null}

      <div
        data-text-block
        style={{
          position: "absolute",
          left: L.safeX,
          right: L.safeRight,
          top: L.safeTop,
          bottom: bottomReserve,
          zIndex: 2,
          textAlign: L.textAlign === "center" ? "center" : "left",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: L.textAlign === "center" ? "center" : "stretch",
          paddingBottom: textPadBottom,
        }}
      >
        <div
          data-check-clip
          style={{
            fontFamily: fonts.label,
            fontSize: ts("coverLabel", L.fontScale),
            fontWeight: 500,
            color: colors.sub,
            lineHeight: 1.3,
            marginBottom: space.sm,
            textBoxTrim: "trim-both",
            textBoxEdge: "cap alphabetic",
          }}
        >
          — {slide.label}
        </div>
        {slide.lead ? (
          <Lead text={slide.lead} colors={colors} marginBottom={space.sm} />
        ) : null}

        <div
          data-check-clip
          style={{
            ...titleCss,
            fontSize: scaleTitlePx(ts("coverTitle", L.fontScale), typo),
            color: colors.text,
            textBoxTrim: "trim-both",
            textBoxEdge: "cap alphabetic",
          }}
        >
          <RichText text={slide.title} colors={colors} />
        </div>

        {slide.sub ? (
          <div
            data-check-clip
            style={{
              ...bodyCss,
              marginTop: space.md,
              fontSize: scaleBodyPx(ts("coverSub", L.fontScale), typo),
              color: colors.sub,
              paddingBottom: textPadBottom,
              textBoxTrim: "trim-both",
              textBoxEdge: "cap alphabetic",
            }}
          >
            <RichText text={slide.sub} colors={colors} />
          </div>
        ) : null}
      </div>
    </Chrome>
  );
}
