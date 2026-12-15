import { useId } from "react";

const SIZE_MAP = {
  sm: "h-9 w-11",
  md: "h-20 w-24",
  lg: "h-28 w-36 sm:h-32 sm:w-44",
};

export default function CivicEyeBeaconLogo({ size = "lg", showRings = true, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.lg;

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${sizeClass} ${className}`}
      aria-hidden="true"
    >
      {showRings && size !== "sm" && (
        <>
          <span className="animate-pk-radar pointer-events-none absolute h-24 w-24 rounded-full border border-cyan-400/45 sm:h-28 sm:w-28" />
          <span className="animate-pk-radar-delay pointer-events-none absolute h-24 w-24 rounded-full border border-indigo-400/35 sm:h-28 sm:w-28" />
        </>
      )}

      {size !== "sm" && (
        <span className="pointer-events-none absolute inset-4 rounded-full bg-cyan-500/20 blur-2xl" />
      )}

      <svg
        viewBox="0 0 160 110"
        className="relative h-full w-full overflow-visible drop-shadow-[0_6px_18px_rgba(14,165,233,0.35)]"
      >
        <defs>
          <linearGradient id={`${uid}-upper-arc`} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>

          <linearGradient id={`${uid}-lower-arc`} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#4f46e5" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>

          <linearGradient id={`${uid}-lens-housing`} x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="50%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>

          <radialGradient id={`${uid}-iris`} cx="46%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#f0f9ff" />
            <stop offset="32%" stopColor="#67e8f9" />
            <stop offset="68%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </radialGradient>
        </defs>

        {/* Horizontal geometric eye / aperture dark backing */}
        <path
          d="M12 55 C42 16, 118 16, 148 55 C118 94, 42 94, 12 55 Z"
          fill={`url(#${uid}-lens-housing)`}
          fillOpacity="0.92"
        />

        {/* Upper & lower futuristic glowing geometric arcs */}
        <path
          d="M10 55 C42 15, 118 15, 150 55"
          fill="none"
          stroke={`url(#${uid}-upper-arc)`}
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M150 55 C118 95, 42 95, 10 55"
          fill="none"
          stroke={`url(#${uid}-lower-arc)`}
          strokeWidth="4.2"
          strokeLinecap="round"
        />

        {/* Sharp horizontal corner accent nodes */}
        <polygon points="4,55 12,51 12,59" fill="#38bdf8" />
        <polygon points="156,55 148,51 148,59" fill="#38bdf8" />

        {/* Precision circular tech lens ring */}
        <circle
          cx="80"
          cy="55"
          r="30"
          fill="#020617"
          fillOpacity="0.85"
          stroke="#475569"
          strokeWidth="2"
        />
        <circle
          cx="80"
          cy="55"
          r="25"
          fill="none"
          stroke="#38bdf8"
          strokeOpacity="0.55"
          strokeWidth="1.4"
          strokeDasharray="10 6"
        />

        {/* 4 subtle cardinal radar crosshair ticks (N, S, E, W) */}
        <g stroke="#67e8f9" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.85">
          <line x1="80" y1="21" x2="80" y2="29" />
          <line x1="80" y1="81" x2="80" y2="89" />
          <line x1="46" y1="55" x2="54" y2="55" />
          <line x1="106" y1="55" x2="114" y2="55" />
        </g>

        {/* Luminous twinkling cyan-blue center iris / core */}
        <g className="animate-pk-twinkle">
          <circle
            cx="80"
            cy="55"
            r="16"
            fill={`url(#${uid}-iris)`}
            stroke="#bae6fd"
            strokeWidth="1.5"
          />
          <circle
            cx="80"
            cy="55"
            r="8.5"
            fill="none"
            stroke="#e0f2fe"
            strokeOpacity="0.7"
            strokeWidth="1"
          />
          <circle cx="80" cy="55" r="4" fill="#0f172a" fillOpacity="0.65" />
          <circle cx="75.5" cy="50.5" r="2.6" fill="#ffffff" fillOpacity="0.95" />
        </g>
      </svg>
    </div>
  );
}
