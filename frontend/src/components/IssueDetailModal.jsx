import { useEffect } from "react";
import { Clock, Layers, Loader2, MapPin, Maximize2, ShieldAlert, X } from "lucide-react";
import { getUploadUrl } from "../api";

const PRIORITY_BADGE = {
  High: "bg-rose-100 text-rose-800 ring-rose-200",
  Medium: "bg-amber-100 text-amber-800 ring-amber-200",
  Low: "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

const STATUS_BADGE = {
  Reported: "bg-slate-100 text-slate-800 ring-slate-200",
  "In Progress": "bg-sky-100 text-sky-800 ring-sky-200",
  Resolved: "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

function formatHazard(label) {
  if (!label) return "Road Hazard";
  return label.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatTimestamp(ts) {
  if (!ts) return "Unknown time";
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return ts;
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function IssueDetailModal({ issueId, detail, loading, error, onClose }) {
  useEffect(() => {
    if (!issueId) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [issueId, onClose]);

  if (!issueId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Issue #${issueId} details`}
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Issue Inspection
            </p>
            <h2 className="text-lg font-bold">
              Issue #{issueId}
              {detail ? ` · ${formatHazard(detail.hazard_type)}` : ""}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close issue details"
            className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-sm text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-sky-600" />
              <span>Loading merged citizen reports...</span>
            </div>
          ) : error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              {error}
            </div>
          ) : detail ? (
            <div className="space-y-5">
              {/* Summary Badges & Metrics */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${
                        PRIORITY_BADGE[detail.priority] || PRIORITY_BADGE.Low
                      }`}
                    >
                      {detail.priority} Priority
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${
                        STATUS_BADGE[detail.status] || STATUS_BADGE.Reported
                      }`}
                    >
                      {detail.status}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    Severity: <strong className="text-slate-900">{detail.severity_score}</strong> / 100
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200/70">
                    <span className="block text-[11px] text-slate-500">Reports</span>
                    <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                      <Layers className="h-3.5 w-3.5 text-sky-600" />
                      {detail.report_count}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200/70">
                    <span className="block text-[11px] text-slate-500">Max Confidence</span>
                    <span className="font-bold text-slate-900">
                      {(detail.max_confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200/70">
                    <span className="block text-[11px] text-slate-500">Max Area Ratio</span>
                    <span className="font-bold text-slate-900">
                      {(detail.max_area_ratio * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>

                <p className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  Cluster Center:{" "}
                  <span className="font-mono font-medium text-slate-800">
                    {detail.latitude.toFixed(6)}, {detail.longitude.toFixed(6)}
                  </span>
                </p>
              </div>

              {/* Reports List */}
              <div>
                <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <ShieldAlert className="h-4 w-4 text-sky-600" />
                  Merged Citizen Reports ({detail.reports?.length ?? 0})
                </h3>

                <div className="space-y-3">
                  {(detail.reports || []).map((report, index) => (
                    <article
                      key={report.id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      <div className="grid gap-3 p-3.5 sm:grid-cols-[136px_1fr]">
                        <a
                          href={getUploadUrl(report.image_file)}
                          target="_blank"
                          rel="noreferrer"
                          className="group relative block overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                          title="Open full-resolution image"
                        >
                          <img
                            src={getUploadUrl(report.image_file)}
                            alt={`Report #${report.id}`}
                            className="h-32 w-full object-cover transition group-hover:scale-105 sm:h-full"
                          />
                        </a>

                        <div className="flex flex-col justify-between space-y-2 text-xs">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-900">
                                Report #{index + 1} (ID {report.id})
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                <Clock className="h-3 w-3" />
                                {formatTimestamp(report.created_at)}
                              </span>
                            </div>

                            <p className="mt-1.5 text-slate-700">
                              {report.description?.trim() ? (
                                report.description
                              ) : (
                                <span className="italic text-slate-400">
                                  No citizen description provided
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                            <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 ring-1 ring-slate-200/70">
                              <span className="block text-slate-500">AI Confidence</span>
                              <span className="font-bold text-slate-900">
                                {(report.confidence * 100).toFixed(1)}%
                              </span>
                            </div>
                            <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 ring-1 ring-slate-200/70">
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Maximize2 className="h-3 w-3" />
                                Box Area Ratio
                              </span>
                              <span className="block font-bold text-slate-900">
                                {(report.area_ratio * 100).toFixed(2)}%
                              </span>
                            </div>
                            <div className="col-span-2 rounded-lg bg-slate-50 px-2.5 py-1.5 ring-1 ring-slate-200/70">
                              <span className="text-slate-500">GPS: </span>
                              <span className="font-mono font-medium text-slate-800">
                                {report.latitude.toFixed(6)}, {report.longitude.toFixed(6)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
