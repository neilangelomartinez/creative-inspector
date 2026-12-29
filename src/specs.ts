export type Kind = "Image" | "Video";
export interface Asset {
  name: string;
  bytes: number;
  kind: Kind;
  width: number;
  height: number;
  format: string;
  seconds?: number;
  codec?: string;
  fps?: number;
  kbps?: number;
}
export type Entry = { file: File; url: string; asset?: Asset; error?: string };
interface Placement {
  label: string;
  type: Kind;
  link: string;
  spec: string;
  ratios: number[];
  limits: (a: Asset) => string[];
  tips?: (a: Asset) => string[];
}
const min = (a: Asset, w: number, h: number) =>
  a.width < w || a.height < h
    ? [h ? "Minimum " + w + " × " + h + " px" : "Minimum width " + w + " px"]
    : [];
const max = (a: Asset, w: number, h: number) =>
  a.width > w || a.height > h ? ["Maximum " + w + " × " + h + " px"] : [];
const size = (a: Asset, mb: number) =>
  a.bytes > mb * 1e6 ? ["Maximum " + mb + " MB"] : [];
const match = (a: Asset, ratio: number) =>
  Math.abs(a.width / a.height / ratio - 1) <= 0.01;
const ext = (a: Asset, types: string[]) =>
  types.includes(a.format) ? [] : ["Use " + types.join(" or ")];
const image = ["JPG", "PNG"],
  video = ["MP4", "MOV"];
