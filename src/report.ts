import {
  type Entry,
  placements,
  inspect,
  naming,
  ratio,
  fileLabel,
} from "./specs";
export function save(data: Blob, filename: string) {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(data);
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
}
export function escapeText(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
async function thumbnail(entry: Entry) {
  if (entry.asset?.kind !== "Image") return "";
  try {
    const image = new Image();
    image.src = entry.url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      320 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas
      .getContext("2d")!
      .drawImage(image, 0, 0, canvas.width, canvas.height);
    return (
      '<img alt="Creative preview" src="' +
      canvas.toDataURL("image/jpeg", 0.79) +
      '">'
    );
  } catch {
    return "";
  }
}
export async function visualReport(rows: Entry[]) {
  const parts = [
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><title>Creative Inspector · Batch report</title><style>
 body{margin:36px auto;padding:0 20px;max-width:860px;font:15px/1.6 system-ui,sans-serif;color:#22212a;overflow-wrap:anywhere}article{break-inside:avoid;border-top:2px solid #fb8056;padding:18px 0;display:flow-root}img{float:right;margin:0 0 12px 12px;width:24%;max-height:210px;object-fit:contain}h2{margin:0}div{display:grid;grid-template-columns:1fr 2fr;gap:12px;border-top:1px solid #ddd;padding:6px 0;clear:both}strong{color:#9e3608}strong.good{color:#006354}
 </style><h1>Creative Inspector</h1><p>${rows.length} files · ${new Date().toISOString().slice(0, 10)} UTC<br>Technical checks only. Review platform requirements before publishing.</p>`,
  ];
  for (const r of rows) {
    const a = r.asset;
    parts.push(
      "<article>" +
        (await thumbnail(r)) +
        "<h2>" +
        escapeText(fileLabel(r.file)) +
        "</h2>",
    );
    if (a) {
      parts.push(
        `<p>${a.width} × ${a.height} · ${ratio(a)} · ${escapeText(a.format)} · ${r.file.size} bytes ${a.seconds ? " · " + a.seconds.toFixed(2) + " s · " + escapeText(a.codec || "unknown codec") : ""}</p><p>Naming · ${naming(r.file.name)}</p>`,
      );
      for (const p of placements.filter((p) => p.type === a.kind)) {
        const { status, notes } = inspect(a, p);
        parts.push(
          `<div><b>${p.label}</b><span><strong class="${notes.length ? "" : "good"}">${status}</strong> ${notes.join(" · ")}</span></div>`,
        );
      }
    } else parts.push("<p>" + escapeText(r.error || "Unavailable") + "</p>");
    parts.push("</article>");
  }
  return new Blob([...parts, "</html>"], { type: "text/html;charset=utf-8" });
}
