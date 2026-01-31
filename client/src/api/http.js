import { supabase } from "../supabase";

const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:8080" : "");

export async function fetchWithAuth(path, options = {}) {
  if (!API_URL) {
    throw new Error("VITE_API_URL is not set. Add it to client/.env and restart Vite.");
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const accessToken = data.session?.access_token;

  const headers = new Headers(options.headers || {});
  headers.set("Accept", "application/json");
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (res.status === 401) {
    // Save current route so PostAuth can send user back.
    sessionStorage.setItem("returnTo", window.location.pathname + window.location.search);
    window.location.assign("/login");
    throw new Error("Unauthorized");
  }

  const contentType = res.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await res.json() : await res.text();

  if (!res.ok) {
    const message =
      typeof payload === "object" && payload && "error" in payload
        ? payload.error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }

  return payload;
}

