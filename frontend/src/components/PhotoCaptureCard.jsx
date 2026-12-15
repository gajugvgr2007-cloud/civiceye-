import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, MapPin, Stamp, Trash2, UploadCloud } from "lucide-react";
import CameraViewfinderModal from "./CameraViewfinderModal";
import { formatIstTimestamp, reverseGeocode, stampPhotoWithGpsFooter } from "../utils/gpsStamp";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 10 * 1024 * 1024;

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PhotoCaptureCard({ file, onFileChange, latitude, longitude }) {
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const [rawFile, setRawFile] = useState(null);
  const [captureTime, setCaptureTime] = useState("");
  const [stampEnabled, setStampEnabled] = useState(true);
  const [stamping, setStamping] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [address, setAddress] = useState("Belagavi, Karnataka");

  const [previewUrl, setPreviewUrl] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState("");

  // Sync external reset (e.g. "Report Another Hazard")
  useEffect(() => {
    if (!file) {
      setRawFile(null);
      setCaptureTime("");
    }
  }, [file]);

  // Reverse-geocode current coordinates for the HUD & bottom stamp
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      const resolved = await reverseGeocode(latitude, longitude);
      if (!cancelled) {
        setAddress(resolved);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [latitude, longitude]);

  // Generate or clear preview object URL
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Apply or remove bottom GPS footer stamp when rawFile / toggle / coords / address change
  useEffect(() => {
    if (!rawFile) return undefined;

    if (!stampEnabled) {
      onFileChange(rawFile);
      return undefined;
    }

    let cancelled = false;
    setStamping(true);
    stampPhotoWithGpsFooter(rawFile, {
      latitude,
      longitude,
      address,
      timestamp: captureTime || formatIstTimestamp(),
    })
      .then((stampedFile) => {
        if (!cancelled) {
          onFileChange(stampedFile);
        }
      })
      .catch(() => {
        if (!cancelled) {
          onFileChange(rawFile);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setStamping(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [rawFile, stampEnabled, latitude, longitude, address, captureTime, onFileChange]);

  const validateAndSelect = (selected) => {
    if (!selected) return;
    if (!ALLOWED_TYPES.has(selected.type)) {
      setValidationError("Unsupported file type. Please upload a JPEG, PNG, or WebP image.");
      return;
    }
    if (selected.size > MAX_BYTES) {
      setValidationError(
        `Image is ${formatBytes(selected.size)}. Maximum allowed size is 10 MB.`
      );
      return;
    }
    setValidationError("");
    setCaptureTime(formatIstTimestamp());
    setRawFile(selected);
  };

  const handleInputChange = (e) => {
    const selected = e.target.files?.[0];
    validateAndSelect(selected);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const dropped = e.dataTransfer.files?.[0];
    validateAndSelect(dropped);
  };

  const handleClear = () => {
    setValidationError("");
    setRawFile(null);
    setCaptureTime("");
    onFileChange(null);
  };

  const handleOpenCamera = () => {
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === "function") {
      setCameraOpen(true);
    } else {
      cameraInputRef.current?.click();
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">1. Capture Hazard Photo</h2>
          <p className="text-xs text-slate-500">JPEG, PNG or WebP up to 10 MB</p>
        </div>
        {file && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        )}
      </div>

      {/* GPS Map Camera Stamp Toggle */}
      <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
            <Stamp className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900">GPS Map Camera Stamp</p>
            <p className="text-[11px] text-slate-500">
              Appends 6-decimal GPS, address &amp; IST time below photo (0% road occlusion).
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={stampEnabled}
          aria-label="Toggle GPS Map Camera Stamp"
          onClick={() => setStampEnabled((prev) => !prev)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
            stampEnabled ? "bg-sky-600" : "bg-slate-300"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
              stampEnabled ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </button>
      </div>

      {/* Hidden inputs: fallback rear camera capture + gallery/desktop picker */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleInputChange}
        className="hidden"
        aria-label="Capture photo with device camera"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        className="hidden"
        aria-label="Choose image from device"
      />

      {previewUrl ? (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
            <img
              src={previewUrl}
              alt="Selected hazard preview"
              className="max-h-80 w-full object-contain"
            />
            {stamping && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-xs font-semibold text-white">
                Applying GPS Geo-Tag Footer...
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 truncate font-medium text-slate-800">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-sky-600" />
              <span className="truncate">{file.name}</span>
            </span>
            <span>{formatBytes(file.size)}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleOpenCamera}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Camera className="h-4 w-4 text-sky-600" />
              Retake Photo
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ImagePlus className="h-4 w-4 text-slate-600" />
              Choose File
            </button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${
            dragActive
              ? "border-sky-500 bg-sky-50"
              : "border-slate-300 bg-slate-50/70 hover:border-slate-400"
          }`}
        >
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-sky-600">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-slate-800">
            Open GPS Map Camera or drop an image here
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Clear, close-up road hazard photos improve AI detection accuracy
          </p>
          <div className="mt-4 flex w-full max-w-xs flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={handleOpenCamera}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 active:scale-[0.99]"
            >
              <Camera className="h-4 w-4" />
              Take Photo
            </button>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ImagePlus className="h-4 w-4" />
              Gallery
            </button>
          </div>
        </div>
      )}

      {validationError && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
        >
          {validationError}
        </p>
      )}

      <CameraViewfinderModal
        open={cameraOpen}
        latitude={latitude}
        longitude={longitude}
        address={address}
        onCaptureBlob={(capturedFile) => {
          setCameraOpen(false);
          validateAndSelect(capturedFile);
        }}
        onFallbackInput={() => cameraInputRef.current?.click()}
        onClose={() => setCameraOpen(false)}
      />
    </section>
  );
}
