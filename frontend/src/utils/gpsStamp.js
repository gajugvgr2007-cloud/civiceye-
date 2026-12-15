const geocodeCache = new Map();

export function formatIstTimestamp(date = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).formatToParts(date);

    const map = {};
    for (const p of parts) {
      map[p.type] = p.value;
    }
    const period = (map.dayPeriod || "").toUpperCase();
    return `${map.day}/${map.month}/${map.year} ${map.hour}:${map.minute}:${map.second} ${period} IST`;
  } catch {
    return `${date.toLocaleString()} IST`;
  }
}

export async function reverseGeocode(lat, lng) {
  const key = `${Number(lat).toFixed(5)},${Number(lng).toFixed(5)}`;
  if (geocodeCache.has(key)) {
    return geocodeCache.get(key);
  }

  const fallback = "GPS Verified Road Location";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      Number(lat).toFixed(6)
    )}&lon=${encodeURIComponent(Number(lng).toFixed(6))}&zoom=18&addressdetails=1`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      return fallback;
    }
    const data = await res.json();
    const addr = data?.address || {};
    const parts = [
      addr.road || addr.pedestrian || addr.residential,
      addr.neighbourhood || addr.suburb || addr.village,
      addr.city || addr.town || addr.county || addr.state_district,
      addr.state,
    ].filter(Boolean);

    const formatted =
      parts.length > 0
        ? parts.slice(0, 3).join(", ")
        : (data?.display_name || fallback).split(",").slice(0, 3).join(",").trim();

    const finalAddr = formatted || fallback;
    geocodeCache.set(key, finalAddr);
    return finalAddr;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}

function loadImageFromFile(fileOrBlob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fileOrBlob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to encode stamped JPEG image."));
      },
      "image/jpeg",
      quality
    );
  });
}

function drawTruncatedText(ctx, text, x, y, maxWidth) {
  if (!text) return;
  let str = String(text);
  if (ctx.measureText(str).width <= maxWidth) {
    ctx.fillText(str, x, y);
    return;
  }
  while (str.length > 3 && ctx.measureText(`${str}...`).width > maxWidth) {
    str = str.slice(0, -1);
  }
  ctx.fillText(`${str}...`, x, y);
}

/**
 * Appends a dark GPS Map Camera footer strip BELOW the original photo so 0%
 * of the road surface / pothole area is ever occluded for AI inference.
 */
export async function stampPhotoWithGpsFooter(
  fileOrBlob,
  { latitude, longitude, address = "GPS Verified Road Location", timestamp }
) {
  const img = await loadImageFromFile(fileOrBlob);
  const maxWidth = 1600;
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const drawW = Math.max(1, Math.round(img.width * scale));
  const drawH = Math.max(1, Math.round(img.height * scale));
  const footerH = Math.max(88, Math.round(drawW * 0.165));

  const canvas = document.createElement("canvas");
  canvas.width = drawW;
  canvas.height = drawH + footerH;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable.");
  }

  // 1. Original photo untouched in upper area
  ctx.drawImage(img, 0, 0, drawW, drawH);

  // 2. Dark navy GPS Map Camera footer strip below photo
  const fy = drawH;
  const grad = ctx.createLinearGradient(0, fy, drawW, fy + footerH);
  grad.addColorStop(0, "#090f1f");
  grad.addColorStop(1, "#0f172a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, fy, drawW, footerH);

  // Top cyan accent border
  ctx.fillStyle = "#0ea5e9";
  ctx.fillRect(0, fy, drawW, Math.max(2, Math.round(footerH * 0.03)));

  // Left mini map-pin card graphic
  const pad = Math.round(footerH * 0.14);
  const boxSize = footerH - pad * 2;
  const boxX = pad;
  const boxY = fy + pad;

  ctx.fillStyle = "#162036";
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = Math.max(1, Math.round(drawW * 0.002));
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxSize, boxSize, Math.round(boxSize * 0.16));
  ctx.fill();
  ctx.stroke();

  // Subtle mini map grid lines inside card
  ctx.strokeStyle = "rgba(56, 189, 248, 0.18)";
  ctx.lineWidth = 1;
  for (let i = 1; i <= 2; i += 1) {
    const gx = boxX + (boxSize * i) / 3;
    const gy = boxY + (boxSize * i) / 3;
    ctx.beginPath();
    ctx.moveTo(gx, boxY + 4);
    ctx.lineTo(gx, boxY + boxSize - 4);
    ctx.moveTo(boxX + 4, gy);
    ctx.lineTo(boxX + boxSize - 4, gy);
    ctx.stroke();
  }

  // Cyan pin inside mini map card
  const cx = boxX + boxSize / 2;
  const cy = boxY + boxSize * 0.44;
  const pinR = boxSize * 0.22;
  ctx.fillStyle = "rgba(34, 211, 238, 0.24)";
  ctx.beginPath();
  ctx.arc(cx, cy, pinR * 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(cx, cy, pinR, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - pinR * 0.72, cy + pinR * 0.55);
  ctx.lineTo(cx, boxY + boxSize * 0.84);
  ctx.lineTo(cx + pinR * 0.72, cy + pinR * 0.55);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(cx, cy, pinR * 0.42, 0, Math.PI * 2);
  ctx.fill();

  // Right metadata text block
  const textX = boxX + boxSize + pad;
  const maxTextW = Math.max(80, drawW - textX - pad);
  const titlePx = Math.max(11, Math.round(footerH * 0.19));
  const coordPx = Math.max(11, Math.round(footerH * 0.185));
  const metaPx = Math.max(10, Math.round(footerH * 0.165));

  ctx.textBaseline = "middle";

  // Row 1: CivicEye badge + Address
  const row1Y = fy + footerH * 0.25;
  ctx.font = `700 ${titlePx}px system-ui, -apple-system, sans-serif`;
  const badgeText = "CivicEye Geo-Tagged";
  const badgePadX = Math.round(titlePx * 0.55);
  const badgeW = Math.min(maxTextW * 0.48, ctx.measureText(badgeText).width + badgePadX * 2);
  const badgeH = Math.round(titlePx * 1.45);
  ctx.fillStyle = "rgba(14, 165, 233, 0.22)";
  ctx.beginPath();
  ctx.roundRect(textX, row1Y - badgeH / 2, badgeW, badgeH, Math.round(badgeH / 2));
  ctx.fill();
  ctx.fillStyle = "#38bdf8";
  drawTruncatedText(ctx, badgeText, textX + badgePadX, row1Y, badgeW - badgePadX * 2);

  const addrX = textX + badgeW + Math.round(pad * 0.6);
  const addrMaxW = drawW - addrX - pad;
  if (addrMaxW > 40) {
    ctx.fillStyle = "#e2e8f0";
    ctx.font = `600 ${metaPx}px system-ui, -apple-system, sans-serif`;
    drawTruncatedText(ctx, address || "Belagavi, Karnataka", addrX, row1Y, addrMaxW);
  }

  // Row 2: 6-decimal GPS Coordinates
  const row2Y = fy + footerH * 0.54;
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${coordPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const coordLine = `Lat: ${Number(latitude).toFixed(6)}, Lon: ${Number(longitude).toFixed(6)}`;
  drawTruncatedText(ctx, coordLine, textX, row2Y, maxTextW);

  // Row 3: IST Timestamp
  const row3Y = fy + footerH * 0.80;
  ctx.fillStyle = "#94a3b8";
  ctx.font = `500 ${metaPx}px system-ui, -apple-system, sans-serif`;
  drawTruncatedText(ctx, timestamp || formatIstTimestamp(), textX, row3Y, maxTextW);

  let blob = await canvasToJpegBlob(canvas, 0.9);
  if (blob.size > 9.5 * 1024 * 1024) {
    blob = await canvasToJpegBlob(canvas, 0.76);
  }

  const origName = fileOrBlob?.name || "capture.jpg";
  const stem = origName.replace(/\.[^.]+$/, "");
  return new File([blob], `${stem}-geotagged.jpg`, { type: "image/jpeg" });
}
