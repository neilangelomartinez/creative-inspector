import { createWorker, OEM, PSM } from "tesseract.js";
import workerPath from "tesseract.js/dist/worker.min.js?url";
import corePath from "tesseract.js-core/tesseract-core-lstm.wasm.js?url";
import eng from "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url";
import { localContrast } from "./studioTools";

export async function recognize(canvas: HTMLCanvasElement) {
  // Vite fingerprints the model. Keep Tesseract’s appended filename in a URL fragment.
  const worker = await new Promise<import("tesseract.js").Worker>(
    (resolve, reject) => {
      createWorker("eng", OEM.LSTM_ONLY, {
        langPath: eng + "#model",
        workerPath,
        corePath,
        workerBlobURL: false,
        cacheMethod: "none",
        // A language-load error is reported via the callback before initialization completes.
        errorHandler: reject,
      }).then(resolve, reject);
    },
  );
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const { data } = await worker.recognize(
      canvas,
      {},
      { blocks: true, text: true },
    );
    const words = (data.blocks || []).flatMap((b) =>
      b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)),
    );
    return words
      .filter((w) => w.confidence >= 45 && w.text.trim())
      .map((word) => {
        const b = word.bbox;
        const box = {
          x0: (b.x0 * 100) / canvas.width,
          x1: (b.x1 * 100) / canvas.width,
          y0: (b.y0 * 100) / canvas.height,
          y1: (b.y1 * 100) / canvas.height,
        };
        return {
          text: word.text.trim(),
          box,
          contrast: localContrast(canvas, box),
        };
      });
  } finally {
    await worker.terminate();
  }
}
