import { useCallback, useState } from "react";
import { AlertTriangle, Loader2, Send, Sparkles, XCircle } from "lucide-react";
import { ApiError, submitReport } from "../api";
import LocationCard, { DEFAULT_CENTER } from "../components/LocationCard";
import PhotoCaptureCard from "../components/PhotoCaptureCard";
import VerificationReceipt from "../components/VerificationReceipt";

export default function CitizenReportPage() {
  const [imageFile, setImageFile] = useState(null);
  const [coords, setCoords] = useState(DEFAULT_CENTER);
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [warning422, setWarning422] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [receipt, setReceipt] = useState(null);

  const handleCoordsChange = useCallback((lat, lng) => {
    setCoords({ lat, lng });
  }, []);

  const handleFileChange = useCallback((file) => {
    setImageFile(file);
    setWarning422("");
    setErrorMsg("");
  }, []);

  const handleReset = () => {
    setImageFile(null);
    setDescription("");
    setWarning422("");
    setErrorMsg("");
    setReceipt(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setWarning422("");
    setErrorMsg("");

    if (!imageFile) {
      setErrorMsg("Please capture or upload a hazard photo before submitting.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitReport({
        image: imageFile,
        latitude: coords.lat,
        longitude: coords.lng,
        description: description.trim(),
      });
      setReceipt(result);
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setWarning422(err.message);
      } else {
        setErrorMsg(err?.message || "Failed to submit hazard report. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-5 sm:py-8">
      <div className="mb-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">
          <Sparkles className="h-3.5 w-3.5" />
          AI-Verified Citizen Reporting
        </span>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Report a Road Hazard
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Snap a photo with your GPS location. YOLOv8n verifies and classifies the hazard
          automatically—no manual category selection required.
        </p>
      </div>

      {receipt ? (
        <VerificationReceipt result={receipt} onReset={handleReset} />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <PhotoCaptureCard
            file={imageFile}
            onFileChange={handleFileChange}
            latitude={coords.lat}
            longitude={coords.lng}
          />

          <LocationCard
            latitude={coords.lat}
            longitude={coords.lng}
            onChange={handleCoordsChange}
          />

          {/* 3. Optional Description (No manual category field) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <label
              htmlFor="hazard-description"
              className="block text-base font-semibold text-slate-900"
            >
              3. Notes <span className="text-xs font-normal text-slate-500">(Optional)</span>
            </label>
            <p className="mt-0.5 text-xs text-slate-500">
              YOLOv8n classifies the hazard type automatically from your photo. Add optional
              landmark details for city crews if helpful.
            </p>
            <textarea
              id="hazard-description"
              rows={3}
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., Near AITM main gate, left lane after speed breaker"
              className="mt-2.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </section>

          {/* 422 Amber Warning Banner */}
          {warning422 && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-sm"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="text-sm">
                <p className="font-bold">AI Verification Warning</p>
                <p className="mt-0.5 text-amber-900">{warning422}</p>
              </div>
            </div>
          )}

          {/* General / Network Error Banner */}
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-900 shadow-sm"
            >
              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div className="text-sm">
                <p className="font-bold">Submission Error</p>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Photo with AI...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Submit Verified Hazard Report
              </>
            )}
          </button>
        </form>
      )}
    </main>
  );
}
