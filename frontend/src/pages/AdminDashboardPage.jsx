import { useCallback, useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Filter,
  Flame,
  GitMerge,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  MapPin,
  RefreshCw,
  Search,
  Unlock,
  X,
} from "lucide-react";
import {
  ApiError,
  getIssue,
  getStats,
  getUploadUrl,
  listIssues,
  updateIssueStatus,
} from "../api";
import { DEFAULT_CENTER } from "../components/LocationCard";
import IssueDetailModal from "../components/IssueDetailModal";
import { getPriorityPinIcon } from "../utils/mapIcons";

const ADMIN_KEY_STORAGE = "civiceye_admin_key";
const STATUS_OPTIONS = ["Reported", "In Progress", "Resolved"];
const PRIORITY_OPTIONS = ["High", "Medium", "Low"];

const PRIORITY_BADGE = {
  High: "bg-rose-100 text-rose-800 ring-rose-200",
  Medium: "bg-amber-100 text-amber-800 ring-amber-200",
  Low: "bg-emerald-100 text-emerald-800 ring-emerald-200",
};

const STATUS_SELECT_STYLE = {
  Reported: "border-slate-300 bg-slate-50 text-slate-800",
  "In Progress": "border-sky-300 bg-sky-50 text-sky-900",
  Resolved: "border-emerald-300 bg-emerald-50 text-emerald-900",
};

function formatHazard(label) {
  if (!label) return "Road Hazard";
  return label.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function FitBoundsToIssues({ issues }) {
  const map = useMap();

  useEffect(() => {
    if (!issues || issues.length === 0) {
      map.setView([DEFAULT_CENTER.lat, DEFAULT_CENTER.lng], 14);
      return;
    }
    const bounds = L.latLngBounds(issues.map((i) => [i.latitude, i.longitude]));
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16, animate: true });
  }, [issues, map]);

  return null;
}

