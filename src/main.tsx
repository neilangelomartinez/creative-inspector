import { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  ScanLine,
  ShieldCheck,
  Sun,
  Moon,
  ImagePlus,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Frame,
  FileX2,
  Layers,
  Plus,
  Trash2,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "@fontsource/ibm-plex-mono/500.css";
import "./style.css";
import { type Entry, placements, ratio, inspect, naming, csv } from "./specs";
import { read, sample } from "./read";

function Art() {
  return (
    <svg className="art" aria-hidden="true" viewBox="0 0 330 154" fill="none">
      <defs>
        <linearGradient id="sky" x2="0%" y2="100%">
          <stop stopColor="#402646" />
          <stop offset=".55" stopColor="#ff8051" />
          <stop offset="1" stopColor="#ffcc86" />
        </linearGradient>
        <clipPath id="frame">
          <rect x="97" y="20" width="136" height="108" rx="9" />
        </clipPath>
      </defs>
      <g stroke="#fff" strokeOpacity=".35">
        <g transform="rotate(-15 126 86)">
          <rect x="63" y="37" width="121" height="91" rx="10" fill="#31323a" />
          <circle cx="93" cy="64" r="9" />
          <path d="M64 103L90 87L112 95L135 79" />
        </g>
        <g transform="rotate(15 204 86)">
          <rect x="146" y="37" width="121" height="91" rx="10" fill="#34343a" />
          <path d="m233 71 16 11-16 11Z" />
        </g>
      </g>
      <g clipPath="url(#frame)">
        <rect x="97" y="20" width="136" height="108" fill="url(#sky)" />
        <circle cx="168" cy="74" r="24" fill="#ffdc91" />
        <path d="M96 75Q113 76 148 89T239 68V136H96Z" fill="#c34e32" />
        <path d="M96 102Q136 83 165 91T240 81V136H96Z" fill="#822538" />
        <path d="M96 86Q113 81 159 103T240 85V136H96Z" fill="#3f1530" />
        <path d="M96 124Q146 91 206 106L245 95V140H96Z" fill="#1b1322" />
        <path
          d="M109 45V33H121M209 33H221V45M109 103V115H121M209 115H221V103"
          stroke="white"
          strokeWidth="2"
        />
      </g>
      <rect x="97" y="20" width="136" height="108" rx="9" stroke="#ff9168" />
    </svg>
  );
}
function Specs({ entry }: { entry?: Entry }) {
  const a = entry?.asset;
  return (
    <section className="panel specs">
      <div className="section-title">
        <h2>{a ? "Placement checks" : "Supported placements"}</h2>
        <span className="badge">{a ? "03" : "06"}</span>
      </div>
      {placements
        .filter((p) => !a || a.kind === p.type)
        .map((p) => {
          const result = a && inspect(a, p);
          return (
            <div key={p.label} className="placement">
              <div className="line">
                <a href={p.link} target="_blank" rel="noreferrer">
                  {p.label} <ArrowUpRight size={15} />
                </a>
                {result ? (
                  <span className={result.notes.length ? "warn" : "ok"}>
                    {result.notes.length ? (
                      <AlertTriangle size={14} />
                    ) : (
                      <CheckCircle2 size={14} />
                    )}
                    {result.status}
                  </span>
                ) : (
                  <span className="badge">{p.type}</span>
                )}
              </div>
              <small>{p.spec}</small>
              {result?.notes.map((n) => (
                <small className="note" key={n}>
                  {n}
                </small>
              ))}
            </div>
          );
        })}
      <p className="aside-note">
        Open a placement for its official specs. Checks cover selected technical
        limits and recommendations. Platform approval can vary.
      </p>
    </section>
  );
}
function Preview({ entry }: { entry: Entry }) {
  const a = entry.asset!;
  const [zone, setZone] = useState("Off");
  const [playError, setError] = useState(false);
  const zones = ["Off", "Reels", "Center 80%"];
  const meta = [
    ["Size", a.width + " × " + a.height],
    ["Ratio", ratio(a)],
    ["Format", a.format],
    ["File size", size(a.bytes)],
  ];
  if (a.kind === "Video")
    meta.push(
      ["Duration", a.seconds?.toFixed(2) + " s"],
      [
        "Video codec",
        a.codec === "avc" ? "H.264" : a.codec?.toUpperCase() || "Unknown",
      ],
      ["FPS*", String(a.fps ?? "N/A")],
      ["Bitrate*", a.kbps ? a.kbps + " kbps" : "N/A"],
    );
  return (
    <section className="panel preview">
      <div className="section-title">
        <h2>{a.name}</h2>
        <label>
          <Frame size={17} /> Safe zone{" "}
          <select value={zone} onChange={(e) => setZone(e.target.value)}>
            {zones.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="stage">
        <div
          style={{
            width: "min(100%, " + (390 * a.width) / a.height + "px)",
            aspectRatio: a.width + "/" + a.height,
          }}
        >
          {a.kind === "Video" ? (
            <video
              src={entry.url}
              controls
              playsInline
              preload="auto"
              onError={() => setError(true)}
            />
          ) : (
            <img src={entry.url} alt={a.name} />
          )}
          {zone !== "Off" && (
            <div
              className="safe"
              style={{ inset: zone === "Reels" ? "14% 6% 35%" : "10%" }}
            />
          )}
        </div>
      </div>
      {playError && (
        <small role="alert">
          Your browser cannot preview this codec. File checks are still
          available.
        </small>
      )}
      {zone !== "Off" && (
        <small>
          {zone === "Reels"
            ? "Reels guide for 9:16 video. Keep 14% clear at top, 35% below and 6% on each side."
            : "Illustrative 10% margin on all sides. Actual interface overlays vary by device."}
        </small>
      )}
      <dl>
        {meta.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {a.kind === "Video" && (
        <small>
          * Estimated from up to 180 video packets. N/A means unavailable.
        </small>
      )}
      <p className="naming">
        <strong>File naming</strong> · {naming(a.name)}
      </p>
    </section>
  );
}
function size(n: number) {
  return n < 1000000
    ? (n / 1000).toFixed(1) + " KB"
    : (n / 1e6).toFixed(2) + " MB";
}
function App() {
  const [light, setLight] = useState(false),
    [drag, setDrag] = useState(false),
    [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<Entry[]>([]),
    [selected, setSelected] = useState(0);
  const picker = useRef<HTMLInputElement>(null);
  const active = rows[selected];
  const choose = () => picker.current?.click();
  const [demoError, setDemoError] = useState("");
  function loadGifty() {
    void add(Promise.all(["gifty-anniversary.jpg", "gifty-mama.jpg"].map(async name => {
      const response = await fetch(new URL("./examples/" + name + "?v=2", document.baseURI));
      if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) throw Error();
      return new File([await response.blob()], name, { type: "image/jpeg" });
    })));
  }
  useEffect(() => {
    if (new URLSearchParams(location.search).get("demo") === "gifty") loadGifty();
  }, []);
  async function add(input: File[] | Promise<File[]>) {
    if (busy) return;
    setBusy(true);
    setDemoError("");
    let files: File[];
    try {
      files = await input;
    } catch {
      setDemoError("The example images could not load. Retry or choose local files.");
      setBusy(false);
      return;
    }
    if (!files.length) { setBusy(false); return; }
    const next = files.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setSelected(rows.length);
    setRows((prev) => [...prev, ...next]);
    for (const row of next) {
      let result: Entry;
      try {
        result = { ...row, asset: await read(row.file, row.url) };
      } catch {
        result = {
          ...row,
          error:
            "Could not read this file. Use a supported image or video container and check for damage.",
        };
      }
      setRows((prev) => prev.map((e) => (e === row ? result : e)));
    }
    setBusy(false);
  }
  function clear() {
    rows.forEach((row) => URL.revokeObjectURL(row.url));
    setRows([]);
    setSelected(0);
  }
  function download() {
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(
      new Blob(["\uFEFF", csv(rows)], { type: "text/csv;charset=utf-8" }),
    );
    anchor.download = "creative-inspection.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
  }
  return (
    <div className={light ? "app light" : "app"}>
      <header>
        <div className="wrap bar">
          <div className="brand">
            <ScanLine size={30} />
            Creative Inspector
          </div>
          <div className="tools">
            <span>
              <ShieldCheck size={17} /> Local processing
            </span>
            <button
              className="icon"
              aria-label={light ? "Use dark theme" : "Use light theme"}
              onClick={() => setLight(!light)}
            >
              {light ? <Moon /> : <Sun />}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <input
          hidden
          ref={picker}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.gif,.webp,.mp4,.mov,.webm,.mkv"
          onChange={(e) => {
            void add(Array.from(e.currentTarget.files ?? []));
            e.currentTarget.value = "";
          }}
        />
        <div className="intro">
          <div>
            <h1>{active ? "Inspection report" : "Inspect your ad creative"}</h1>
            <p aria-live="polite">
              {active
                ? busy
                  ? "Inspecting files…"
                  : rows.length +
                    " file" +
                    (rows.length === 1 ? "" : "s") +
                    " inspected · " +
                    rows.filter((r) => r.error).length +
                    " unreadable"
                : "Check images and videos against placement specs before launch."}
            </p>
          </div>
          {active && (
            <div className="actions">
              <button
                className="icon"
                aria-label="Clear all files"
                title="Clear all files"
                disabled={busy}
                onClick={clear}
              >
                <Trash2 />
              </button>
              <button disabled={busy} onClick={choose}>
                <Plus />
                Add files
              </button>
              <button disabled={busy} className="primary" onClick={download}>
                <Download />
                Export CSV
              </button>
            </div>
          )}
        </div>
        {active && (
          <div className="queue">
            {rows.map((r, i) => (
              <button
                key={r.url}
                aria-pressed={i === selected}
                onClick={() => setSelected(i)}
              >
                {r.error ? <FileX2 /> : <Layers />}
                <span>{r.file.name}</span>
              </button>
            ))}
          </div>
        )}
        <div className="layout">
          <div className="left">
            {active ? (
              active.asset ? (
                <Preview key={active.url} entry={active} />
              ) : (
                <section className="panel empty" role="status">
                  <h2>{active.file.name}</h2>
                  {active.error ?? "Inspecting…"}
                </section>
              )
            ) : (
              <>
                <div
                  className={"drop" + (drag ? " drag" : "")}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDrag(false);
                    void add(Array.from(e.dataTransfer.files));
                  }}
                >
                  <Art />
                  <h2>Drop images or videos here</h2>
                  <p>Select one file or inspect an entire batch.</p>
                  <button className="primary" onClick={choose}>
                    <Upload />
                    Choose files
                  </button>
                  <small>JPG, PNG, GIF, WebP · MP4, MOV, WebM, MKV</small>
                </div>
                <button className="demo gifty" onClick={loadGifty} disabled={busy}>
                  <span className="pair" aria-hidden="true"><img src="./examples/gifty-anniversary.jpg?v=2" alt="" /><img src="./examples/gifty-mama.jpg?v=2" alt="" /></span>
                  <span>Inspect Gifty PH ads<small>Two AI concepts · 4:5 and 1:1</small></span><ArrowRight />
                </button>
                {demoError && <p role="alert">{demoError}</p>}
                <button
                  className="demo"
                  disabled={busy} onClick={() => void add(sample().then(file => [file]))}
                >
                  <ImagePlus /> Try a sample creative <ArrowRight />
                </button>
              </>
            )}
            <div className="local">
              <ShieldCheck size={18} /> Files stay on this device. No uploads or
              sign-in.
            </div>
          </div>
          <Specs entry={active} />
        </div>
      </main>
      <footer className="wrap">
        <span>
          Built by{" "}
          <a href="https://neilangelomartinez.github.io/">Neil Martinez</a>
        </span>
        <a href="https://github.com/neilangelomartinez/creative-inspector">
          Source on GitHub <ArrowUpRight size={15} />
        </a>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
