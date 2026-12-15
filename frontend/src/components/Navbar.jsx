import { useCallback, useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { Activity, Camera, Home, LayoutDashboard, RefreshCw } from "lucide-react";
import { getHealth } from "../api";
import CivicEyeBeaconLogo from "./CivicEyeBeaconLogo";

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
    `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
      isActive
        ? "bg-sky-500 text-white shadow-sm"
        : "text-slate-300 hover:bg-slate-800 hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <NavLink to="/" className="flex items-center gap-2 rounded-xl focus:outline-none">
            <CivicEyeBeaconLogo size="sm" showRings={false} />
            <span className="text-base font-bold tracking-tight text-white">CivicEye</span>
          </NavLink>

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

        <nav className="flex items-center gap-1 sm:gap-1.5" aria-label="Primary">
          <NavLink to="/" end className={navLinkClass}>
            <Home className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Home</span>
          </NavLink>
          <NavLink to="/report" className={navLinkClass}>
            <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Citizen Report</span>
          </NavLink>
          <NavLink to="/admin" className={navLinkClass}>
            <LayoutDashboard className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Admin Dashboard</span>
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
