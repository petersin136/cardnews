import React from "react";
import { useLayout } from "./LayoutContext.js";
import { ts } from "./layoutMode.js";
import { fonts, type ThemeColors } from "./theme.js";
import { scaleSubPx } from "./typo.js";
import { useTypo } from "./TypoContext.js";

/** " → “ ” , ' → ‘ ’ */
export function curlyQuotes(input: string): string {
  let out = "";
  let doubleOpen = true;
  let singleOpen = true;
  for (const ch of input) {
    if (ch === '"') {
      out += doubleOpen ? "\u201C" : "\u201D";
      doubleOpen = !doubleOpen;
    } else if (ch === "'") {
      out += singleOpen ? "\u2018" : "\u2019";
      singleOpen = !singleOpen;
    } else {
      out += ch;
    }
  }
  return out;
}

function wrapScripts(text: string, keyPrefix: string): React.ReactNode[] {
  const pieces: React.ReactNode[] = [];
  let i = 0;
  let key = 0;
  const combined = /([\u0370-\u03FF\u1F00-\u1FFF]+)|([\u0590-\u05FF]+)/g;
  let m: RegExpExecArray | null;
  while ((m = combined.exec(text)) !== null) {
    if (m.index > i) {
      pieces.push(
        <React.Fragment key={`${keyPrefix}-t${key++}`}>
          {text.slice(i, m.index)}
        </React.Fragment>,
      );
    }
    if (m[1]) {
      pieces.push(
        <span className="greek" key={`${keyPrefix}-g${key++}`}>
          {m[1]}
        </span>,
      );
    } else if (m[2]) {
      pieces.push(
        <span className="hebrew" dir="rtl" key={`${keyPrefix}-h${key++}`}>
          {m[2]}
        </span>,
      );
    }
    i = m.index + m[0].length;
  }
  if (i < text.length) {
    pieces.push(
      <React.Fragment key={`${keyPrefix}-t${key++}`}>
        {text.slice(i)}
      </React.Fragment>,
    );
  }
  return pieces.length > 0
    ? pieces
    : [<React.Fragment key={`${keyPrefix}-empty`}>{text}</React.Fragment>];
}

/** `\n` → 줄바꿈, `[텍스트]` → accentText(+굵기), 원어 자동 span, 따옴표 변환 */
export function parseMarkup(
  raw: string,
  accent: string,
  accentWeight?: number,
): React.ReactNode[] {
  const quoted = curlyQuotes(raw);
  const lines = quoted.split("\n");
  const nodes: React.ReactNode[] = [];

  lines.forEach((line, lineIndex) => {
    if (lineIndex > 0) {
      nodes.push(<br key={`br-${lineIndex}`} />);
    }
    const parts = line.split(/(\[[^\]]+\])/g);
    parts.forEach((part, partIndex) => {
      if (!part) return;
      const accentMatch = part.match(/^\[([^\]]+)\]$/);
      const key = `${lineIndex}-${partIndex}`;
      if (accentMatch) {
        nodes.push(
          <span
            key={key}
            style={{
              color: accent,
              fontWeight: accentWeight ?? undefined,
            }}
          >
            {wrapScripts(accentMatch[1], key)}
          </span>,
        );
      } else {
        nodes.push(
          <React.Fragment key={key}>{wrapScripts(part, key)}</React.Fragment>,
        );
      }
    });
  });

  return nodes;
}

export function RichText({
  text,
  colors,
  style,
}: {
  text: string;
  colors: ThemeColors;
  style?: React.CSSProperties;
}) {
  const accent = colors.accentText ?? colors.accent;
  const weight = colors.accentText && colors.accentText !== colors.accent ? 700 : undefined;
  return <span style={style}>{parseMarkup(text, accent, weight)}</span>;
}

export function Lead({
  text,
  colors,
  marginBottom,
}: {
  text?: string;
  colors: ThemeColors;
  marginBottom: number;
}) {
  const L = useLayout();
  const typo = useTypo();
  if (!text) return null;
  return (
    <div
      style={{
        fontFamily: fonts.label,
        fontSize: scaleSubPx(ts("lead", L.fontScale), typo),
        fontWeight: 600,
        color: colors.accent,
        lineHeight: 1.35,
        marginBottom,
        wordBreak: "keep-all",
      }}
      data-check-clip
    >
      <RichText text={text} colors={colors} />
    </div>
  );
}
