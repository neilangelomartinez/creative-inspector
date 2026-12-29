# Creative Inspector

[Open Creative Inspector](https://neilangelomartinez.github.io/creative-inspector/) · [Contributing](CONTRIBUTING.md) · [License](LICENSE)

Check campaign images and videos before launch. Pick **Try a sample creative** for a local demo, or drop a batch of files onto the page. Click a filename to review its dimensions, aspect ratio, file size, naming and placement checks. Switch on a safe-zone overlay to spot text that might sit behind controls. Export the full batch as CSV, including unreadable files.

All media stays in your browser. There is no account, telemetry, remote AI or upload service. The app loads its own code and fonts from the host. Links to placement guides open external websites. Clearing a batch or reloading releases the local previews. Downloaded reports contain filenames and should be treated accordingly.

![Creative Inspector showing a Gifty PH sample with placement checks](docs/preview.png)

## Try a workflow

1. [Load the two Gifty PH samples](https://neilangelomartinez.github.io/creative-inspector/?demo=gifty) or add a folder. Folder drops depend on browser support.
2. Choose one of seven preview layouts. Compare Fill and Fit, adjust the caption and button, and check the safe zone. The controls and margins are illustrative.
3. Open **Creative studio**. Position an image with Crop, Pad or Blur. Save a named JPEG or export a ZIP at one or all four sizes (1080 × 1080, 1080 × 1350, 1080 × 1920 and 1200 × 628). ZIP export skips videos and unreadable files. Video downloads preserve the source bytes.
4. Select **Scan text** for local English OCR on the rendered still. The first scan downloads about 7 MB of self-hosted code and model data. Mark a logo region manually to check placement. Word coverage, text size at 360 px, contrast, logo overlap and image similarity are estimates. Review the actual output before use.
5. Filter **Batch compatibility** by placement or status. Export matching files to CSV or download an HTML report with image thumbnails and video metadata. Open the report locally to print or save as PDF. Treat reports as copies of potentially private media.

Select **Quick tour** for a walkthrough or **Filipino** for translated controls and instructions. Some technical messages and exported fields stay in English.

[Release history](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [Contribute](CONTRIBUTING.md) · [Security](SECURITY.md)

## What gets checked

**Fits checks** means the file meets this tool’s selected checks. **Review** means a recommendation or estimate deserves attention. **Outside limits** flags a measured conflict with a selected technical limit. Each placement has a different scope. These checks cannot predict approval or replace a preview in Ads Manager.

| Placement and official guide | Checks |
| --- | --- |
| [Meta Facebook feed](https://business-auth.facebook.com/business/ads-guide/update/image) | Image size, minimum width, 4:5 minimum height, recommended format and ratio |
| [Instagram Feed](https://business-auth.facebook.com/business/ads-guide/update/image/instagram-feed/outcome-leads/on-ad) | Image format, file size, width and 4:5 framing |
| [Instagram Stories](https://business-auth.facebook.com/business/ads-guide/update/image/instagram-story/traffic/website) | Image format, file size, width and 9:16 framing |
| [TikTok Non-Spark](https://ads.tiktok.com/resources/help/article/tiktok-auction-in-feed-ads?lang=en) | Supported video container subset, dimensions, file size, duration and estimated bitrate |
| [Google responsive display](https://support.google.com/google-ads/answer/7005917) | Square and landscape image dimensions, size and format guidance |
| [YouTube Shorts ads](https://support.google.com/google-ads/answer/16041383) | Vertical framing and duration recommendations only. Ads of 60 seconds or longer are flagged for review. |
| [Instagram Reels ads](https://business-auth.facebook.com/business/ads-guide/update/video/instagram-reels) | File size, width by duration, duration, video container, framing and H.264 guidance |
| [LinkedIn single image](https://business.linkedin.com/advertise/ads/sponsored-content/single-image-ads/specs) | Image dimensions, size, format, recommended ratios and mobile-only vertical delivery |

Guides reviewed 29 December 2026. Rules in [src/specs.ts](src/specs.ts) use a 1% ratio tolerance and decimal MB. The Reels overlay for a 9:16 frame leaves 14% at the top, 35% at the bottom and 6% along each side. The center 80% overlay is a visual aid. Check live previews for cropping, captions and device-specific controls. File naming uses a suggested lowercase convention, independent of platform rules.

### Formats and limitations

- Images use the browser's own decoder for JPEG, PNG, GIF and WebP. Animated images receive only still-image checks.
- Video metadata is read locally with [Mediabunny](https://github.com/Vanilagy/mediabunny) for MP4, MOV, WebM and MKV containers. Some codecs can be inspected even when browser playback fails. FPS and bitrate estimates sample up to 180 video packets. They may differ from whole-file averages.
- Audio, legal rights, policy compliance, campaign settings and interpretation of visual content are outside scope. Large batches and very high resolution files can consume substantial device memory. The app processes files sequentially.

## Develop locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local Vite URL with the `/creative-inspector/` path. Run `npm test` for rule and CSV tests, then `npm run build` to type-check and build the static site into `dist/`.

For the optional browser suite, install Chrome and FFmpeg with libx264. Run `npm run preview -- --port 4239` after building, then `npm run test:browser` in another terminal. It generates synthetic media, checks mobile through desktop layouts, runs axe, verifies the video readout, downloads a report and checks for external requests. Test artifacts stay under `node_modules/.qa/`.

## License

The app is MIT licensed. See [third-party notices](public/third-party.txt) and [Studio notices](public/studio-licenses.txt) for dependency licenses. The application is independent of the advertising platforms.

## Gifty PH examples

[Inspect both ad concepts](https://neilangelomartinez.github.io/creative-inspector/?demo=gifty). The two AI-generated examples use a 1080 × 1350 anniversary layout and a 1080 × 1080 family layout for Neil’s personalized song brand. They illustrate placement checks and carry no campaign performance claims. The MIT license covers the software. Gifty PH branding and promotional examples are excluded.
