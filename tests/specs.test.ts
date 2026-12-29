import { expect, test } from "vitest";
import {
  csv,
  inspect,
  naming,
  placements,
  ratio,
  type Asset,
} from "../src/specs";
const image: Asset = {
  name: "a.jpg",
  bytes: 1000,
  kind: "Image",
  width: 1200,
  height: 1200,
  format: "JPG",
};
const video: Asset = {
  ...image,
  kind: "Video",
  format: "MP4",
  width: 1080,
  height: 1920,
  seconds: 30,
  kbps: 1500,
  codec: "avc",
};
const [meta, tiktok, google, shorts, reels, linkedin] = placements;

test("reports reduced frame ratios and common display sizes", () => {
  expect(ratio(video)).toBe("9:16");
  expect(ratio({ ...image, height: 628 })).toBe("1.91:1");
});
test("separates Meta guidance and limits", () => {
  expect(inspect(image, meta).status).toBe("Review");
  expect(inspect({ ...image, width: 600, height: 750 }, meta).status).toBe(
    "Fits checks",
  );
  expect(inspect({ ...image, bytes: 30_000_001 }, meta).status).toBe(
    "Outside limits",
  );
});
test("TikTok accepts supported aspect ratios at the boundary", () => {
  for (const [width, height] of [
    [540, 960],
    [960, 540],
    [640, 640],
  ]) {
    expect(
      inspect(
        { ...video, width, height, seconds: 600, bytes: 500_000_000 },
        tiktok,
      ).status,
    ).toBe("Fits checks");
  }
  expect(inspect({ ...video, width: 539, height: 960 }, tiktok).status).toBe(
    "Outside limits",
  );
  expect(inspect({ ...video, kbps: undefined }, tiktok).status).toBe("Review");
});
test("Google responsive images use exact minimum size", () => {
  expect(inspect({ ...image, width: 600, height: 314 }, google).status).toBe(
    "Fits checks",
  );
  expect(inspect({ ...image, width: 299, height: 299 }, google).status).toBe(
    "Outside limits",
  );
});
test("longer Shorts are not hard failures", () => {
  expect(inspect({ ...video, seconds: 75 }, shorts).status).toBe("Review");
  expect(inspect(image, shorts).status).toBe("Other format");
});
test("Reels minimum changes at 30 seconds", () => {
  const small = { ...video, width: 270, height: 480 };
  expect(inspect(small, reels).status).toBe("Outside limits");
  expect(inspect({ ...small, seconds: 29.99 }, reels).status).toBe(
    "Fits checks",
  );
});
test("LinkedIn vertical images have mobile-only guidance", () => {
  expect(inspect({ ...image, width: 960 }, linkedin).notes).toContain(
    "Mobile only",
  );
  expect(inspect({ ...image, bytes: 5_000_001 }, linkedin).status).toBe(
    "Outside limits",
  );
});
test("convention and quoting protect CSV exports", () => {
  expect(naming("autumn_v3.png")).toBe("Fits convention");
  expect(naming("final copy!.JPG")).not.toBe("Fits convention");
  const result = csv([
    { file: new File([], '=1+"2",x.jpg'), asset: image, url: "" },
  ]);
  expect(result).toContain(`"'=1+""2"",x.jpg"`);
  expect(result).toContain("Fits checks");
});

import { matchesFilter } from "../src/specs";
import { acceptedMedia } from "../src/read";
import { visualReport } from "../src/report";
test("filters across applicable placements only", () => {
  const row = { asset: video, file: new File(["data"], "video.mp4"), url: "" };
  expect(matchesFilter(row, placements, "Fits checks")).toBe(true);
  expect(matchesFilter(row, [meta], "All files")).toBe(false);
  expect(matchesFilter(row, [meta], "Flagged")).toBe(false);
  expect(
    matchesFilter(
      { ...row, asset: { ...video, width: 100 } },
      [reels],
      "Outside limits",
    ),
  ).toBe(true);
  expect(
    matchesFilter(
      { ...row, asset: undefined, error: "Empty" },
      [reels],
      "Flagged",
    ),
  ).toBe(true);
  expect(matchesFilter({ ...row, asset: image }, [meta], "Review")).toBe(true);
});
test("Instagram image guidance and folder extensions", () => {
  const [, , , , , , feed, story] = placements;
  expect(inspect({ ...image, width: 1080, height: 1350 }, feed).status).toBe(
    "Fits checks",
  );
  expect(inspect({ ...image, width: 1080, height: 1920 }, story).status).toBe(
    "Fits checks",
  );
  expect(inspect({ ...image, width: 499 }, feed).status).toBe("Outside limits");
  expect(acceptedMedia(new File([], "clip.MOV"))).toBe(true);
  expect(acceptedMedia(new File([], ".thumbnails.jpg"))).toBe(false);
  expect(acceptedMedia(new File([], "notes.txt"))).toBe(false);
});
test("reports escape file and error text", async () => {
  const report = await visualReport([
    { file: new File([], "<b>.png"), url: "", error: "Try a <new> image" },
  ]);
  const html = await report.text();
  expect(html).toContain("&lt;b&gt;.png");
  expect(html).toContain("Try a &lt;new&gt; image");
});
