#!/bin/bash
# Democracy Solutions - Submit Batch Cron Job
# Calls the submit-batch Edge Function every 30 seconds
# Run with: crontab -e, add: * * * * * /path/to/submit-batch-cron.sh

SUPABASE_URL="https://api.democracy.solutions"
ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"
LOG_FILE="/home/jimmyb/Democracy-solutions/logs/batch.log"

# Call submit-batch
result=$(curl -s -X POST "${SUPABASE_URL}/functions/v1/submit-batch" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${ANON_KEY}" 2>&1)

# Log result with timestamp
echo "[$(date -Iseconds)] $result" >> "$LOG_FILE"
