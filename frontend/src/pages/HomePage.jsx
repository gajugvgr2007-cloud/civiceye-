import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Cpu,
  FileText,
  Flame,
  GitMerge,
  LayoutDashboard,
  Layers,
  MapPin,
} from "lucide-react";
import { getStats } from "../api";
import CivicEyeBeaconLogo from "../components/CivicEyeBeaconLogo";

const STEPS = [
  {
    step: "01",
    title: "Capture Geo-Tagged Photo",
    description:
      "Snap a road hazard with the built-in GPS Map Camera. Exact 6-decimal coordinates, address, and IST timestamp stamp cleanly below the frame.",
    icon: Camera,
    accent: "text-cyan-400 bg-cyan-500/10 ring-cyan-400/30",
  },
  {
    step: "02",
    title: "Instant AI Pothole Check",
    description:
      "Our trained YOLOv8n / ONNX vision model verifies real road hazards in milliseconds and rejects blank or unrelated uploads automatically.",
    icon: Cpu,
    accent: "text-sky-400 bg-sky-500/10 ring-sky-400/30",
  },
  {
    step: "03",
    title: "25 m Merge & Priority Map",
    description:
      "Duplicate citizen reports within 25 meters merge into one issue, boosting its severity score for city repair teams on the priority map.",
    icon: MapPin,
    accent: "text-emerald-400 bg-emerald-500/10 ring-emerald-400/30",
  },
];

export default function HomePage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getStats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch(() => {
        if (!cancelled) setStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const duplicatesMerged = stats
    ? Math.max(0, (stats.total_reports ?? 0) - (stats.total_issues ?? 0))
    : 0;

  return (
    <main className="min-h-[calc(100vh-57px)] bg-slate-950 text-white">
      {/* Deep Navy Hero with Subtle Grid & Radial Glow */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div className="bg-civic-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute left-1/2 top-12 h-80 w-80 -translate-x-1/2 rounded-full bg-cyan-500/15 blur-3xl sm:h-[420px] sm:w-[420px]" />

        <div className="relative mx-auto flex max-w-5xl flex-col items-center px-4 pb-12 pt-10 text-center sm:pb-16 sm:pt-14">
          <CivicEyeBeaconLogo size="lg" />

          <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-slate-900/80 px-3.5 py-1 text-xs font-semibold tracking-wide text-cyan-300 backdrop-blur">
            <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
            SDG 11 · Smart Urban Road Safety
          </span>

          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            CivicEye – Geo-Tagged Urban Infrastructure Reporting System
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Empowering citizens and municipal engineers with AI-verified pothole detection,
            6-decimal GPS Map Camera evidence, and automated 25 m duplicate clustering.
          </p>

          {/* Primary CTAs */}
          <div className="mt-7 flex w-full max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Link
              to="/report"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-sky-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-cyan-500/25 transition hover:from-cyan-400 hover:to-sky-500 active:scale-[0.99]"
            >
              <Camera className="h-4 w-4" />
              Report a Road Hazard
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              to="/admin"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/90 px-6 py-3.5 text-sm font-bold text-slate-100 shadow-sm transition hover:border-slate-500 hover:bg-slate-800"
            >
              <LayoutDashboard className="h-4 w-4 text-cyan-400" />
              Admin Priority Dashboard
            </Link>
          </div>

          {/* Live KPI Stats Strip */}
          <div className="mt-10 grid w-full grid-cols-2 gap-3 text-left sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Active Issues</span>
                <Layers className="h-4 w-4 text-cyan-400" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-white">
                {stats ? stats.total_issues : "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">25 m clustered hazards</p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Citizen Reports</span>
                <FileText className="h-4 w-4 text-sky-400" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-white">
                {stats ? stats.total_reports : "—"}
              </p>
              <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-cyan-300">
                <GitMerge className="h-3 w-3" />
                {stats ? `${duplicatesMerged} merged` : "Live sync"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>High Priority</span>
                <Flame className="h-4 w-4 text-rose-400" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-rose-400">
                {stats ? stats.by_priority?.High ?? 0 : "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Severity score ≥ 66</p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 backdrop-blur">
              <div className="flex items-center justify-between text-xs font-medium text-slate-400">
                <span>Resolved</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-emerald-400">
                {stats ? stats.by_status?.Resolved ?? 0 : "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">Verified &amp; repaired</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Visual How It Works */}
      <section className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
        <div className="mb-8 text-center">
          <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
            How CivicEye Works
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            End-to-end automated pipeline from roadside capture to municipal action
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.step}
                className="relative rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-slate-700"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-500">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
