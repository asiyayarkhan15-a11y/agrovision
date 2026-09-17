// The only place that knows the server address. See docs/API_CONTRACT.md for the endpoints.
//
// While testing locally: your laptop's Wi-Fi IP (run `ipconfig`), phone on the same Wi-Fi.
// After the Render deploy: replace with https://<service-name>.onrender.com
export const API_BASE_URL = "http://192.168.1.10:5000";

// Render's free tier can take ~60 s to wake up, so allow a long timeout.
const TIMEOUT_MS = 70000;

export class ApiError extends Error {
  constructor(code, message, fields) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { ...options, signal: controller.signal });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const err = body?.error ?? {};
      throw new ApiError(err.code ?? "server_error", err.message ?? "Something went wrong", err.fields);
    }
    return body;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e.name === "AbortError") throw new ApiError("timeout", "The server took too long to respond");
    throw new ApiError("network_error", "Could not reach the server");
  } finally {
    clearTimeout(timer);
  }
}

export function checkHealth() {
  return request("/api/health");
}

// soil: { N, P, K, temperature, humidity, ph, rainfall } as numbers
export function recommendCrop(soil) {
  return request("/api/recommend-crop", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(soil),
  });
}

// photoUri: local file URI from the camera or gallery; crop: "wheat" | "rice" | "cotton"
export function detectDisease(photoUri, crop) {
  const form = new FormData();
  form.append("image", { uri: photoUri, name: "leaf.jpg", type: "image/jpeg" });
  if (crop) form.append("crop", crop);
  return request("/api/detect-disease", { method: "POST", body: form });
}
