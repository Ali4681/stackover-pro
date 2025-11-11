// constants/api.ts
// For local development, default to your machine's LAN IP.
// You provided: 172.20.10.3 (port 8000)
const LOCAL_MACHINE_API = "http://172.20.10.3:8000";

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || LOCAL_MACHINE_API;

// Tips:
// - If using Android emulator, set EXPO_PUBLIC_API_URL to http://10.0.2.2:8000
// - If using iOS simulator, you can use http://127.0.0.1:8000
// - Physical devices on same Wi‑Fi will use 172.20.10.3 by default
