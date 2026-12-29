import { t, useLanguage } from "./i18n";
import { useEffect, useMemo, useState } from "react";
import { Download, ScanText, PackageOpen } from "lucide-react";
import type { Entry } from "./specs";
import {
  sizes,
  filename,
  guides,
  conflicts,
  decode,
  draw,
  download,
  jpeg,
  thumbnail,
  similarity,
  localContrast,
  type Layout,
  type Box,
} from "./studioTools";
import "./studio.css";

type Props = { rows: Entry[]; selected: number };
type Words = Awaited<ReturnType<typeof import("./studioOCR").recognize>>;
const first: Layout = {
  size: sizes[1],
  mode: "Crop",
  color: "#ffffff",
  x: 50,
  y: 50,
};
const styleBox = ({ x0, y0, x1, y1 }: Box) => ({
  left: x0 + "%",
  top: y0 + "%",
  width: x1 - x0 + "%",
  height: y1 - y0 + "%",
});
const presets = Object.keys(guides) as (keyof typeof guides)[];

function Checks({ canvas }: { canvas: HTMLCanvasElement }) {
  const [words, setWords] = useState<Words>();
  const [scan, setScan] = useState("");
  const [guide, setGuide] = useState<keyof typeof guides>(
    canvas.height / canvas.width > 1.5 ? "Reels" : "Feed",
  );
  const [logo, setLogo] = useState<number[]>([8, 8, 23, 8]);
  const [marked, setMarked] = useState(false);
  const [x, y, w, h] = logo;
  const area = { x0: x, y0: y, x1: x + w, y1: y + h };
  const margins = guides[guide];
  const [top, right, bottom, left] = margins;
  const risky = words?.filter((word) => conflicts(word.box, margins)) || [];
  const weak = words?.filter((word) => word.contrast < 3) || [];
  const tiny =
    words?.filter(
      (word) =>
        (((word.box.y1 - word.box.y0) * canvas.height) / canvas.width) * 3.6 <
        10,
    ) || [];
  const density = words?.reduce(
    (total, { box: b }) => total + ((b.x1 - b.x0) * (b.y1 - b.y0)) / 100,
    0,
  );
  async function analyze() {
    setScan("Reading text on this device…");
    try {
      const { recognize } = await import("./studioOCR");
      setWords(await recognize(canvas));
      setScan("");
    } catch {
      setScan("Analysis failed. Check the model download and try again.");
    }
  }
  return (
    <div className="st-check">
      <div
        className="st-frame"
        style={{ aspectRatio: canvas.width + "/" + canvas.height }}
      >
        <div
          ref={(el) => {
            if (el) el.replaceChildren(canvas);
          }}
        />
        <i style={{ inset: margins.map((m) => m + "%").join(" ") }} />
        {marked && <b style={styleBox(area)} />}
        {words?.map((word, i) => (
          <span
            key={i}
            className={conflicts(word.box, margins) ? "warn" : ""}
            style={styleBox(word.box)}
          />
        ))}
      </div>
      <label>
        {t("Preview guide")}
        <select
          value={guide}
          onChange={(e) => setGuide(e.target.value as keyof typeof guides)}
        >
          {presets.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>
      <small>
        {t("Illustrative margins only. Overlays stay out of downloads.")}
      </small>
      <div className="st-actions">
        <button disabled={scan.startsWith("Reading")} onClick={analyze}>
          <ScanText />
          {t("Scan text")}
        </button>
        <button aria-pressed={marked} onClick={() => setMarked(!marked)}>
          {t("Mark logo")}
        </button>
      </div>
      <small>
        {t(
          "English OCR uses a local model loaded on demand. Estimates apply to the current crop.",
        )}
      </small>
      <div role="status">{scan}</div>
      {marked && (
        <fieldset>
          <legend>{t("Logo region (%)")}</legend>
          <div className="st-fields">
            {["Left", "Top", "Width", "Height"].map((label, i) => (
              <label key={i}>
                {t(label)} {logo[i]}
                <input
                  type="range"
                  min={i < 2 ? 0 : 1}
                  max={100 - logo[(i + 2) % 4]}
                  value={logo[i]}
                  onChange={(e) =>
                    setLogo(
                      logo.map((v, j) =>
                        i === j ? Number(e.target.value) : v,
                      ),
                    )
                  }
                />
              </label>
            ))}
          </div>
          <p>
            {t(
              conflicts(area, margins)
                ? "Logo crosses the guide"
                : "Logo inside guide",
            )}{" "}
            · {localContrast(canvas, area)}:1 regional contrast
          </p>
        </fieldset>
      )}
      {words && (
        <div aria-live="polite">
          {!words.length ? (
            <p>{t("No confident words detected. Check visually.")}</p>
          ) : (
            <>
              <p>
                {words.length} words · ~{Math.min(100, density || 0).toFixed(1)}
                % text box coverage
              </p>
              <p>
                {risky.length} outside guide · {tiny.length} small ·{" "}
                {weak.length} low contrast
              </p>
              {risky.length > 0 && (
                <small>
                  Outside guide: {risky.map((w) => w.text).join(" ")}
                </small>
              )}
              <details>
                <summary>{t("Detected text and method")}</summary>
                <p>{words.map((w) => w.text).join(" ")}</p>
                <small>
                  Small means under 10 px high at 360 px wide. Low contrast
                  means under 3:1 between the 10th and 90th luminance
                  percentiles inside a word. This is a visual estimate. Check
                  stylized type and busy backgrounds manually.
                </small>
              </details>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function Studio({ rows, selected }: Props) {
  useLanguage();
  const entry = rows[selected];
  const [layout, setLayout] = useState(first);
  const [fields, setFields] = useState(["", "", "", "v01"]);
  const [source, setSource] = useState<{
    entry: Entry;
    img: HTMLImageElement;
  }>();
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [matches, setMatches] = useState<{ name: string; score: number }[]>();
  const photo = entry?.asset?.kind === "Image";
  const images = rows.filter((e) => e.asset?.kind === "Image");
  const { size, mode } = layout;
  const canvas = useMemo(
    () => (source?.entry === entry && source ? draw(source.img, layout) : null),
    [entry, source, layout],
  );
  useEffect(() => {
    let ignore = false;
    setMatches(undefined);
    setNotice("");
    setLoadError(false);
    if (photo)
      decode(entry)
        .then((img) => {
          if (!ignore) setSource({ entry, img });
        })
        .catch(() => {
          if (!ignore) setLoadError(true);
        });
    return () => {
      ignore = true;
    };
  }, [entry, photo, rows]);
  if (!entry?.asset) return null;
  const a = entry.asset;
  const name = photo
    ? filename(fields, selected, size.ratio)
    : filename(
        fields,
        selected,
        a.width + "x" + a.height,
        a.format.toLowerCase(),
      );
  async function action(run: () => Promise<void>) {
    setBusy(true);
    setNotice("");
    try {
      await run();
    } catch {
      setNotice("Could not finish. Try fewer or smaller files.");
    } finally {
      setBusy(false);
    }
  }
  async function compare() {
    const ref = thumbnail(source!.img);
    const list = [];
    for (const e of images)
      if (e !== entry)
        list.push({
          name: e.file.name,
          score: similarity(ref, thumbnail(await decode(e))),
        });
    setMatches(list.sort((a, b) => b.score - a.score));
  }
  async function batch(all: boolean) {
    const targets = all ? sizes : [size];
    if (images.length * targets.length > 80) {
      setNotice("Choose up to 80 output files per ZIP.");
      return;
    }
    const { zipSync } = await import("fflate");
    const files: Record<string, Uint8Array> = {};
    let total = 0;
    for (const e of images) {
      const img = await decode(e);
      for (const target of targets) {
        const blob = await jpeg(draw(img, { ...layout, size: target }));
        total += blob.size;
        if (total > 100000000) {
          setNotice("ZIP exceeds 100 MB. Split the batch.");
          return;
        }
        files[filename(fields, rows.indexOf(e), target.ratio)] = new Uint8Array(
          await blob.arrayBuffer(),
        );
        setNotice(
          "Preparing " +
            Object.keys(files).length +
            " of " +
            images.length * targets.length,
        );
      }
    }
    download(
      new Blob([new Uint8Array(zipSync(files, { level: 0 }))], {
        type: "application/zip",
      }),
      "creative-exports.zip",
    );
    setNotice("ZIP prepared with " + Object.keys(files).length + " files.");
  }
  return (
    <section className="studio" aria-label={t("Creative studio")}>
      <h2>{t("Creative studio")}</h2>
      <p>{entry.file.name}</p>
      <div className={"st-layout" + (photo ? "" : " st-single")}>
        {photo && (
          <div>
            <h3>{t("Resize image")}</h3>
            <label>
              {t("Export size")}
              <select
                value={size.ratio}
                onChange={(e) =>
                  setLayout({
                    ...layout,
                    size: sizes.find((s) => s.ratio === e.target.value)!,
                  })
                }
              >
                {sizes.map((s) => (
                  <option key={s.ratio} value={s.ratio}>
                    {s.width} × {s.height}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Fit")}
              <select
                value={mode}
                onChange={(e) => setLayout({ ...layout, mode: e.target.value })}
              >
                {["Crop", "Padding", "Blur"].map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            {mode === "Padding" && (
              <label>
                {t("Background")}
                <input
                  type="color"
                  value={layout.color}
                  onChange={(e) =>
                    setLayout({ ...layout, color: e.target.value })
                  }
                />
              </label>
            )}
            {(["x", "y"] as const).map((k) => (
              <label key={k}>
                {k === "x" ? "Horizontal" : "Vertical"} position · {layout[k]}%
                <input
                  type="range"
                  value={layout[k]}
                  onChange={(e) =>
                    setLayout({ ...layout, [k]: Number(e.target.value) })
                  }
                />
              </label>
            ))}
            <button onClick={() => setLayout({ ...layout, x: 50, y: 50 })}>
              {t("Center image")}
            </button>
            <small>
              Position changes only along an axis with cropping or spare space.
              Animated inputs become a still frame.
            </small>
            {images.length > 1 && (
              <>
                <h3>{t("Compare images")}</h3>
                <button
                  disabled={busy || !canvas}
                  onClick={() => action(compare)}
                >
                  {t("Find similar images")}
                </button>
                {matches && (
                  <>
                    <small>
                      Visual similarity to the original using 16 × 16 color
                      samples. Different photos can look alike.
                    </small>
                    <ol>
                      {matches.map((m, i) => (
                        <li key={i}>
                          {m.score}% · {m.name}
                        </li>
                      ))}
                    </ol>
                  </>
                )}
              </>
            )}
          </div>
        )}
        {photo &&
          (canvas ? (
            <Checks key={entry.url + JSON.stringify(layout)} canvas={canvas} />
          ) : (
            <p>{loadError ? "Image preview failed" : "Preparing preview…"}</p>
          ))}
        <div>
          <h3>{t("Generate a filename")}</h3>
          <div className="st-fields">
            {["Brand", "Angle", "Hook", "Version"].map((label, i) => (
              <label key={i}>
                {t(label)}
                <input
                  type="text"
                  maxLength={36}
                  value={fields[i]}
                  placeholder={["Brand", "Launch", "Demo", "v01"][i]}
                  onChange={(e) =>
                    setFields(
                      fields.map((f, j) => (i === j ? e.target.value : f)),
                    )
                  }
                />
              </label>
            ))}
          </div>
          <code>{name}</code>
          <button
            className="primary"
            disabled={busy || (photo && !canvas)}
            onClick={() =>
              action(async () =>
                download(photo ? await jpeg(canvas!) : entry.file, name),
              )
            }
          >
            <Download />
            {t(photo ? "Save JPEG" : "Save renamed video")}
          </button>
          {photo ? (
            <>
              <h3>{t("Batch export")}</h3>
              <small>
                Uses the fit and position above for all {images.length} images.
                Videos and unreadable files are skipped. Limit 80 exports or 100
                MB.
              </small>
              <div className="st-actions">
                <button
                  disabled={busy}
                  onClick={() => action(() => batch(false))}
                >
                  <PackageOpen />
                  {t("ZIP selected size")}
                </button>
                <button
                  disabled={busy}
                  onClick={() => action(() => batch(true))}
                >
                  {t("ZIP all four sizes")}
                </button>
              </div>
            </>
          ) : (
            <small>
              Videos keep their original bytes. Select an image for resizing,
              analysis and batch export.
            </small>
          )}
          <p role="status">{notice}</p>
        </div>
      </div>
    </section>
  );
}
