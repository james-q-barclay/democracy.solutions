/**
 * Centralized Error Handling Utility
 *
 * Provides consistent error handling across the application:
 * - Shows user-friendly toast notifications
 * - Logs errors to Supabase error_logs table
 * - Captures context for debugging
 */

import { ui } from '$lib/stores/ui.svelte';
import { browser } from '$app/environment';
import type { SupabaseClient } from '@supabase/supabase-js';

// Error codes for categorization
export const ErrorCodes = {
  // Authentication errors
  AUTH_001: 'AUTH_001', // Session expired
  AUTH_002: 'AUTH_002', // Invalid credentials
  AUTH_003: 'AUTH_003', // Unauthorized access

  // Vote errors
  VOTE_001: 'VOTE_001', // Already voted
  VOTE_002: 'VOTE_002', // Election closed
  VOTE_003: 'VOTE_003', // Invalid option
  VOTE_004: 'VOTE_004', // Blockchain submission failed

  // Election errors
  ELEC_001: 'ELEC_001', // Election not found
  ELEC_002: 'ELEC_002', // Election loading failed

  // Network errors
  NET_001: 'NET_001', // Network request failed
  NET_002: 'NET_002', // Timeout

  // General errors
  GEN_001: 'GEN_001', // Unknown error
  GEN_002: 'GEN_002', // Validation error
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

type Severity = 'debug' | 'info' | 'warning' | 'error' | 'critical';

interface ErrorContext {
  code?: ErrorCode;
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

// User-friendly messages for error codes
const errorMessages: Record<ErrorCode, string> = {
  AUTH_001: 'Your session has expired. Please log in again.',
  AUTH_002: 'Invalid login credentials.',
  AUTH_003: 'You do not have permission to access this resource.',
  VOTE_001: 'You have already voted in this election.',
  VOTE_002: 'This election is closed.',
  VOTE_003: 'Invalid voting option selected.',
  VOTE_004: 'Failed to submit vote to blockchain. Please try again.',
  ELEC_001: 'Election not found.',
  ELEC_002: 'Failed to load election data.',
  NET_001: 'Network request failed. Please check your connection.',
  NET_002: 'Request timed out. Please try again.',
  GEN_001: 'An unexpected error occurred.',
  GEN_002: 'Please check your input and try again.',
};

/**
 * Get client info for error logging
 */
function getClientInfo(): Record<string, unknown> | null {
  if (!browser) return null;

  return {
    userAgent: navigator.userAgent,
    language: navigator.language,
    platform: navigator.platform,
    url: window.location.href,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Get user-friendly message for an error code
 */
export function getErrorMessage(code: ErrorCode): string {
  return errorMessages[code] || errorMessages.GEN_001;
}

/**
 * Log error to Supabase error_logs table
 */
async function logToDatabase(
  supabase: SupabaseClient | null,
  error: Error | string,
  context: ErrorContext
): Promise<void> {
  if (!supabase) {
    console.warn('[ErrorHandler] No Supabase client - skipping database log');
    return;
  }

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
    environment: import.meta.env.MODE,
    client_info: getClientInfo(),
    severity: context.severity || 'error',
  };

  try {
    const { error: dbError } = await supabase.from('error_logs').insert(payload);

    if (dbError) {
      console.error('[ErrorHandler] Failed to log to database:', dbError);
    }
  } catch (err) {
    console.error('[ErrorHandler] Exception logging to database:', err);
  }
}

/**
 * Handle an error with toast notification and optional database logging
 */
export function handleError(
  error: Error | string,
  context: ErrorContext = {},
  supabase: SupabaseClient | null = null
): void {
  const errorMessage = typeof error === 'string' ? error : error.message;

  // Determine user-facing message
  const userMessage = context.code ? getErrorMessage(context.code) : errorMessage;

  // Show toast notification
  if (context.severity === 'warning') {
    ui.warning(userMessage);
  } else if (context.severity === 'info') {
    ui.info(userMessage);
  } else {
    ui.error(userMessage);
  }

  // Log to console in development
  if (import.meta.env.DEV) {
    console.error('[ErrorHandler]', {
      message: errorMessage,
      code: context.code,
      context,
    });
  }

  // Log to database (async, don't block UI)
  logToDatabase(supabase, error, context);
}

/**
 * Handle a successful operation with toast notification
 */
export function handleSuccess(message: string): void {
  ui.success(message);
}

/**
 * Create a wrapped fetch that handles errors consistently
 */
export function createErrorHandler(supabase: SupabaseClient | null) {
  return {
    handle: (error: Error | string, context: ErrorContext = {}) => {
      handleError(error, context, supabase);
    },

    success: handleSuccess,

    // Convenience methods for common error types
    authError: (error: Error | string, code: ErrorCode = ErrorCodes.AUTH_003) => {
      handleError(error, { code, severity: 'error' }, supabase);
    },

    voteError: (error: Error | string, code: ErrorCode = ErrorCodes.VOTE_004) => {
      handleError(error, { code, severity: 'error' }, supabase);
    },

    networkError: (error: Error | string) => {
      handleError(error, { code: ErrorCodes.NET_001, severity: 'error' }, supabase);
    },
  };
}

/**
 * Parse Supabase/API errors into user-friendly messages
 */
export function parseApiError(error: unknown): { message: string; code?: ErrorCode } {
  if (!error) {
    return { message: 'An unexpected error occurred', code: ErrorCodes.GEN_001 };
  }

  // Supabase error format
  if (typeof error === 'object' && 'message' in error) {
    const msg = (error as { message: string }).message;

    // Map common errors
    if (msg.includes('duplicate') && msg.includes('vote')) {
      return { message: 'You have already voted in this election', code: ErrorCodes.VOTE_001 };
    }
    if (msg.includes('not found')) {
      return { message: 'Resource not found', code: ErrorCodes.ELEC_001 };
    }
    if (msg.includes('unauthorized') || msg.includes('401')) {
      return { message: 'Please log in to continue', code: ErrorCodes.AUTH_003 };
    }

    return { message: msg, code: ErrorCodes.GEN_001 };
  }

  if (typeof error === 'string') {
    return { message: error, code: ErrorCodes.GEN_001 };
  }

  return { message: 'An unexpected error occurred', code: ErrorCodes.GEN_001 };
}
