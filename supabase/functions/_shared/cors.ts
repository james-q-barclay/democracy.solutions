// CORS headers for Edge Functions
// Used by all functions for browser requests

// Allowed origins - add production domains when deployed
const ALLOWED_ORIGINS = [
  "http://localhost:5173", // SvelteKit dev server
  "http://127.0.0.1:5173", // Alternative localhost
];

// Add production origin from environment if set
const PRODUCTION_ORIGIN = Deno.env.get("ALLOWED_ORIGIN");
if (PRODUCTION_ORIGIN) {
  ALLOWED_ORIGINS.push(PRODUCTION_ORIGIN);
}

function getAllowedOrigin(requestOrigin: string | null): string | null {
  if (!requestOrigin) return null;
  return ALLOWED_ORIGINS.includes(requestOrigin) ? requestOrigin : null;
}

export function getCorsHeaders(requestOrigin: string | null): HeadersInit {
  const allowedOrigin = getAllowedOrigin(requestOrigin);

  return {
    "Access-Control-Allow-Origin": allowedOrigin ?? "",
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Credentials": "true",
    // Only set Vary if we're doing origin checking
    ...(allowedOrigin ? { Vary: "Origin" } : {}),
  };
}

// Legacy export for backward compatibility (returns restrictive headers)
export const corsHeaders = getCorsHeaders("http://localhost:5173");

export function handleCors(req: Request): Response | null {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("Origin");
    const headers = getCorsHeaders(origin);

    // If origin not allowed, return 403
    if (!headers["Access-Control-Allow-Origin"]) {
      return new Response("Origin not allowed", { status: 403 });
    }

    return new Response("ok", { headers });
  }
  return null;
}

// Helper to add CORS headers to any response
export function withCors(response: Response, req: Request): Response {
  const origin = req.headers.get("Origin");
  const headers = getCorsHeaders(origin);

  // Clone response and add CORS headers
  const newHeaders = new Headers(response.headers);
  Object.entries(headers).forEach(([key, value]) => {
    if (value) newHeaders.set(key, value);
  });

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}
