import L from "leaflet";

/**
 * Create a self-contained SVG L.divIcon pin so Leaflet never relies on default
 * PNG marker paths that can break in Vite production bundles.
 */
export function createPinIcon({
  fill = "#0284c7",
  stroke = "#0f172a",
  size = 34,
  muted = false,
} = {}) {
  const height = Math.round(size * 1.25);
  const ringMarkup = muted
    ? `<circle cx="16" cy="15.5" r="14.5" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="3 2"/>`
    : "";
  const opacityAttr = muted ? 'opacity="0.72"' : "";
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${height}" viewBox="0 0 32 40" style="display:block;filter:drop-shadow(0 3px 5px rgba(15,23,42,0.35));" ${opacityAttr}>
      ${ringMarkup}
      <path d="M16 1C7.716 1 1 7.716 1 16c0 10.5 15 23 15 23s15-12.5 15-23C31 7.716 24.284 1 16 1z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      <circle cx="16" cy="15.5" r="5.5" fill="#ffffff"/>
    </svg>
  `.trim();

  return L.divIcon({
    html: svg,
    className: "civiceye-div-icon",
    iconSize: [size, height],
    iconAnchor: [size / 2, height - 2],
    popupAnchor: [0, -height + 6],
  });
}

export const citizenPinIcon = createPinIcon({
  fill: "#0284c7",
  stroke: "#0c4a6e",
  size: 34,
});

const PRIORITY_COLORS = {
  High: { fill: "#dc2626", stroke: "#7f1d1d" },
  Medium: { fill: "#d97706", stroke: "#78350f" },
  Low: { fill: "#059669", stroke: "#064e3b" },
};

export function getPriorityPinIcon(priority, status = "Reported") {
  const isResolved = status === "Resolved";
  const palette = PRIORITY_COLORS[priority] || { fill: "#475569", stroke: "#0f172a" };
  return createPinIcon({
    fill: palette.fill,
    stroke: isResolved ? "#94a3b8" : palette.stroke,
    size: 32,
    muted: isResolved,
  });
}
