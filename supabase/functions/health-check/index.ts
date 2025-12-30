// Democracy Solutions - Health Check Edge Function
// Simple endpoint to verify Edge Runtime is working

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

import { createServiceClient } from "../_shared/supabase.ts";
import { successResponse, errorResponse } from "../_shared/responses.ts";
import { handleCors } from "../_shared/cors.ts";

Deno.serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Check database connection
    const supabase = createServiceClient();
    const { count, error } = await supabase
      .from("elections")
      .select("*", { count: "exact", head: true });

    if (error) {
      return errorResponse(`Database error: ${error.message}`, 500, "DB_ERROR");
    }

    return successResponse({
      status: "healthy",
      timestamp: new Date().toISOString(),
      database: "connected",
      elections_count: count,
      edge_runtime: "operational",
    });
  } catch (error) {
    return errorResponse(`Health check failed: ${error}`, 500, "HEALTH_CHECK_FAILED");
  }
});
