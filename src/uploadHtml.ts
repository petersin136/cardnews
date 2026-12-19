import { ensureCommunityPoll } from "./platformProfiles.js";
import type { CoverSlide, Post } from "./types.js";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function copyBlock(id: string, label: string, text: string): string {
  const chars = text.length;
  return `
  <div class="copy-block">
    <div class="copy-head">
      <strong>${esc(label)}</strong>
      <span class="chars">${chars}자</span>
      <button type="button" data-copy="${esc(id)}">복사</button>
    </div>
    <pre id="${esc(id)}" class="copy-text">${esc(text)}</pre>
  </div>`;
}

function imgRow(folder: string, count: number): string {
  const items = Array.from({ length: count }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return `<img src="${folder}/${n}.png" alt="${n}" loading="lazy" />`;
  }).join("\n");
  return `<div class="thumbs">${items}</div>`;
}

export function buildUploadHtml(post: Post): string {
  const n = post.slides.length;
  const igCaption =
    post.channels.instagram.caption +
    "\n\n" +
    post.channels.instagram.hashtags
      .map((t) => `#${t.replace(/^#/, "")}`)
      .join(" ");

  const checklist = post.verify
    .map(
      (v) =>
        `<label class="check"><input type="checkbox" /> <span>${esc(v.claim)} — ${esc(v.how)}</span></label>`,
    )
    .join("\n");

  const threadBlocks = post.channels.threads.posts
    .map((text, i) =>
      copyBlock(`th-${i + 1}`, `Threads post_${i + 1}`, text),
    )
    .join("\n");

  const cover = post.slides.find((s) => s.type === "cover") as
    | CoverSlide
    | undefined;
  const poll = ensureCommunityPoll({
    pollQuestion: post.channels.community.pollQuestion,
    pollOptions: post.channels.community.pollOptions,
    coverTitle: cover?.title,
    series: post.series,
  });

  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>업로드 키트 — ${esc(post.id)}</title>
<style>
  :root {
    --bg: #121110;
    --panel: #1a1816;
    --text: #EDE6D8;
    --sub: #9A9184;
    --accent: #C49A45;
    --line: #2a2724;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: "Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.5;
    padding: 32px 20px 80px;
  }
  h1 { font-size: 22px; font-weight: 600; margin: 0 0 8px; }
  .meta { color: var(--sub); font-size: 14px; margin-bottom: 28px; }
  section {
    border-top: 1px solid var(--line);
    padding: 28px 0;
  }
  section h2 {
    font-size: 16px;
    font-weight: 600;
    margin: 0 0 14px;
    color: var(--accent);
  }
  .hint { color: var(--sub); font-size: 13px; margin: 0 0 12px; }
  .thumbs {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 14px;
  }
  .thumbs img {
    width: 96px;
    height: 120px;
    object-fit: cover;
    border-radius: 4px;
    background: #000;
  }
  video {
    width: min(240px, 100%);
    height: auto;
    border-radius: 6px;
    background: #000;
    margin-bottom: 14px;
    display: block;
  }
  .copy-block { margin-bottom: 14px; }
  .copy-head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 6px;
  }
  .copy-head strong { font-size: 13px; }
  .chars { color: var(--sub); font-size: 12px; }
  button {
    margin-left: auto;
    background: var(--accent);
    color: #121110;
    border: 0;
    border-radius: 4px;
    padding: 6px 12px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    font-family: inherit;
  }
  button:hover { filter: brightness(1.08); }
  button.ok { background: #3d7a4a; color: #fff; }
  pre.copy-text {
    margin: 0;
    padding: 12px 14px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 6px;
    white-space: pre-wrap;
    word-break: keep-all;
    overflow-wrap: anywhere;
    font-size: 15px;
    line-height: 1.55;
    color: var(--text);
    max-width: 20em;
    max-height: 280px;
    overflow: auto;
  }
  .check {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    margin: 8px 0;
    font-size: 13px;
    color: var(--sub);
  }
  .check input { margin-top: 3px; }
  .sq { width: 120px; height: 120px; object-fit: cover; border-radius: 4px; }
</style>
</head>
<body>
  <h1>업로드 키트</h1>
  <p class="meta">${esc(post.series)} · ${esc(post.id)}</p>

  <section>
    <h2>검증 체크리스트</h2>
    ${checklist}
  </section>

  <section>
    <h2>01 Instagram Feed</h2>
    <p class="hint">폴더: 01_instagram_feed/</p>
    ${imgRow("01_instagram_feed", n)}
    ${copyBlock("ig-caption", "캡션", igCaption)}
  </section>

  <section>
    <h2>02 Instagram Reels</h2>
    <p class="hint">폴더: 02_instagram_reels/</p>
    <video controls src="02_instagram_reels/reels.mp4"></video>
    ${copyBlock("reels-caption", "릴스 캡션", post.channels.reels.caption)}
  </section>

  <section>
    <h2>03 Threads</h2>
    <p class="hint">폴더: 03_threads/ — 글 중심. cover.png(선택) 1장만. post_2·3은 답글</p>
    ${
      post.channels.threads.attachCover === false
        ? ""
        : `<img class="sq" src="03_threads/cover.png" alt="cover" style="width:120px;height:150px;object-fit:cover;border-radius:4px;margin-bottom:14px;" />`
    }
    ${threadBlocks}
  </section>

  <section>
    <h2>04 Facebook</h2>
    <p class="hint">폴더: 04_facebook/</p>
    ${imgRow("04_facebook", n)}
    ${copyBlock("fb-post", "게시글", post.channels.facebook.post)}
  </section>

  <section>
    <h2>05 YouTube Shorts</h2>
    <p class="hint">폴더: 05_youtube_shorts/</p>
    <video controls src="05_youtube_shorts/shorts.mp4"></video>
    ${copyBlock("yt-title", "제목", post.channels.youtube.title)}
    ${copyBlock(
      "yt-desc",
      "설명",
      post.channels.youtube.description +
        (post.channels.youtube.hashtags.length
          ? "\n\n" +
            post.channels.youtube.hashtags
              .map((t) => `#${t.replace(/^#/, "")}`)
              .join(" ")
          : ""),
    )}
  </section>

  <section>
    <h2>06 YouTube Community</h2>
    <p class="hint">폴더: 06_youtube_community/ — 요약 카드 + Poll</p>
    <img class="sq" src="06_youtube_community/cover_square.png" alt="cover" />
    ${copyBlock("yt-comm", "커뮤니티 글", post.channels.community.text)}
    ${copyBlock("yt-poll-q", "투표 질문", poll.question)}
    ${copyBlock("yt-poll-opts", "투표 선택지", poll.options.join("\n"))}
  </section>

  <section>
    <h2>07 TikTok (1020)</h2>
    <p class="hint">폴더: 07_tiktok/ — 프리텐다드 굵은 고딕 · 빠른 템포</p>
    <video controls src="07_tiktok/tiktok.mp4"></video>
    ${copyBlock(
      "tt-caption",
      "틱톡 캡션",
      (post.channels.tiktok?.caption || "") +
        (post.channels.tiktok?.hashtags?.length
          ? "\n\n" +
            post.channels.tiktok.hashtags
              .map((t) => `#${t.replace(/^#/, "")}`)
              .join(" ")
          : ""),
    )}
  </section>

<script>
document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const id = btn.getAttribute("data-copy");
    const el = document.getElementById(id);
    const text = el ? el.textContent || "" : "";
    try {
      await navigator.clipboard.writeText(text);
      const prev = btn.textContent;
      btn.textContent = "복사됨";
      btn.classList.add("ok");
      setTimeout(() => {
        btn.textContent = prev;
        btn.classList.remove("ok");
      }, 1200);
    } catch (e) {
      const range = document.createRange();
      range.selectNodeContents(el);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      document.execCommand("copy");
      btn.textContent = "복사됨";
    }
  });
});
</script>
</body>
</html>
`;
}
