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
import { scaleSubPx } from "../typo.js";
import { useTypo } from "../TypoContext.js";
import type { ResolvedBg } from "../types.js";
import { CardBackground } from "./CardBackground.js";

function padPage(n: number) {
  return String(n).padStart(2, "0");
}

function splitHandle(handle: string): { head: string; tail: string } {
  const m = String(handle).match(/^(@\S+)\s*(.*)$/);
  if (!m) return { head: handle, tail: "" };
  return { head: m[1], tail: m[2] ? ` ${m[2]}` : "" };
}

function seriesPageLabel(
  series: string | undefined,
  page: number,
  paper: boolean,
): string {
  const num = padPage(page);
  const name = (series || "").trim();
  if (!name) return paper ? num : `— ${num}`;
  return paper ? `${name} · ${num}` : `— ${name} · ${num}`;
}

export function Chrome({
  colors,
  theme,
  page,
  total: _total,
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
  const typo = useTypo();
  const paper = isPaper(theme);
  const showChrome = paper || L.showChrome;
  const handleSize = scaleSubPx(ts("handle", L.fontScale), typo);
  const parts = splitHandle(handle);

  const labelStyle: React.CSSProperties = paper
    ? {
        fontFamily: fonts.label,
        fontSize: scaleSubPx(Math.round(paperType.cornerLabel * L.fontScale), typo),
        fontWeight: paperLayout.labelWeight,
        color: colors.accent,
        letterSpacing: paperLayout.labelTracking,
        lineHeight: 1.3,
        textBoxTrim: "trim-both",
        textBoxEdge: "text alphabetic",
      }
    : {
        fontFamily: fonts.label,
        fontSize: scaleSubPx(ts("pageNumber", L.fontScale), typo),
        fontWeight: 600,
        color: colors.accent,
        lineHeight: 1.3,
        textBoxTrim: "trim-both",
        textBoxEdge: "cap alphabetic",
      };

  const handleHeadColor = paper ? colors.accent : colors.accent;
  const handleTailColor = paper ? colors.text : colors.text;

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

      {showChrome && !paper ? (
        <div
          aria-hidden
          data-handle-scrim
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: layout.handleScrimHeight,
            zIndex: 4,
            pointerEvents: "none",
            background:
              "linear-gradient(to top, rgba(10,10,9,0.88), transparent)",
          }}
        />
      ) : null}

      {showChrome ? (
        <div
          data-chrome
          style={{
            position: "absolute",
            top: L.safeTop,
            left: L.safeX,
            zIndex: 6,
            ...labelStyle,
            maxWidth: `calc(100% - ${L.safeX + L.safeRight}px)`,
            wordBreak: "keep-all",
          }}
        >
          {seriesPageLabel(series, page, paper)}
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
            left: L.safeX,
            right: L.safeRight,
            bottom: L.handleBottom,
            textAlign: paper ? "left" : "center",
            zIndex: 6,
            ...(paper
              ? {
                  ...labelStyle,
                  fontSize: handleSize,
                  fontWeight: layout.handleWeight,
                }
              : {
                  fontFamily: fonts.label,
                  fontSize: handleSize,
                  fontWeight: layout.handleWeight,
                  lineHeight: 1.25,
                  textBoxTrim: "trim-both",
                  textBoxEdge: "cap alphabetic",
                  textShadow: "0 2px 10px rgba(0,0,0,0.9)",
                }),
          }}
        >
          <span style={{ color: handleHeadColor, opacity: paper ? 1 : 0.95 }}>
            {parts.head}
          </span>
          {parts.tail ? (
            <span style={{ color: handleTailColor, opacity: paper ? 1 : 0.9 }}>
              {parts.tail}
            </span>
          ) : null}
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
