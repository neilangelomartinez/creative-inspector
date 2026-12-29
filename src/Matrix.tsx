import { t as tr } from "./i18n";
import { useState } from "react";
import { Download, FileText, ChevronRight } from "lucide-react";
import {
  type Entry,
  placements,
  ratio,
  inspect,
  matchesFilter,
  fileLabel,
  statuses,
} from "./specs";
import { save, visualReport } from "./report";

export default function Matrix({
  rows,
  select,
  exportCsv,
}: {
  rows: Entry[];
  select: (i: number) => void;
  exportCsv: (items: Entry[]) => void;
}) {
  const [target, setTarget] = useState("");
  const [filter, setFilter] = useState("All files");
  const [report, setReport] = useState("");
  const [working, setWorking] = useState(false);
  const columns = placements.filter((p) => !target || p.label === target);
  const shown = rows
    .map((row, i) => ({ row, i }))
    .filter(({ row }) => matchesFilter(row, columns, filter));
  const filtered = shown.map(({ row }) => row);
  const exportReport = async () => {
    setWorking(true);
    setReport("Preparing report…");
    try {
      save(await visualReport(filtered), "creative-report.html");
      setReport("Report ready. Open in a browser to print or save as PDF.");
    } catch {
      setReport("Could not create the report. Try a smaller batch.");
    } finally {
      setWorking(false);
    }
  };
  return (
    <section className="panel matrix">
      <div className="section-title">
        <h2>{tr("Batch compatibility")}</h2>
        <span className="badge" role="status">
          {shown.length} / {rows.length} {tr("files")}
        </span>
      </div>
      <div className="matrix-filters">
        <label>
          {tr("Placement")}
          <select
            aria-label="Placement filter"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          >
            <option value="">{tr("All placements")}</option>
            {placements.map((p) => (
              <option key={p.label} value={p.label}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr("Show")}
          <select
            aria-label={tr("Show")}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {tr(s)}
              </option>
            ))}
          </select>
        </label>
        <button disabled={!shown.length} onClick={() => exportCsv(filtered)}>
          <Download />
          {tr("Filtered CSV")}
        </button>
        <button disabled={!shown.length || working} onClick={exportReport}>
          <FileText />
          {tr("Visual report")}
        </button>
      </div>
      <small>
        Flagged files have a read error, a limit violation or a recommendation
        for a selected placement. Exports include all checks for the visible
        files. The report includes filenames and image thumbnails.
      </small>
      {report && <small role="status">{report}</small>}
      {shown.length ? (
        <div
          className="matrix-table"
          role="region"
          tabIndex={0}
          aria-label={tr("Placement results by file")}
        >
          <table>
            <caption>
              {tr(
                "Choose a filename to review its details. A dash means that check does not apply.",
              )}
            </caption>
            <thead>
              <tr>
                <th scope="col">{tr("Creative")}</th>
                {columns.map((p) => (
                  <th key={p.label} scope="col">
                    {p.label}
                    <small>{p.type}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map(({ row, i }) => (
                <tr key={row.url}>
                  <th scope="row">
                    <button onClick={() => select(i)}>
                      <span>{fileLabel(row.file)}</span>
                      <ChevronRight size={14} />
                    </button>
                    <small>
                      {row.asset
                        ? row.asset.format + " · " + ratio(row.asset)
                        : tr("Unreadable")}
                    </small>
                  </th>
                  {columns.map((p) => {
                    const result = row.asset ? inspect(row.asset, p) : null;
                    return (
                      <td key={p.label}>
                        {!result || result.status === "Other format" ? (
                          "–"
                        ) : (
                          <span
                            className={
                              result.status === "Fits checks"
                                ? "ok"
                                : result.status === "Outside limits"
                                  ? "limit"
                                  : "warn"
                            }
                          >
                            {tr(result.status)}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="matrix-empty">{tr("No files match these filters.")}</p>
      )}
    </section>
  );
}
