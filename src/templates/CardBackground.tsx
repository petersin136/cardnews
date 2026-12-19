import React from "react";
import { layout, paperLayout, themes, type ThemeName } from "../theme.js";
import type { ResolvedBg } from "../types.js";

function NoiseOverlay({ opacity }: { opacity: number }) {
  const svg = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">
      <filter id="n">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" stitchTiles="stitch"/>
      </filter>
      <rect width="100%" height="100%" filter="url(#n)"/>
    </svg>`,
  );
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        backgroundImage: `url("data:image/svg+xml,${svg}")`,
        backgroundRepeat: "repeat",
        opacity,
        pointerEvents: "none",
        mixBlendMode: "overlay",
        zIndex: 3,
      }}
    />
  );
}

function clamp01(n: number) {
  return Math.max(0, Math.min(1, n));
}

/**
 * night/day: 바탕 → 흑백 이미지 → 그라데이션 오버레이 → 노이즈
 * paper: 크림 단색 → (선택) 하단 컬러 사진 띠 → 종이 노이즈
 */
export function CardBackground({
  theme,
  resolvedBg,
}: {
  theme: ThemeName;
  resolvedBg: ResolvedBg;
}) {
  const colors = themes[theme];
  const night = theme === "night";
  const paper = theme === "paper";
  const boost = (resolvedBg?.overlayBoost ?? 0) * layout.overlayBoostStep;
  const baseOverlay = resolvedBg?.overlay ?? 0.55;
  const strength = clamp01(resolvedBg?.strength ?? 1);
  // 강도가 낮을수록 덮개를 더 씌워 표지↔본문 차이가 보이게 (최대 +32%p)
  const aFlat = clamp01(baseOverlay + boost + (1 - strength) * 0.32);
  const midPct = Math.round(layout.visualCenter * 100);

  if (paper) {
    const band = resolvedBg?.bandRatio;
    return (
      <>
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
            backgroundColor: colors.bg,
          }}
        />
        {resolvedBg && band ? (
          <div
            aria-hidden
            data-bg-photo
            data-bg-band
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: `${band * 100}%`,
              zIndex: 1,
              backgroundImage: `url("${resolvedBg.dataUrl}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
            }}
          />
        ) : null}
        <NoiseOverlay opacity={paperLayout.noiseOpacity} />
      </>
    );
  }

  const baseGradient = night
    ? `radial-gradient(circle at 50% 45%, ${colors.bg} 0%, ${colors.bgEdge} 72%)`
    : `radial-gradient(circle at 50% 40%, ${colors.bg} 0%, ${colors.bgEdge} 85%)`;

  return (
    <>
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          backgroundColor: night ? colors.bgEdge : colors.bg,
          backgroundImage: baseGradient,
        }}
      />

      {resolvedBg ? (
        <div
          aria-hidden
          data-bg-photo
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            backgroundImage: `url("${resolvedBg.dataUrl}")`,
            backgroundSize: "cover",
            backgroundPosition: resolvedBg.position,
            backgroundRepeat: "no-repeat",
            opacity: strength,
            filter: resolvedBg.cssFilter || undefined,
          }}
        />
      ) : null}

      {resolvedBg ? (
        <div
          aria-hidden
          data-bg-overlay
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 2,
            backgroundColor: `rgba(13,12,11,${aFlat})`,
          }}
        />
      ) : night ? (
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 2,
            backgroundImage: `linear-gradient(180deg,
              rgba(13,12,11,0) 0%,
              rgba(13,12,11,0.15) ${midPct}%,
              rgba(13,12,11,0.35) 100%)`,
            pointerEvents: "none",
          }}
        />
      ) : null}

      {night ? <NoiseOverlay opacity={layout.noiseOpacity} /> : null}
    </>
  );
}
