import type { Asset } from "./specs";

export async function read(file: File, url: string): Promise<Asset> {
  const common = { name: file.name, bytes: file.size };
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const sig = String.fromCharCode(...bytes);
  const format = sig.startsWith("\xff\xd8\xff")
    ? "JPG"
    : sig.startsWith("\x89PNG")
      ? "PNG"
      : sig.startsWith("GIF8")
        ? "GIF"
        : sig.startsWith("RIFF") && sig.slice(8, 12) === "WEBP"
          ? "WEBP"
          : "";
  if (format) {
    const img = new Image();
    img.src = url;
    await img.decode();
    return {
      ...common,
      kind: "Image",
      format,
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  }
  const { Input, MP4, QTFF, WEBM, MATROSKA, BlobSource } =
    await import("mediabunny");
  const input = new Input({
    source: new BlobSource(file),
    formats: [MP4, QTFF, WEBM, MATROSKA],
  });
  try {
    const container = await input.getFormat();
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw Error();
    const [width, height, seconds, codec, stats] = await Promise.all([
      track.getDisplayWidth(),
      track.getDisplayHeight(),
      input.computeDuration(),
      track.getCodec(),
      track.computePacketStats(180).catch(() => null),
    ]);
    if (![width, height, seconds].every((n) => Number.isFinite(n) && n > 0))
      throw Error();
    return {
      ...common,
      kind: "Video",
      format:
        container === MP4
          ? "MP4"
          : container === QTFF
            ? "MOV"
            : container === WEBM
              ? "WEBM"
              : "MKV",
      width,
      height,
      seconds,
      codec: codec ?? "Unknown",
      fps:
        stats && Number.isFinite(stats.averagePacketRate)
          ? +stats.averagePacketRate.toFixed(2)
          : undefined,
      kbps:
        stats && Number.isFinite(stats.averageBitrate)
          ? Math.round(stats.averageBitrate / 1000)
          : undefined,
    };
  } finally {
    input.dispose();
  }
}
export function sample() {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 1200;
  const c = canvas.getContext("2d")!;
  const sky = c.createLinearGradient(0, 0, 0, 1200);
  sky.addColorStop(0, "#171540");
  sky.addColorStop(0.55, "#ed5840");
  sky.addColorStop(1, "#ffc888");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1200, 1200);
  c.fillStyle = "#ffd496";
  c.beginPath();
  c.arc(600, 705, 280, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 6; i++) {
    c.fillStyle = [
      "#c04731",
      "#963233",
      "#66223a",
      "#45192f",
      "#26122a",
      "#100e1c",
    ][i];
    c.beginPath();
    c.moveTo(0, 1200);
    for (let x = 0; x <= 1200; x++)
      c.lineTo(
        x,
        740 +
          i * 62 +
          Math.sin(i * 8 + x / 210) * 86 +
          Math.sin(i + x / 60) * 14 +
          Math.sin(x / 3) * 2,
      );
    c.lineTo(1200, 1200);
    c.fill();
  }
  c.fillStyle = "white";
  c.textAlign = "center";
  c.font = "bold 148px sans-serif";
  c.fillText("AFTERGLOW", 600, 300);
  c.font = "36px monospace";
  c.fillText("FIELD JOURNAL   /   VOL. 01", 600, 385);
  return new Promise<File>((resolve, reject) =>
    canvas.toBlob(
      (b) =>
        b
          ? resolve(new File([b], "afterglow_01.jpg", { type: b.type }))
          : reject(),
      "image/jpeg",
      0.93,
    ),
  );
}

export async function droppedFiles(transfer: DataTransfer) {
  const fallback = Array.from(transfer.files);
  const entries = Array.from(transfer.items).map((item) =>
    item.webkitGetAsEntry?.(),
  );
  if (!entries.some((entry) => entry?.isDirectory)) return fallback;
  const files: File[] = [];
  async function visit(entry: FileSystemEntry) {
    if (entry.name.startsWith(".")) return;
    if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) =>
        (entry as FileSystemFileEntry).file(resolve, reject),
      );
      // Preserve relative names for duplicate basenames. Never include a system path.
      Object.defineProperty(file, "webkitRelativePath", {
        value: entry.fullPath.replace(/^\//, ""),
      });
      files.push(file);
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      while (true) {
        const block = await new Promise<FileSystemEntry[]>((resolve, reject) =>
          reader.readEntries(resolve, reject),
        );
        if (!block.length) break;
        for (const child of block) await visit(child);
      }
    }
  }
  for (const entry of entries) if (entry) await visit(entry);
  return files.filter(acceptedMedia);
}

export function acceptedMedia(file: File) {
  return (
    /\.(jpe?g|png|gif|webp|mp4|mov|webm|mkv)$/i.test(file.name) &&
    !(file.webkitRelativePath || file.name).split("/").some((part) => part.startsWith("."))
  );
}

export function readError(file: File) {
  if (!file.size)
    return "Could not read this file. It is empty or a folder. Choose a folder with the folder picker.";
  if (!acceptedMedia(file))
    return "Could not read this file. Choose JPG, PNG, GIF, WebP, MP4, MOV, WebM or MKV.";
  return "Could not read this file. Check the file opens on your device, then try exporting as JPG or H.264 MP4.";
}
