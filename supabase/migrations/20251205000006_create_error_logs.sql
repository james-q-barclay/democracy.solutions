-- Migration: Create error_logs table
-- Description: Centralized error logging for debugging and monitoring

CREATE TABLE error_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Error context
  error_code TEXT,                           -- Application-specific error code
  error_message TEXT NOT NULL,               -- Human-readable message
  error_stack TEXT,                          -- Stack trace (if available)

  -- Request context
  endpoint TEXT,                             -- API endpoint or page route
  method TEXT,                               -- HTTP method (GET, POST, etc.)
  request_body JSONB,                        -- Request payload (sanitized)

  -- User context (nullable for unauthenticated errors)
  member_id UUID REFERENCES members(id) ON DELETE SET NULL,
  session_id TEXT,                           -- For tracking across requests

  -- Environment
  environment TEXT DEFAULT 'development',    -- development, staging, production
  client_info JSONB,                         -- Browser, device info

  -- Metadata
  severity TEXT DEFAULT 'error' CHECK (severity IN ('debug', 'info', 'warning', 'error', 'critical')),
  resolved BOOLEAN DEFAULT FALSE,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES members(id) ON DELETE SET NULL,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX idx_error_logs_created_at ON error_logs(created_at DESC);
CREATE INDEX idx_error_logs_severity ON error_logs(severity);
CREATE INDEX idx_error_logs_error_code ON error_logs(error_code);
CREATE INDEX idx_error_logs_member ON error_logs(member_id);
CREATE INDEX idx_error_logs_unresolved ON error_logs(resolved) WHERE resolved = FALSE;

-- Comments
COMMENT ON TABLE error_logs IS 'Centralized error logging for application debugging';
COMMENT ON COLUMN error_logs.error_code IS 'Application-specific error code (e.g., VOTE_001, AUTH_002)';
COMMENT ON COLUMN error_logs.severity IS 'Error severity level for filtering and alerting';
