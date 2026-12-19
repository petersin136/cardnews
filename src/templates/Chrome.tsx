import React from "react";
import { useLayout } from "../LayoutContext.js";
import { ts } from "../layoutMode.js";
import {
  fonts,
  isPaper,
  layout,
  paperLayout,
  paperType,
  textPadBottom,
  type ThemeColors,
  type ThemeName,
} from "../theme.js";
import type { ResolvedBg } from "../types.js";
import { CardBackground } from "./CardBackground.js";

function padPage(n: number, total: number) {
  const w = String(total).length < 2 ? 2 : String(total).length;
  return `${String(n).padStart(w, "0")} / ${String(total).padStart(w, "0")}`;
}

export function Chrome({
  colors,
  theme,
  page,
  total,
  handle,
  series,
  children,
  resolvedBg = null,
}: {
  colors: ThemeColors;
  theme: ThemeName;
  page: number;
  total: number;
  handle: string;
  series?: string;
  children: React.ReactNode;
  resolvedBg?: ResolvedBg;
}) {
  const L = useLayout();
  const paper = isPaper(theme);
  const showChrome = paper || L.showChrome;

  const labelStyle: React.CSSProperties = paper
    ? {
        fontFamily: fonts.label,
        fontSize: Math.round(paperType.cornerLabel * L.fontScale),
        fontWeight: paperLayout.labelWeight,
        color: colors.accent,
        letterSpacing: paperLayout.labelTracking,
        lineHeight: 1.3,
        textBoxTrim: "trim-both",
        textBoxEdge: "text alphabetic",
      }
    : {
        fontFamily: fonts.label,
        fontSize: ts("pageNumber", L.fontScale),
        fontWeight: 500,
        color: colors.sub,
        lineHeight: 1.3,
        textBoxTrim: "trim-both",
        textBoxEdge: "cap alphabetic",
      };

  return (
    <div
      className="card"
      data-slide={page}
      data-mode={L.mode}
      data-theme={theme}
      style={{
        position: "relative",
        width: L.width,
        height: L.height,
        color: colors.text,
        fontFamily: paper ? fonts.label : fonts.body,
        boxSizing: "border-box",
      }}
    >
      <CardBackground theme={theme} resolvedBg={resolvedBg} />

      {showChrome && paper ? (
        <>
          <div
            data-chrome
            style={{
              position: "absolute",
              top: L.safeTop,
              left: L.safeX,
              zIndex: 4,
              ...labelStyle,
              maxWidth: "55%",
              wordBreak: "keep-all",
            }}
          >
            {series || ""}
          </div>
          <div
            data-chrome
            style={{
              position: "absolute",
              top: L.safeTop,
              right: L.safeRight,
              zIndex: 4,
              ...labelStyle,
            }}
          >
            {padPage(page, total)}
          </div>
        </>
      ) : null}

      {showChrome && !paper ? (
        <div
          data-chrome
          style={{
            position: "absolute",
            top: L.safeTop,
            right: L.safeRight,
            zIndex: 4,
            ...labelStyle,
          }}
        >
          {page} / {total}
        </div>
      ) : null}

      <div
        className="card-content"
        data-fit
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          zIndex: 5,
          wordBreak: "keep-all",
        }}
      >
        {children}
      </div>

      {showChrome ? (
        <div
          data-chrome
          style={{
            position: "absolute",
            left: paper ? L.safeX : 0,
            right: paper ? undefined : 0,
            bottom: L.handleBottom,
            textAlign: paper ? "left" : "center",
            zIndex: 4,
            ...(paper
              ? labelStyle
              : {
                  fontFamily: fonts.label,
                  fontSize: ts("handle", L.fontScale),
                  fontWeight: 500,
                  color: colors.text,
                  opacity: layout.handleOpacity,
                  lineHeight: 1.3,
                  textBoxTrim: "trim-both",
                  textBoxEdge: "cap alphabetic",
                }),
          }}
        >
          {handle}
        </div>
      ) : null}
    </div>
  );
}

/** 콘텐츠 밴드 세로 중앙 — overflow/maxHeight 없음 */
export function VisualCenter({
  children,
  align,
}: {
  children: React.ReactNode;
  align?: "left" | "center";
}) {
  const L = useLayout();
  const resolvedAlign =
    align ?? (L.textAlign === "center" ? "center" : "left");

  return (
    <div
      data-text-block
      style={{
        position: "absolute",
        left: L.safeX,
        right: L.safeRight,
        top: L.contentCenterY,
        transform: "translateY(-50%)",
        textAlign: resolvedAlign,
        display: "flex",
        flexDirection: "column",
        alignItems: resolvedAlign === "center" ? "center" : "stretch",
        paddingBottom: textPadBottom,
      }}
    >
      {children}
    </div>
  );
}
