import fs from "node:fs";
import sharp from "sharp";
import { CARD_MASTER_SHARPEN } from "./bgFilter.js";

/** 1080p 캡처 PNG를 샤픈한다. 크기가 다르면 lanczos3로 맞춘다. */
export async function masterCardPng(
  file: string,
  outW?: number,
  outH?: number,
): Promise<void> {
  const tmp = `${file}.master.png`;
  let pipeline = sharp(file).sharpen(CARD_MASTER_SHARPEN);
  if (outW && outH) {
    pipeline = pipeline.resize(outW, outH, {
      kernel: sharp.kernel.lanczos3,
      fit: "fill",
    });
  }
  await pipeline
    .png({
      compressionLevel: 6,
      adaptiveFiltering: true,
      palette: false,
    })
    .toFile(tmp);
  fs.renameSync(tmp, file);
}