export default function AdminDashboardPage() {
  const [issues, setIssues] = useState([]);
  const [stats, setStats] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [adminKey, setAdminKey] = useState(
    () => sessionStorage.getItem(ADMIN_KEY_STORAGE) || ""
  );
  const [showKey, setShowKey] = useState(false);

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState(null); // { type: 'error' | 'success', message: string }

  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(id);
  }, [toast]);

  const handleAdminKeyChange = (value) => {
    setAdminKey(value);
    if (value) {
      sessionStorage.setItem(ADMIN_KEY_STORAGE, value);
    } else {
      sessionStorage.removeItem(ADMIN_KEY_STORAGE);
    }
  };

  const handleClearKey = () => {
    setAdminKey("");
    sessionStorage.removeItem(ADMIN_KEY_STORAGE);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [issueList, statsData] = await Promise.all([
        listIssues({
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
        }),
        getStats(),
      ]);
      setIssues(issueList);
      setStats(statsData);
    } catch (err) {
      setLoadError(err?.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openIssueDetail = useCallback(async (issueId) => {
    setSelectedIssueId(issueId);
    setDetailData(null);
    setDetailError("");
    setDetailLoading(true);
    try {
      const data = await getIssue(issueId);
      setDetailData(data);
    } catch (err) {
      setDetailError(err?.message || `Unable to load Issue #${issueId} details.`);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeIssueDetail = useCallback(() => {
    setSelectedIssueId(null);
    setDetailData(null);
    setDetailError("");
  }, []);

  const handleStatusChange = async (issueId, nextStatus) => {
    const trimmedKey = adminKey.trim();
    if (!trimmedKey) {
      setToast({
        type: "error",
        message: "Enter your Admin Key (X-Admin-Key) in the top bar before changing status.",
      });
      return;
    }

    setUpdatingId(issueId);
    try {
      await updateIssueStatus(issueId, nextStatus, trimmedKey);
      const [refreshedIssues, refreshedStats] = await Promise.all([
        listIssues({
          status: statusFilter || undefined,
          priority: priorityFilter || undefined,
        }),
        getStats(),
      ]);
      setIssues(refreshedIssues);
      setStats(refreshedStats);
      setToast({
        type: "success",
        message: `Issue #${issueId} marked as "${nextStatus}".`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setToast({
          type: "error",
          message: "401 Unauthorized: Invalid X-Admin-Key. Check your key in backend/.env.",
        });
      } else {
        setToast({
          type: "error",
          message: err?.message || `Failed to update Issue #${issueId}.`,
        });
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = issues.slice().sort((a, b) => b.severity_score - a.severity_score);
    if (!q) return sorted;
    return sorted.filter((issue) => {
      const idStr = String(issue.id);
      const idWithHash = `#${idStr}`;
      return (
        idStr.includes(q) ||
        idWithHash.includes(q) ||
        issue.hazard_type.toLowerCase().includes(q)
      );
    });
  }, [issues, searchQuery]);

  const duplicatesMerged = stats
    ? Math.max(0, (stats.total_reports ?? 0) - (stats.total_issues ?? 0))
    : 0;

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:py-7">
      {/* Toast Notification */}
      {toast && (
        <div
          role="alert"
          className={`fixed bottom-4 right-4 z-40 flex max-w-sm items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm shadow-xl ${
            toast.type === "error"
              ? "border-rose-300 bg-rose-50 text-rose-900"
              : "border-emerald-300 bg-emerald-50 text-emerald-900"
          }`}
        >
          {toast.type === "error" ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          )}
          <span className="flex-1 font-medium">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header + 1. Admin Key Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white">
                Municipal Ops
              </span>
              <button
                type="button"
                onClick={loadData}
                disabled={loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
              Admin Priority Dashboard
            </h1>
            <p className="text-sm text-slate-600">
              Triage AI-verified urban road hazards sorted by severity score.
            </p>
          </div>

          {/* Admin Key Bar */}
          <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 lg:w-auto lg:min-w-[340px]">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                {adminKey.trim() ? (
                  <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-amber-600" />
                )}
                Officer Unlock (<code className="font-mono text-[11px]">X-Admin-Key</code>)
              </span>
              {adminKey && (
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="text-[11px] font-medium text-slate-500 hover:text-rose-600"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="relative flex items-center">
              <KeyRound className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                type={showKey ? "text" : "password"}
                value={adminKey}
                onChange={(e) => handleAdminKeyChange(e.target.value)}
                placeholder="Enter admin key to update statuses"
                aria-label="X-Admin-Key"
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-9 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? "Hide admin key" : "Show admin key"}
                className="absolute right-2.5 rounded p-1 text-slate-400 hover:text-slate-700"
              >
                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Saved for this session. Local demo key:{" "}
              <code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[10px]">
                civiceye2026
              </code>{" "}
              (in{" "}
              <code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[10px]">
                backend/.env
              </code>
              ).
            </p>
          </div>
        </div>
      </section>

      {/* 2. KPI Summary Cards (from GET /stats) */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="KPI Summary">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Active Issues</span>
            <Layers className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats ? stats.total_issues : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Clustered unique hazards</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Citizen Reports</span>
            <FileText className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {stats ? stats.total_reports : "—"}
          </p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-sky-700">
            <GitMerge className="h-3 w-3" />
            {stats ? `${duplicatesMerged} duplicates merged` : "Loading..."}
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>High Priority</span>
            <Flame className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-600">
            {stats ? stats.by_priority?.High ?? 0 : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Severity score ≥ 66</p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Resolved Issues</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {stats ? stats.by_status?.Resolved ?? 0 : "—"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Verified &amp; closed</p>
        </div>
      </section>

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {loadError}
        </div>
      )}

      {/* 3. Interactive Priority Map */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-sky-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Live Hazard Priority Map (Belagavi)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> High
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Medium
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Low
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-slate-400 bg-slate-200" />{" "}
              Resolved
            </span>
          </div>
        </div>

        <MapContainer
          center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]}
          zoom={14}
          className="h-72 w-full sm:h-96"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBoundsToIssues issues={filteredIssues} />
          {filteredIssues.map((issue) => (
            <Marker
              key={issue.id}
              position={[issue.latitude, issue.longitude]}
              icon={getPriorityPinIcon(issue.priority, issue.status)}
            >
              <Popup>
                <div className="w-48 space-y-2 text-xs">
                  {issue.latest_image && (
                    <img
                      src={getUploadUrl(issue.latest_image)}
                      alt={issue.hazard_type}
                      className="h-24 w-full rounded-lg border border-slate-200 object-cover"
                    />
                  )}
                  <div>
                    <p className="font-bold text-slate-900">
                      #{issue.id} · {formatHazard(issue.hazard_type)}
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      Severity: <strong>{issue.severity_score}</strong> ({issue.priority})
                    </p>
                    <p className="text-slate-600">
                      Reports: <strong>{issue.report_count}</strong> · {issue.status}
                    </p>
                    <p className="font-mono text-[10px] text-slate-500">
                      {issue.latitude.toFixed(6)}, {issue.longitude.toFixed(6)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openIssueDetail(issue.id)}
                    className="w-full rounded-lg bg-slate-900 px-2.5 py-1.5 text-center text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    View Full Details
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </section>

      {/* 4. Filter Bar & Prioritized Issue Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-bold text-slate-900">
                Prioritized Issues ({filteredIssues.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 md:w-auto">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search #ID or hazard..."
                  aria-label="Search by issue ID or hazard type"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
                />
              </label>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter by priority"
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none"
              >
                <option value="">All Priorities</option>
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p} Priority
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading && issues.length === 0 ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
            Loading prioritized issues...
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No issues match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Issue
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Photo
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Hazard Type
                  </th>
                  <th scope="col" className="px-4 py-3">
                    GPS Coordinates
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Max AI Conf.
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Reports
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Severity &amp; Priority
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredIssues.map((issue) => (
                  <tr
                    key={issue.id}
                    onClick={() => openIssueDetail(issue.id)}
                    className="cursor-pointer transition hover:bg-slate-50/90"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-slate-900">
                      #{issue.id}
                    </td>

                    <td className="px-4 py-3">
                      {issue.latest_image ? (
                        <img
                          src={getUploadUrl(issue.latest_image)}
                          alt={issue.hazard_type}
                          className="h-12 w-16 rounded-lg border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-16 items-center justify-center rounded-lg bg-slate-100 text-[10px] text-slate-400">
                          No img
                        </div>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                      {formatHazard(issue.hazard_type)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-600">
                      {issue.latitude.toFixed(6)}, {issue.longitude.toFixed(6)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700">
                      {(issue.max_confidence * 100).toFixed(1)}%
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                        <Layers className="h-3 w-3 text-slate-500" />
                        {issue.report_count}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {issue.severity_score.toFixed(1)}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${
                            PRIORITY_BADGE[issue.priority] || PRIORITY_BADGE.Low
                          }`}
                        >
                          {issue.priority}
                        </span>
                      </div>
                    </td>

                    <td
                      className="whitespace-nowrap px-4 py-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1.5">
                        <select
                          value={issue.status}
                          disabled={updatingId === issue.id}
                          aria-label={`Update status for Issue #${issue.id}`}
                          onChange={(e) => handleStatusChange(issue.id, e.target.value)}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500/20 disabled:opacity-60 ${
                            STATUS_SELECT_STYLE[issue.status] || STATUS_SELECT_STYLE.Reported
                          }`}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        {updatingId === issue.id && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-600" />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5. Issue Detail Drawer / Modal */}
      <IssueDetailModal
        issueId={selectedIssueId}
        detail={detailData}
        loading={detailLoading}
        error={detailError}
        onClose={closeIssueDetail}
      />
    </main>
  );
}
