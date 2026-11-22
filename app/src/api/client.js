// The only place that knows the server address. See docs/API_CONTRACT.md for the endpoints.
//
// The backend runs on the laptop, so the address changes whenever the router hands out a new IP.
// Order used: an address saved on the phone (Profile -> Server) > the machine serving the Expo bundle
// > the fallback below. Set the fallback to a deployed URL if the backend ever moves online.
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as LegacyFileSystem from "expo-file-system/legacy";

const PORT = 5000;
const FALLBACK_URL = "http://192.168.1.8:5000";
const STORAGE_KEY = "agrovision.serverUrl";

// while testing through Expo Go, the bundle comes from the laptop: reuse that host
function expoHostUrl() {
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost;
  const host = hostUri?.split(":")[0];
  return host ? `http://${host}:${PORT}` : null;
}

let baseUrl = expoHostUrl() ?? FALLBACK_URL;

export function getBaseUrl() {
  return baseUrl;
}

// called once at startup, so a saved address survives restarts
export async function loadSavedBaseUrl() {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved) baseUrl = saved;
  } catch {
    // no stored value: keep the detected one
  }
  return baseUrl;
}

export async function setBaseUrl(url) {
  baseUrl = url.trim().replace(/\/+$/, "");
  try {
    await AsyncStorage.setItem(STORAGE_KEY, baseUrl);
  } catch {
    // saving is a convenience; the address still works for this session
  }
  return baseUrl;
}

export async function clearSavedBaseUrl() {
  baseUrl = expoHostUrl() ?? FALLBACK_URL;
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // nothing saved
  }
  return baseUrl;
}

// a slow laptop reply or a sleeping server: allow a long timeout
const TIMEOUT_MS = 70000;

export class ApiError extends Error {
  constructor(code, message, fields) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}

function failFromBody(status, body) {
  const err = body?.error ?? {};
  return new ApiError(err.code ?? "server_error", err.message ?? "Something went wrong", err.fields);
}

async function request(path, options = {}, timeout = TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${baseUrl}${path}`, { ...options, signal: controller.signal });
    const body = await response.json().catch(() => null);
    if (!response.ok) throw failFromBody(response.status, body);
    return body;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e.name === "AbortError") throw new ApiError("timeout", "The server took too long to respond");
    throw new ApiError("network_error", "Could not reach the server");
  } finally {
    clearTimeout(timer);
  }
}

export function checkHealth(timeout) {
  return request("/api/health", {}, timeout);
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
//
// Uploaded with expo-file-system rather than fetch + FormData: on iOS the FormData file upload
// never leaves the phone. While debugging, the real error text is shown instead of a friendly message.
export async function detectDisease(photoUri, crop) {
  const url = `${baseUrl}/api/detect-disease`;
  console.log("[detect] uploading", photoUri, "to", url, "crop:", crop);

  let result;
  try {
    result = await LegacyFileSystem.uploadAsync(url, photoUri, {
      httpMethod: "POST",
      uploadType: LegacyFileSystem.FileSystemUploadType.MULTIPART,
      fieldName: "image",
      mimeType: "image/jpeg",
      parameters: crop ? { crop } : undefined,
    });
    console.log("[detect] status", result.status, "body", String(result.body).slice(0, 300));
  } catch (e) {
    console.log("[detect] FAILED", e?.name, e?.message, e);
    throw new ApiError("network_error", `${e?.name ?? "Error"}: ${e?.message ?? String(e)}`);
  }

  let body = null;
  try {
    body = JSON.parse(result.body);
  } catch {
    // keep body null and fall through to the checks below
  }

  if (result.status < 200 || result.status >= 300) throw failFromBody(result.status, body);
  if (!body) throw new ApiError("server_error", "The server sent an unreadable response");
  return body;
}