export const placements: Placement[] = [
  {
    label: "Meta Ads",
    type: "Image",
    link: "https://business-auth.facebook.com/business/ads-guide/update/image",
    spec: "Facebook feed · 4:5",
    ratios: [0.8],
    limits: (a) => [...size(a, 30), ...min(a, 600, match(a, 0.8) ? 750 : 0)],
    tips: (a) => ext(a, image),
  },
  {
    label: "TikTok Ads",
    type: "Video",
    link: "https://ads.tiktok.com/resources/help/article/tiktok-auction-in-feed-ads?lang=en",
    spec: "Non-Spark · 9:16, 1:1, 16:9",
    ratios: [9 / 16, 1, 16 / 9],
    limits: (a) => [
      ...size(a, 500),
      ...ext(a, video),
      ...((a.seconds ?? 0) > 600 ? ["Maximum 10 minutes"] : []),
      ...(match(a, 1)
        ? min(a, 640, 640)
        : a.width < a.height
          ? min(a, 540, 960)
          : min(a, 960, 540)),
    ],
    tips: (a) => (!a.kbps || a.kbps < 516 ? ["Verify at least 516 kbps"] : []),
  },
  {
    label: "Google Ads",
    type: "Image",
    link: "https://support.google.com/google-ads/answer/7005917",
    spec: "Responsive display · 1:1, 1.91:1",
    ratios: [1, 1.91],
    limits: (a) => [
      ...size(a, 5.12),
      ...(match(a, 1) ? min(a, 300, 300) : min(a, 600, 314)),
    ],
    tips: (a) => ext(a, image),
  },
  {
    label: "YouTube Shorts",
    type: "Video",
    link: "https://support.google.com/google-ads/answer/16041383",
    spec: "Shorts ads · 9:16",
    ratios: [9 / 16],
    limits: () => [],
    tips: (a) => ((a.seconds ?? 0) >= 60 ? ["Aim for under 60 seconds"] : []),
  },
  {
    label: "Instagram Reels",
    type: "Video",
    link: "https://business-auth.facebook.com/business/ads-guide/update/video/instagram-reels",
    spec: "Reels ads · 9:16",
    ratios: [9 / 16],
    limits: (a) => [
      ...size(a, 4000),
      ...((a.seconds ?? 0) > 900 ? ["Maximum 15 minutes"] : []),
      ...(a.width < ((a.seconds ?? 0) < 30 ? 250 : 500)
        ? ["Minimum width " + ((a.seconds ?? 0) < 30 ? 250 : 500) + " px"]
        : []),
    ],
    tips: (a) => [
      ...ext(a, video),
      ...(a.codec !== "avc" ? ["Prefer H.264 video"] : []),
    ],
  },
  {
    label: "LinkedIn Ads",
    type: "Image",
    link: "https://business.linkedin.com/advertise/ads/sponsored-content/single-image-ads/specs",
    spec: "Single image · 1:1, 1.91:1, 4:5",
    ratios: [1, 1.91, 0.8],
    limits: (a) => [
      ...size(a, 5),
      ...(match(a, 1)
        ? [...min(a, 360, 360), ...max(a, 4320, 4320)]
        : a.width < a.height
          ? [...min(a, 360, 640), ...max(a, 2430, 4320)]
          : [...min(a, 640, 360), ...max(a, 7680, 4320)]),
    ],
    tips: (a) => [
      ...ext(a, [...image, "GIF"]),
      ...(a.width < a.height ? ["Mobile only"] : []),
    ],
  },
  {
    label: "Instagram Feed",
    type: "Image",
    spec: "Feed image · 4:5",
    ratios: [0.8],
    link: "https://business-auth.facebook.com/business/ads-guide/update/image/instagram-feed/outcome-leads/on-ad",
    limits: (a) => [...size(a, 30), ...min(a, 500, 0)],
    tips: (a) => ext(a, image),
  },
  {
    label: "Instagram Stories",
    type: "Image",
    spec: "Story image · 9:16",
    ratios: [9 / 16],
    link: "https://business-auth.facebook.com/business/ads-guide/update/image/instagram-story/traffic/website",
    limits: (a) => [...size(a, 30), ...min(a, 500, 0)],
    tips: (a) => ext(a, image),
  },
];
export function inspect(a: Asset, p: Placement) {
  if (a.kind !== p.type)
    return {
      status: "Other format",
      notes: ["Check applies to " + p.type.toLowerCase() + " files"],
    };
  const issues = p.limits(a);
  const notes = [
    ...issues,
    ...(p.ratios.some((r) => match(a, r))
      ? []
      : ["Review framing for " + p.spec]),
    ...(p.tips?.(a) ?? []),
  ];
  return {
    status: issues.length
      ? "Outside limits"
      : notes.length
        ? "Review"
        : "Fits checks",
    notes,
  };
}
export function naming(name: string) {
  return /^[a-z0-9]+([-_][a-z0-9]+)*\.[a-z0-9]+$/.test(name)
    ? "Fits convention"
    : "Use lowercase letters, numbers and single dashes or underscores, e.g. launch_v2.mp4";
}
export function ratio(a: Asset) {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const d = gcd(a.width, a.height);
  return a.width / d > 100 || a.height / d > 100
    ? (a.width / a.height).toFixed(2) + ":1"
    : a.width / d + ":" + a.height / d;
}
const quote = (s: string | number | undefined) => {
  const t = String(s ?? "");
  return (
    '"' +
    (/^\s*[=+@-]|^[\r\n\t]/.test(t) ? "'" : "") +
    t.replaceAll('"', '""') +
    '"'
  );
};
export function csv(rows: Entry[]) {
  return [
    [
      "File",
      "Read error",
      "Naming",
      "Format",
      "Bytes",
      "Width",
      "Height",
      "Ratio",
      "Seconds",
      "Video codec",
      "Sample FPS",
      "Sample kbps",
      ...placements.map((p) => p.label),
    ],
    ...rows.map(({ file, error, asset: a }) => [
      fileLabel(file),
      error,
      naming(file.name),
      a?.format,
      file.size,
      a?.width,
      a?.height,
      a && ratio(a),
      a?.seconds,
      a?.codec,
      a?.fps,
      a?.kbps,
      ...placements.map((p) => {
        if (!a) return "";
        const { status, notes } = inspect(a, p);
        return [status, ...notes].join(" / ");
      }),
    ]),
  ]
    .map((row) => row.map(quote).join(","))
    .join("\r\n");
}

export const statuses = [
  "All files",
  "Flagged",
  "Outside limits",
  "Review",
  "Fits checks",
  "Unreadable",
];
export function fileLabel(file: File) {
  return file.webkitRelativePath || file.name;
}
export function matchesFilter(
  row: Entry,
  columns: Placement[],
  filter: string,
) {
  if (!row.asset)
    return (
      !!row.error && ["All files", "Flagged", "Unreadable"].includes(filter)
    );
  const asset = row.asset;
  const applicable = columns
    .filter((p) => p.type === asset.kind)
    .map((p) => inspect(asset, p).status);
  if (!applicable.length) return false;
  if (filter === "All files") return true;
  if (filter === "Fits checks") return applicable.every((s) => s === filter);
  if (filter === "Flagged") return applicable.some((s) => s !== "Fits checks");
  return applicable.includes(filter);
}
