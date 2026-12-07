import { CheckCircle2, GitMerge, Layers, PlusCircle, RotateCcw } from "lucide-react";
import { getUploadUrl } from "../api";

const PRIORITY_STYLES = {
  High: "bg-rose-100 text-rose-800 ring-rose-200",
  Medium: "bg-amber-100 text-amber-800 ring-amber-200",
  Low: "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

const STATUS_STYLES = {
  Reported: "bg-slate-100 text-slate-800 ring-slate-200",
  "In Progress": "bg-sky-100 text-sky-800 ring-sky-200",
  Resolved: "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

function formatHazardLabel(label) {
  if (!label) return "Road Hazard";
  return label
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export default function VerificationReceipt({ result, onReset }) {
  const imageUrl = getUploadUrl(result.image_file);
  const confidencePct = (result.confidence * 100).toFixed(1);
  const severity = Math.min(100, Math.max(0, result.severity_score));

  const barColor =
    severity >= 66 ? "bg-rose-500" : severity >= 33 ? "bg-amber-500" : "bg-emerald-500";

  return (
    <section
      aria-live="polite"
      className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-md"
    >
      <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2 text-emerald-900">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <div>
            <h2 className="text-sm font-bold sm:text-base">Verification Receipt</h2>
            <p className="text-xs text-emerald-700">{result.message}</p>
          </div>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
            STATUS_STYLES[result.status] || STATUS_STYLES.Reported
          }`}
        >
          {result.status}
        </span>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Duplicate / New Issue Banner */}
        <div
          className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold sm:text-sm ${
            result.is_duplicate
              ? "bg-sky-50 text-sky-900 ring-1 ring-sky-200"
              : "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200"
          }`}
        >
          {result.is_duplicate ? (
            <>
              <GitMerge className="h-4 w-4 shrink-0 text-sky-600" />
              <span>
                Merged into existing Issue #{result.issue_id} — {result.distance_to_issue_m} m away
              </span>
            </>
          ) : (
            <>
              <PlusCircle className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>New Issue #{result.issue_id} created</span>
            </>
          )}
        </div>

        {/* Uploaded photo + Core AI metrics */}
        <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
          {imageUrl && (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img
                src={imageUrl}
                alt={`Uploaded ${result.hazard_type}`}
                className="h-36 w-full object-cover sm:h-full"
              />
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  AI Classified Hazard
                </span>
                <p className="text-lg font-bold text-slate-900">
                  {formatHazardLabel(result.hazard_type)}
                </p>
              </div>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${
                  PRIORITY_STYLES[result.priority] || PRIORITY_STYLES.Low
                }`}
              >
                {result.priority} Priority
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
                <span className="block text-[11px] text-slate-500">Model Confidence</span>
                <span className="text-sm font-bold text-slate-900">{confidencePct}%</span>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
                <span className="block text-[11px] text-slate-500">Report Count</span>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-900">
                  <Layers className="h-3.5 w-3.5 text-slate-500" />
                  {result.report_count}
                </span>
              </div>
            </div>

            {/* Severity Score 0-100 progress bar */}
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Severity Score</span>
                <span className="font-bold text-slate-900">{severity.toFixed(1)} / 100</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200/70">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${severity}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" />
          Report Another Hazard
        </button>
      </div>
    </section>
  );
}
