const defaultApiBaseUrl =
  typeof window !== "undefined"
    ? `http://${window.location.hostname}:8000`
    : "http://127.0.0.1:8000";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status, detail = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

async function parseError(response) {
  let detail = null;
  let message = `Request failed (${response.status})`;
  try {
    const data = await response.json();
    detail = data?.detail ?? data;
    if (typeof data?.detail === "string") {
      message = data.detail;
    } else if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
      message = data.detail.map((d) => d.msg).join("; ");
    }
  } catch {
    // Non-JSON error response; keep HTTP status message.
  }
  return new ApiError(message, response.status, detail);
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch (err) {
    throw new ApiError(
      "Unable to reach CivicEye backend. Check that the API server is running.",
      0,
      err
    );
  }

  if (!response.ok) {
    throw await parseError(response);
  }
  return response.json();
}

export function getUploadUrl(imageFile) {
  if (!imageFile) return null;
  return `${API_BASE_URL}/uploads/${imageFile}`;
}

export function getHealth() {
  return request("/health");
}

export function submitReport({ image, latitude, longitude, description = "" }) {
  const formData = new FormData();
  formData.append("image", image);
  formData.append("latitude", Number(latitude).toFixed(6));
  formData.append("longitude", Number(longitude).toFixed(6));
  formData.append("description", description);

  return request("/report", {
    method: "POST",
    body: formData,
  });
}

export function listIssues({ status, priority, limit } = {}) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (priority) params.set("priority", priority);
  if (limit !== undefined && limit !== null) params.set("limit", String(limit));
  const qs = params.toString();
  return request(`/issues${qs ? `?${qs}` : ""}`);
}

export function getIssue(issueId) {
  return request(`/issues/${issueId}`);
}

export function updateIssueStatus(issueId, status, adminKey) {
  return request(`/issues/${issueId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      "X-Admin-Key": adminKey,
    },
    body: JSON.stringify({ status }),
  });
}

export function getStats() {
  return request("/stats");
}
