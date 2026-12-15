import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { Crosshair, LocateFixed, MapPin, RefreshCw } from "lucide-react";
import { citizenPinIcon } from "../utils/mapIcons";

export const DEFAULT_CENTER = { lat: 15.8497, lng: 74.4977 }; // Belagavi, Karnataka

function MapRecenter({ lat, lng, trigger }) {
  const map = useMap();
  useEffect(() => {
    if (trigger > 0) {
      map.setView([lat, lng], Math.max(map.getZoom(), 16), { animate: true });
    }
  }, [lat, lng, trigger, map]);
  return null;
}

function InteractivePin({ position, onSelect }) {
  const markerRef = useRef(null);

  useMapEvents({
    click(e) {
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker) {
          const { lat, lng } = marker.getLatLng();
          onSelect(lat, lng);
        }
      },
    }),
    [onSelect]
  );

  return (
    <Marker
      draggable
      position={[position.lat, position.lng]}
      icon={citizenPinIcon}
      eventHandlers={eventHandlers}
      ref={markerRef}
    />
  );
}

export default function LocationCard({ latitude, longitude, onChange }) {
  const [accuracy, setAccuracy] = useState(null);
  const [gpsStatus, setGpsStatus] = useState("idle"); // idle | locating | locked | manual | error
  const [gpsMessage, setGpsMessage] = useState("");
  const [recenterTick, setRecenterTick] = useState(0);
  const [latText, setLatText] = useState(() => Number(latitude).toFixed(6));
  const [lngText, setLngText] = useState(() => Number(longitude).toFixed(6));
  const [editingAxis, setEditingAxis] = useState(null);

  useEffect(() => {
    if (editingAxis !== "lat") {
      setLatText(Number(latitude).toFixed(6));
    }
  }, [latitude, editingAxis]);

  useEffect(() => {
    if (editingAxis !== "lng") {
      setLngText(Number(longitude).toFixed(6));
    }
  }, [longitude, editingAxis]);

  const requestGps = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setGpsStatus("error");
      setGpsMessage("Browser geolocation unavailable. Click or drag the map pin to set location.");
      return;
    }

    setGpsStatus("locating");
    setGpsMessage("Acquiring GPS fix...");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        onChange(lat, lng);
        setLatText(lat.toFixed(6));
        setLngText(lng.toFixed(6));
        setAccuracy(Math.round(pos.coords.accuracy));
        setGpsStatus("locked");
        setGpsMessage("");
        setRecenterTick((t) => t + 1);
      },
      (err) => {
        setAccuracy(null);
        setGpsStatus("error");
        if (err.code === 1) {
          setGpsMessage("Location permission denied. Click or drag the pin on the map instead.");
        } else if (err.code === 3) {
          setGpsMessage("GPS timed out. Click or drag the pin on the map, or retry GPS.");
        } else {
          setGpsMessage("Unable to detect GPS. Click or drag the pin on the map.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  }, [onChange]);

  useEffect(() => {
    requestGps();
  }, [requestGps]);

  const handleManualPin = useCallback(
    (lat, lng) => {
      const nextLat = Number(lat.toFixed(6));
      const nextLng = Number(lng.toFixed(6));
      onChange(nextLat, nextLng);
      setLatText(nextLat.toFixed(6));
      setLngText(nextLng.toFixed(6));
      setAccuracy(null);
      setGpsStatus("manual");
      setGpsMessage("Pin adjusted manually on map.");
    },
    [onChange]
  );

  const handleCoordInput = (axis, rawValue) => {
    if (axis === "lat") {
      setLatText(rawValue);
    } else {
      setLngText(rawValue);
    }
    const parsed = parseFloat(rawValue);
    if (Number.isNaN(parsed)) return;
    if (axis === "lat" && parsed >= -90 && parsed <= 90) {
      onChange(Number(parsed.toFixed(6)), Number(longitude.toFixed(6)));
      setAccuracy(null);
      setGpsStatus("manual");
      setGpsMessage("Coordinates updated manually.");
      setRecenterTick((t) => t + 1);
    } else if (axis === "lng" && parsed >= -180 && parsed <= 180) {
      onChange(Number(latitude.toFixed(6)), Number(parsed.toFixed(6)));
      setAccuracy(null);
      setGpsStatus("manual");
      setGpsMessage("Coordinates updated manually.");
      setRecenterTick((t) => t + 1);
    }
  };

  const handleBlur = (axis) => {
    setEditingAxis(null);
    if (axis === "lat") {
      setLatText(Number(latitude).toFixed(6));
    } else {
      setLngText(Number(longitude).toFixed(6));
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">2. Hazard GPS Location</h2>
          <p className="text-xs text-slate-500">
            6-decimal precision via GPS, map pin, or manual entry
          </p>
        </div>
        <button
          type="button"
          onClick={requestGps}
          disabled={gpsStatus === "locating"}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 disabled:opacity-60"
        >
          {gpsStatus === "locating" ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LocateFixed className="h-3.5 w-3.5" />
          )}
          Use My GPS
        </button>
      </div>

      {/* Status pill */}
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        {gpsStatus === "locked" && accuracy !== null && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 ring-1 ring-emerald-200">
            <Crosshair className="h-3.5 w-3.5" />
            GPS locked (±{accuracy} m accuracy)
          </span>
        )}
        {gpsStatus === "locating" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 font-medium text-sky-700 ring-1 ring-sky-200">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            {gpsMessage}
          </span>
        )}
        {gpsStatus === "manual" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-200">
            <MapPin className="h-3.5 w-3.5 text-sky-600" />
            {gpsMessage}
          </span>
        )}
        {gpsStatus === "error" && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-800 ring-1 ring-amber-200">
            <MapPin className="h-3.5 w-3.5" />
            {gpsMessage}
          </span>
        )}
      </div>

      {/* Mini Leaflet Map */}
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <MapContainer
          center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]}
          zoom={15}
          scrollWheelZoom={true}
          className="h-56 w-full sm:h-64"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapRecenter lat={latitude} lng={longitude} trigger={recenterTick} />
          <InteractivePin
            position={{ lat: latitude, lng: longitude }}
            onSelect={handleManualPin}
          />
        </MapContainer>
      </div>

      {/* Coordinates inputs synced with GPS & map pin */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <label className="block rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70 focus-within:ring-2 focus-within:ring-sky-500">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Latitude
          </span>
          <input
            type="number"
            step="0.000001"
            min="-90"
            max="90"
            value={latText}
            onFocus={() => setEditingAxis("lat")}
            onBlur={() => handleBlur("lat")}
            onChange={(e) => handleCoordInput("lat", e.target.value)}
            aria-label="Latitude"
            className="mt-0.5 w-full bg-transparent font-mono font-semibold text-slate-800 focus:outline-none"
          />
        </label>
        <label className="block rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70 focus-within:ring-2 focus-within:ring-sky-500">
          <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-500">
            Longitude
          </span>
          <input
            type="number"
            step="0.000001"
            min="-180"
            max="180"
            value={lngText}
            onFocus={() => setEditingAxis("lng")}
            onBlur={() => handleBlur("lng")}
            onChange={(e) => handleCoordInput("lng", e.target.value)}
            aria-label="Longitude"
            className="mt-0.5 w-full bg-transparent font-mono font-semibold text-slate-800 focus:outline-none"
          />
        </label>
      </div>
    </section>
  );
}
