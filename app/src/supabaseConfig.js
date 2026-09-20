// Paste the values from the Supabase dashboard -> Project Settings -> API.
// The anon key is meant to be shipped inside the app; access is controlled by Row Level Security.
export const SUPABASE_URL = "https://vjuraqiimtjdaibckuvp.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_7cSE2TcEAl1cv7I7hsx22Q_McmKl3Lz";

export const isSupabaseConfigured = !SUPABASE_URL.startsWith("PASTE");
