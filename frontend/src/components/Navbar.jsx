import { useCallback, useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { Activity, Camera, LayoutDashboard, RefreshCw, ShieldCheck } from "lucide-react";
import { getHealth } from "../api";

export default function Navbar() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getHealth();
      setHealth(data);
      setOffline(false);
    } catch {
      setHealth(null);
      setOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    const id = setInterval(checkHealth, 30000);
    return () => clearInterval(id);
  }, [checkHealth]);

  const mode = health?.detector_mode ? health.detector_mode.toUpperCase() : null;
  const isLiveAi = mode === "YOLO" || mode === "ONNX";

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-sky-500 text-white shadow-sm"
        : "text-slate-300 hover:bg-slate-800 hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400 ring-1 ring-sky-400/30">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-white">CivicEye</span>
              <button
                type="button"
                onClick={checkHealth}
                title={
                  offline
                    ? "Backend unreachable (GET /health). Click to retry."
                    : `Backend healthy (${mode} mode, radius ${health?.cluster_radius_m ?? 25} m). Click to refresh.`
                }
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition ${
                  loading && !health
                    ? "bg-slate-800 text-slate-300"
                    : offline
                    ? "bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40"
                    : isLiveAi
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                    : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40"
                }`}
              >
                {loading && !health ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    CHECKING
                  </>
                ) : offline ? (
                  <>
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                    API OFFLINE
                  </>
                ) : (
                  <>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isLiveAi ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                    />
                    <Activity className="h-3 w-3" />
                    {mode}
                  </>
                )}
              </button>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              Geo-Tagged Urban Hazard Reporting
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-1.5" aria-label="Primary">
          <NavLink to="/" end className={navLinkClass}>
            <Camera className="h-4 w-4" />
            <span>Citizen Report</span>
          </NavLink>
          <NavLink to="/admin" className={navLinkClass}>
            <LayoutDashboard className="h-4 w-4" />
            <span>Admin Dashboard</span>
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
