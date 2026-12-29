import { t as tr } from "./i18n";
import { useState, type ReactNode } from "react";
import {
  Heart,
  MessageCircle,
  MoreHorizontal,
  Share2,
  Bookmark,
  ThumbsUp,
  ChevronRight,
  X,
  Frame,
} from "lucide-react";
import type { Asset } from "./specs";

const frames = [
  { name: "Facebook Feed", ratio: 4 / 5, inset: "5%", accent: "#6a9bfd" },
  { name: "Instagram Feed", ratio: 4 / 5, inset: "5%", accent: "#ff9dc7" },
  {
    name: "Instagram Stories",
    ratio: 9 / 16,
    inset: "14% 6% 35%",
    accent: "#ff9dc7",
  },
  {
    name: "Instagram Reels",
    ratio: 9 / 16,
    inset: "14% 6% 35%",
    accent: "#ff9dc7",
  },
  { name: "TikTok", ratio: 9 / 16, inset: "12% 17% 28% 5%", accent: "#80eee5" },
  {
    name: "YouTube Shorts",
    ratio: 9 / 16,
    inset: "10% 16% 26% 5%",
    accent: "#ff857a",
  },
  { name: "LinkedIn", ratio: 1.91, inset: "5%", accent: "#8bcaff" },
];

export default function Simulator({
  asset,
  children,
}: {
  asset: Asset;
  children: ReactNode;
}) {
  const [layout, setLayout] = useState("Original");
  const [zone, setZone] = useState("Off");
  const [caption, setCaption] = useState("A first look at our new collection.");
  const [cta, setCta] = useState("Learn more");
  const [fit, setFit] = useState("Fill");
  const [position, setPosition] = useState(50);
  const frame = frames.find((f) => f.name === layout);
  const full = frame?.ratio === 9 / 16;
  const stories = layout === "Instagram Stories";
  const photo = layout === "Instagram Feed";
  const source = asset.width / asset.height;
  const target = frame?.ratio || source;
  const inset =
    zone === "Placement guide"
      ? frame?.inset
      : zone === "Reels"
        ? "14% 6% 35%"
        : zone === "Center 80%"
          ? "10%"
          : undefined;
  const identity = (
    <div className="sim-user">
      <span>AC</span>
      <div>
        Acorn Studio<small>Sponsored</small>
      </div>
      {stories ? <X /> : <MoreHorizontal />}
    </div>
  );
  const ctaChip = (
    <div className="sim-action" style={{ background: frame?.accent }}>
      {cta}
      <ChevronRight size={16} />
    </div>
  );
  return (
    <>
      <div className="sim-options">
        <label>
          {tr("Placement preview")}
          <select
            aria-label={tr("Placement preview")}
            value={layout}
            onChange={(e) => {
              setLayout(e.target.value);
              setZone(
                e.target.value === "Original" ? "Off" : "Placement guide",
              );
              setPosition(50);
            }}
          >
            <option value="Original">Original</option>
            {frames.map((f) => (
              <option key={f.name} value={f.name}>
                {f.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>
            <Frame size={14} /> {tr("Safe zone")}
          </span>
          <select
            aria-label={tr("Safe zone")}
            value={zone}
            onChange={(e) => setZone(e.target.value)}
          >
            <option value="Off">{tr("Off")}</option>
            {frame && (
              <option value="Placement guide">{tr("Placement guide")}</option>
            )}
            <option value="Reels">Reels</option>
            <option value="Center 80%">Center 80%</option>
          </select>
        </label>
      </div>
      <div className="stage">
        <div
          className={frame ? "sim-device" : ""}
          style={{
            width: frame
              ? full
                ? "min(100%,284px)"
                : "min(100%,360px)"
              : "min(100%, " + Math.max(1, 390 * target) + "px)",
          }}
        >
          {frame && !full && (
            <div aria-hidden="true">
              {identity}
              {!photo && <div className="sim-caption">{caption}</div>}
            </div>
          )}
          <div className="sim-crop" style={{ aspectRatio: String(target) }}>
            <div
              className={
                "sim-media " + (frame && fit === "Fill" ? "sim-fill" : "")
              }
              style={{ "--position": position + "%" } as React.CSSProperties}
            >
              {children}
            </div>
            {inset && <div className="safe" style={{ inset }} />}
            {full && (
              <div className="sim-over" aria-hidden="true">
                {stories ? (
                  <>
                    <div className="sim-progress" />
                    {identity}
                  </>
                ) : (
                  <b>{layout}</b>
                )}
                {!stories && (
                  <div className="sim-rail">
                    {layout === "YouTube Shorts" ? <ThumbsUp /> : <Heart />}
                    <MessageCircle />
                    {layout === "TikTok" && <Bookmark />}
                    <Share2 />
                  </div>
                )}
                <div className="sim-bottom">
                  {!stories && <strong>@acornstudio · Ad</strong>}
                  <div className="sim-caption">{caption}</div>
                  {ctaChip}
                </div>
              </div>
            )}
          </div>
          {frame && !full && (
            <div aria-hidden="true">
              {ctaChip}
              <div className="sim-icons">
                {photo ? <Heart /> : <ThumbsUp />}
                <MessageCircle />
                <Share2 />
                {photo && <Bookmark />}
              </div>
              {photo && <div className="sim-caption">{caption}</div>}
            </div>
          )}
        </div>
      </div>
      {frame && (
        <>
          <div className="sim-options">
            <label>
              {tr("Crop")}
              <select value={fit} onChange={(e) => setFit(e.target.value)}>
                <option value="Fill">{tr("Fill")}</option>
                <option value="Fit">{tr("Fit")}</option>
              </select>
            </label>
            <label>
              {tr("Button")}
              <select value={cta} onChange={(e) => setCta(e.target.value)}>
                <option value="Learn more">Learn more</option>
                <option value="Shop now">Shop now</option>
                <option value="Book now">Book now</option>
                <option value="Send message">Send message</option>
              </select>
            </label>
            {fit === "Fill" && Math.abs(source - target) > 0.001 && (
              <label>
                Shift {source > target ? "horizontally" : "vertically"}
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={position}
                  onChange={(e) => setPosition(Number(e.target.value))}
                />
              </label>
            )}
            <label className="sim-caption-input">
              {tr("Caption")}
              <input
                type="text"
                value={caption}
                maxLength={140}
                onChange={(e) => setCaption(e.target.value)}
              />
            </label>
          </div>
          <small>
            {tr("Illustrative preview only.")}{" "}
            {fit === "Fill"
              ? tr("Fill crops the creative.")
              : tr("Fit shows the full creative with padding.")}{" "}
            {tr(
              "Check actual controls in the platform preview. Source files stay unchanged.",
            )}
          </small>
        </>
      )}
      {inset && (
        <small>
          Dashed guide ·{" "}
          {inset === "10%"
            ? "10% on each side"
            : inset === "5%"
              ? "5% on each side"
              : inset === "14% 6% 35%"
                ? "14% top, 6% sides, 35% bottom"
                : "Top, right, bottom, left · " + inset}
          . Keep important text and logos inside. Guides are approximate.
        </small>
      )}
    </>
  );
}
