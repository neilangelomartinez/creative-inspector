import { useRef, useState } from "react";
import { Globe2, CircleHelp, X, ArrowRight } from "lucide-react";
import { useLanguage, setLanguage } from "./i18n";
import "./guide.css";
const steps = [
  [
    "Try two sample ads",
    "Compare a portrait and a square image with the Gifty PH demo. You can also drop your own files. Your media stays on this device.",
    "Subukan ang dalawang ad",
    "Ihambing ang patayo at parisukat na larawan sa demo ng Gifty PH. Puwede ring gumamit ng sariling file. Mananatili ito sa device mo.",
  ],
  [
    "Review each placement",
    "Pick a placement and check the crop, caption and safe zone. Use the batch table to find assets that need review. Previews are estimates.",
    "Suriin ang bawat puwesto",
    "Pumili ng puwesto. Tingnan ang crop, caption at safe zone. Hanapin sa talahanayan ang mga kailangang suriin. Tantiya lamang ang preview.",
  ],
  [
    "Prepare your files",
    "Use the image tools to change the crop and filenames. Export the report or a ZIP. Always verify the final preview on the ad platform.",
    "Ihanda ang mga file",
    "Ayusin ang crop at pangalan ng file. I-export ang ulat o ZIP. Tingnan din ang huling preview sa platform ng ad.",
  ],
];

export default function Guide() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const fil = useLanguage();
  const pick = (en: string, ph: string) => (fil ? ph : en);
  const last = step === steps.length - 1;
  return (
    <div className="wrap guide-row">
      <button
        type="button"
        onClick={() => {
          setStep(0);
          dialog.current?.showModal();
        }}
      >
        <CircleHelp size={16} />
        {pick("Quick tour", "Gabay")}
      </button>
      <button
        type="button"
        onClick={() => setLanguage(!fil)}
        lang={fil ? "en" : "fil"}
      >
        <Globe2 size={16} />
        {pick("Filipino", "English")}
      </button>
      <dialog className="guide-sheet" ref={dialog} aria-labelledby="tour-title">
        <div className="tour-top">
          <strong>
            Creative Inspector · {step + 1} / {steps.length}
          </strong>
          <button
            type="button"
            aria-label={pick("Close tour", "Isara ang gabay")}
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <div aria-live="polite">
          <h2 id="tour-title">{steps[step][fil ? 2 : 0]}</h2>
          <p>{steps[step][fil ? 3 : 1]}</p>
        </div>
        <div className="tour-bottom">
          <button
            type="button"
            disabled={!step}
            onClick={() => setStep(step - 1)}
          >
            {pick("Back", "Bumalik")}
          </button>
          <button
            type="button"
            onClick={() => (last ? dialog.current?.close() : setStep(step + 1))}
          >
            {last ? pick("Finish", "Tapos") : pick("Next", "Susunod")}{" "}
            <ArrowRight size={16} />
          </button>
        </div>
      </dialog>
    </div>
  );
}
