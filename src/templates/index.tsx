import React from "react";
import { LayoutProvider } from "../LayoutContext.js";
import type { LayoutMode } from "../layoutMode.js";
import { fonts, themes, type ThemeName } from "../theme.js";
import { DEFAULT_TYPO, type Typo } from "../typo.js";
import { TypoProvider } from "../TypoContext.js";
import type { ResolvedBg, Slide } from "../types.js";
import { CoverSlideView } from "./Cover.js";
import { WordSlideView } from "./Word.js";
import { TextSlideView } from "./Text.js";
import { VerseSlideView } from "./Verse.js";
import { ClosingSlideView } from "./Closing.js";

function SlideInner({
  slide,
  theme,
  page,
  total,
  handle,
  series,
  resolvedBg,
}: {
  slide: Slide;
  theme: ThemeName;
  page: number;
  total: number;
  handle: string;
  series?: string;
  resolvedBg?: ResolvedBg;
}) {
  const colors = themes[theme];
  const common = { colors, theme, page, total, handle, series, resolvedBg };

  switch (slide.type) {
    case "cover":
      return <CoverSlideView slide={slide} {...common} />;
    case "word":
      return <WordSlideView slide={slide} {...common} />;
    case "text":
      return <TextSlideView slide={slide} {...common} />;
    case "verse":
      return <VerseSlideView slide={slide} {...common} />;
    case "closing":
      return <ClosingSlideView slide={slide} {...common} />;
    default: {
      const _exhaustive: never = slide;
      return _exhaustive;
    }
  }
}

export function SlideView({
  slide,
  theme,
  page,
  total,
  handle,
  series,
  mode = "feed",
  resolvedBg = null,
  typo = DEFAULT_TYPO,
  textAlign,
}: {
  slide: Slide;
  theme: ThemeName;
  page: number;
  total: number;
  handle: string;
  series?: string;
  mode?: LayoutMode;
  resolvedBg?: ResolvedBg;
  typo?: Typo;
  textAlign?: "start" | "center";
}) {
  return (
    <LayoutProvider mode={mode} textAlign={textAlign}>
      <TypoProvider typo={typo}>
        <SlideInner
          slide={slide}
          theme={theme}
          page={page}
          total={total}
          handle={handle}
          series={series}
          resolvedBg={resolvedBg}
        />
      </TypoProvider>
    </LayoutProvider>
  );
}

export function DocumentShell({ fontCss }: { fontCss: string }) {
  return (
    <html lang="ko">
      <head>
        <meta charSet="utf-8" />
        <style
          dangerouslySetInnerHTML={{
            __html: `
${fontCss}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: 100%;
  height: 100%;
  background: #000;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: geometricPrecision;
}
body, .card, .card * {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: geometricPrecision;
}
body { overflow: hidden; }
.greek {
  font-family: "${fonts.greek}", "${fonts.greekSans}", serif;
  font-style: normal;
}
.hebrew {
  font-family: "${fonts.hebrew}", "${fonts.hebrewSans}", serif;
  font-style: normal;
  direction: rtl;
  unicode-bidi: isolate;
}
[data-theme="paper"] .greek {
  font-family: "${fonts.greekSans}", sans-serif;
  font-weight: 900;
}
[data-theme="paper"] .hebrew {
  font-family: "${fonts.hebrewSans}", sans-serif;
  font-weight: 900;
}
`,
          }}
        />
      </head>
      <body />
    </html>
  );
}
