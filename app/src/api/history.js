// Saves leaf scans and crop recommendations to Supabase for logged-in farmers, and reads them back.
// The tables and their security rules are created in the Supabase SQL editor (see docs).
import { supabase } from "../supabase";

// saving must never break a result screen, so errors are only logged
export async function saveScan(crop, result) {
  const { error } = await supabase.from("scans").insert({
    crop,
    status: result.status,
    disease: result.prediction?.label ?? null,
    confidence: result.prediction?.confidence ?? null,
    model_version: result.model_version ?? null,
  });
  if (error) console.log("[history] scan not saved:", error.message);
}

export async function saveRecommendation(soil, result) {
  const { error } = await supabase.from("crop_recommendations").insert({
    nitrogen: soil.N,
    phosphorus: soil.P,
    potassium: soil.K,
    temperature: soil.temperature,
    humidity: soil.humidity,
    ph: soil.ph,
    rainfall: soil.rainfall,
    top_crop: result.recommendations[0].crop,
    recommendations: result.recommendations,
    model_version: result.model_version ?? null,
  });
  if (error) console.log("[history] recommendation not saved:", error.message);
}

// newest first; Row Level Security returns only this farmer's rows
export async function loadHistory() {
  const [scans, crops] = await Promise.all([
    supabase.from("scans").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("crop_recommendations").select("*").order("created_at", { ascending: false }).limit(50),
  ]);
  if (scans.error) throw scans.error;
  if (crops.error) throw crops.error;
  return { scans: scans.data, recommendations: crops.data };
}