import type { Entry } from "./specs";

export const sizes = [
  { width: 1080, height: 1080, ratio: "1x1" },
  { width: 1080, height: 1350, ratio: "4x5" },
  { width: 1080, height: 1920, ratio: "9x16" },
  { width: 1200, height: 628, ratio: "1.91x1" },
];
export type Size = (typeof sizes)[number];
export const guides = {
  Feed: [5, 5, 5, 5],
  Stories: [14, 6, 35, 6],
  Reels: [14, 6, 35, 6],
  TikTok: [12, 17, 28, 5],
  Shorts: [10, 16, 26, 5],
};
export type Box = { x0: number; y0: number; x1: number; y1: number };
export function conflicts(box: Box, guide: number[]) {
  const [top, right, bottom, left] = guide;
  return (
    box.x0 < left ||
    box.y0 < top ||
    box.x1 > 100 - right ||
    box.y1 > 100 - bottom
  );
}

export type Layout = {
  size: Size;
  mode: string;
  x: number;
  y: number;
  color: string;
};
export function placement(width: number, height: number, layout: Layout) {
  const { size, x, y, mode } = layout;
  const scale = (mode === "Crop" ? Math.max : Math.min)(
    size.width / width,
    size.height / height,
  );
  const w = width * scale,
    h = height * scale;
  return {
    w,
    h,
    left: ((size.width - w) * x) / 100,
    top: ((size.height - h) * y) / 100,
  };
}

export function token(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 36)
    .replace(/^-+|-+$/g, "");
}
export function filename(
  parts: string[],
  index: number,
  ratio: string,
  extension = "jpg",
) {
  const [brand, angle, hook, version] = parts;
  return (
    [
      token(brand) || "creative",
      token(angle),
      extension === "jpg" ? "static" : "video",
      token(hook),
      token(version),
      String(index + 1).padStart(2, "0"),
      token(ratio.replace(".", "p")),
    ]
      .filter(Boolean)
      .join("_") +
    "." +
    extension
  );
}
export async function decode(entry: Entry) {
  const img = new Image();
  img.src = entry.url;
  await img.decode();
  return img;
}
export function draw(img: HTMLImageElement, layout: Layout) {
  const { size, mode, color } = layout;
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size.width, size.height);
  if (mode === "Blur") {
    const { left, top, w, h } = placement(img.naturalWidth, img.naturalHeight, {
      ...layout,
      mode: "Crop",
    });
    ctx.filter = "blur(28px)";
    ctx.drawImage(img, left - 84, top - 84, w + 168, h + 168);
    ctx.filter = "none";
  }
  const { left, top, w, h } = placement(
    img.naturalWidth,
    img.naturalHeight,
    layout,
  );
  ctx.drawImage(img, left, top, w, h);
  return canvas;
}
export const jpeg = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("JPEG export failed"))),
      "image/jpeg",
      0.93,
    ),
  );
export function download(blob: Blob, name: string) {
  const link = document.createElement("a");
  link.download = name;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export function thumbnail(img: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 16;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0, 16, 16);
  return ctx.getImageData(0, 0, 16, 16).data;
}
export function similarity(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Math.round(100 * (1 - Math.sqrt(sum / a.length) / 255));
}
function linear(channel: number) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
// Contrast proxy between the 10th and 90th percentiles of local luminance.
export function contrast(data: Uint8ClampedArray) {
  const lum: number[] = [];
  for (
    let i = 0;
    i < data.length;
    i += 4 * Math.max(1, Math.floor(data.length / 16000))
  ) {
    lum.push(
      0.2126 * linear(data[i]) +
        0.7152 * linear(data[i + 1]) +
        0.0722 * linear(data[i + 2]),
    );
  }
  lum.sort((a, b) => a - b);
  return +(
    (lum[Math.floor(lum.length * 0.9)] + 0.05) /
    (lum[Math.floor(lum.length * 0.1)] + 0.05)
  ).toFixed(1);
}
export function localContrast(canvas: HTMLCanvasElement, box: Box) {
  const ctx = canvas.getContext("2d")!;
  return contrast(
    ctx.getImageData(
      (box.x0 * canvas.width) / 100,
      (box.y0 * canvas.height) / 100,
      Math.max(1, ((box.x1 - box.x0) * canvas.width) / 100),
      Math.max(1, ((box.y1 - box.y0) * canvas.height) / 100),
    ).data,
  );
}
