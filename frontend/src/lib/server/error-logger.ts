/**
 * Server-side error logging utility
 *
 * Logs errors to the Supabase error_logs table for debugging.
 * Used in +server.ts and +page.server.ts files.
 */

import { createSupabaseServerClient } from './supabase';

type Severity = 'debug' | 'info' | 'warning' | 'error' | 'critical';

interface ErrorLogContext {
  code?: string;
  endpoint?: string;
  method?: string;
  requestBody?: Record<string, unknown>;
  memberId?: string;
  sessionId?: string;
  severity?: Severity;
}

interface ErrorLogPayload {
  error_code: string | null;
  error_message: string;
  error_stack: string | null;
  endpoint: string | null;
  method: string | null;
  request_body: Record<string, unknown> | null;
  member_id: string | null;
  session_id: string | null;
  environment: string;
  client_info: Record<string, unknown> | null;
  severity: Severity;
}

/**
 * Log error to Supabase error_logs table (server-side)
 */
export async function logError(
  error: Error | string,
  context: ErrorLogContext = {}
): Promise<void> {
  const supabase = createSupabaseServerClient();

  const errorMessage = typeof error === 'string' ? error : error.message;
  const errorStack = error instanceof Error ? error.stack || null : null;

  const payload: ErrorLogPayload = {
    error_code: context.code || null,
    error_message: errorMessage,
    error_stack: errorStack,
    endpoint: context.endpoint || null,
    method: context.method || null,
    request_body: context.requestBody || null,
    member_id: context.memberId || null,
    session_id: context.sessionId || null,
    environment: process.env.NODE_ENV || 'development',
    client_info: null,
    severity: context.severity || 'error',
  };

  try {
    const { error: dbError } = await supabase.from('error_logs').insert(payload);

    if (dbError) {
      // Fallback to console if DB logging fails
      console.error('[ErrorLogger] Failed to log to database:', dbError.message);
    }
  } catch (err) {
    // Fallback to console if DB logging throws
    console.error('[ErrorLogger] Exception logging to database:', err);
  }
}

/**
 * Log info-level message
 */
export async function logInfo(
  message: string,
  context: Omit<ErrorLogContext, 'severity'> = {}
): Promise<void> {
  await logError(message, { ...context, severity: 'info' });
}

/**
 * Log warning-level message
 */
export async function logWarning(
  message: string,
  context: Omit<ErrorLogContext, 'severity'> = {}
): Promise<void> {
  await logError(message, { ...context, severity: 'warning' });
}
