import { useId } from "react";

const SIZE_MAP = {
  sm: "h-9 w-9",
  md: "h-20 w-20",
  lg: "h-32 w-32 sm:h-36 sm:w-36",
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
          <span className="animate-pk-radar pointer-events-none absolute inset-2 rounded-full border border-cyan-400/50" />
          <span className="animate-pk-radar-delay pointer-events-none absolute inset-2 rounded-full border border-sky-400/40" />
        </>
      )}

      {size !== "sm" && (
        <span className="pointer-events-none absolute inset-3 rounded-full bg-cyan-500/20 blur-xl" />
      )}

      <svg
        viewBox="0 0 120 120"
        className="relative h-full w-full overflow-visible drop-shadow-[0_6px_16px_rgba(2,132,199,0.35)]"
      >
        <defs>
          <linearGradient id={`${uid}-bezel`} x1="15%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="30%" stopColor="#64748b" />
            <stop offset="65%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>

          <linearGradient id={`${uid}-indigo`} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#312e81" />
            <stop offset="50%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e1b4b" />
          </linearGradient>

          <radialGradient id={`${uid}-core`} cx="45%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#f0f9ff" />
            <stop offset="35%" stopColor="#67e8f9" />
            <stop offset="72%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#0369a1" />
          </radialGradient>
        </defs>

        {/* Top pendant bail / crown */}
        <circle
          cx="60"
          cy="11"
          r="5.5"
          fill="none"
          stroke={`url(#${uid}-bezel)`}
          strokeWidth="3"
        />

        {/* Metallic faceted oval-teardrop outer pendant */}
        <path
          d="M60 15 C78 19 95 40 95 66 C95 92 79 109 60 112 C41 109 25 92 25 66 C25 40 42 19 60 15 Z"
          fill={`url(#${uid}-bezel)`}
          stroke="#cbd5e1"
          strokeOpacity="0.65"
          strokeWidth="1.4"
        />

        {/* Inner dark-indigo faceted chamber */}
        <path
          d="M60 22 C74 26 88 43 88 66 C88 87 75 101 60 104 C45 101 32 87 32 66 C32 43 46 26 60 22 Z"
          fill={`url(#${uid}-indigo)`}
          stroke="#475569"
          strokeWidth="1.2"
        />

        {/* Faceted bezel highlight ribs */}
        <path
          d="M60 22 L60 35 M60 91 L60 104 M32 66 L41 66 M79 66 L88 66"
          stroke="#94a3b8"
          strokeOpacity="0.45"
          strokeWidth="1.3"
          strokeLinecap="round"
        />

        {/* Luminous twinkling PK-remote core gem */}
        <g className="animate-pk-twinkle">
          <path
            d="M60 36 C71 42 79 53 79 66 C79 79 70 89 60 91 C50 89 41 79 41 66 C41 53 49 42 60 36 Z"
            fill={`url(#${uid}-core)`}
            stroke="#bae6fd"
            strokeWidth="1.5"
          />
          {/* Crystal inner facet lines */}
          <polygon
            points="60,42 72,64 60,84 48,64"
            fill="#e0f2fe"
            fillOpacity="0.32"
            stroke="#f0f9ff"
            strokeOpacity="0.65"
            strokeWidth="0.9"
          />
          <circle cx="56" cy="56" r="3.5" fill="#ffffff" fillOpacity="0.9" />
        </g>
      </svg>
    </div>
  );
}
