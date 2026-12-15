import { useEffect, useRef, useState } from "react";
import { Camera, Clock, MapPin, ShieldCheck, Upload, X } from "lucide-react";
import { formatIstTimestamp } from "../utils/gpsStamp";

export default function CameraViewfinderModal({
  open,
  latitude,
  longitude,
  address,
  onCaptureBlob,
  onFallbackInput,
  onClose,
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraError, setCameraError] = useState("");
  const [ready, setReady] = useState(false);
  const [nowText, setNowText] = useState(() => formatIstTimestamp());

  useEffect(() => {
    if (!open) return undefined;
    const timer = setInterval(() => {
      setNowText(formatIstTimestamp());
    }, 1000);
    return () => clearInterval(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setCameraError("");
    setReady(false);

    async function startStream() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError("Live camera API unavailable in this browser. Use device camera fallback below.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err?.name === "NotAllowedError"
              ? "Camera permission denied. Allow camera access or use the standard camera picker."
              : "Could not start live rear camera. Use the standard camera picker below."
          );
        }
      }
    }

    startStream();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open]);

  if (!open) return null;

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const captured = new File([blob], `civiceye-cam-${Date.now()}.jpg`, {
            type: "image/jpeg",
          });
          onCaptureBlob(captured);
        }
      },
      "image/jpeg",
      0.92
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="GPS Map Camera Viewfinder"
      className="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-cyan-400" />
          <span className="text-sm font-bold tracking-tight">GPS Map Camera</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close camera"
          className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Live Video + HUD Overlay */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {cameraError ? (
          <div className="mx-4 max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-5 text-center">
            <Camera className="mx-auto mb-3 h-8 w-8 text-cyan-400" />
            <p className="text-sm font-medium text-slate-200">{cameraError}</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onFallbackInput();
              }}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-500"
            >
              <Upload className="h-4 w-4" />
              Open Device Camera / Picker
            </button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full object-cover"
            />

            {/* Live Bottom HUD Overlay (preview only — stamped below photo on capture) */}
            <div className="pointer-events-none absolute inset-x-3 bottom-3 mx-auto max-w-lg rounded-2xl border border-cyan-500/30 bg-slate-950/80 p-3 backdrop-blur-md sm:inset-x-4 sm:bottom-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/30 bg-slate-900 text-cyan-400">
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold text-cyan-300">
                      <ShieldCheck className="h-3 w-3" />
                      CivicEye Geo-Tagged
                    </span>
                    <span className="truncate font-medium text-slate-200">
                      {address || "Belagavi, Karnataka"}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs font-bold text-white">
                    Lat: {Number(latitude).toFixed(6)}, Lon: {Number(longitude).toFixed(6)}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-300">
                    <Clock className="h-3 w-3 text-cyan-400" />
                    {nowText}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Shutter Controls */}
      {!cameraError && (
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-900 px-6 py-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onFallbackInput();
            }}
            className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Native Cam
          </button>

          <button
            type="button"
            onClick={handleSnap}
            disabled={!ready}
            aria-label="Capture geo-tagged photo"
            className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-cyan-400 bg-white p-1 shadow-lg shadow-cyan-500/30 transition active:scale-95 disabled:opacity-40"
          >
            <span className="h-full w-full rounded-full bg-slate-900" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
