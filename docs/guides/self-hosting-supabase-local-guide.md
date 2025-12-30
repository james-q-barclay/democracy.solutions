# Self-Hosting Supabase: Complete Local Deployment Guide

## Document Metadata

- **Purpose**: AI-optimized reference for deploying and managing self-hosted Supabase
- **Stack**: Docker Compose, PostgreSQL 15+, Kong, GoTrue, PostgREST, Realtime, Storage, Deno Edge Runtime
- **Use Cases**: Local development, home lab, private cloud, air-gapped environments
- **Last Updated**: December 2024

---

## 1. Architecture Overview

### 1.1 Core Services (Containerized)

Supabase runs as a microservices architecture with each component in a separate container:

| Service | Image | Port | Purpose |
|---------|-------|------|---------|
| PostgreSQL | `supabase/postgres` | 5432 | Primary database with extensions |
| Kong | `kong` | 8000, 8443 | API Gateway, routes all requests |
| GoTrue | `supabase/gotrue` | 9999 | Authentication service |
| PostgREST | `postgrest/postgrest` | 3000 | Auto-generated REST API |
| Realtime | `supabase/realtime` | 4000 | WebSocket subscriptions |
| Storage | `supabase/storage-api` | 5000 | S3-compatible file storage |
| Edge Runtime | `supabase/edge-runtime` | 9000 | Deno-based serverless functions |
| Studio | `supabase/studio` | 3000 | Admin dashboard UI |
| Meta | `supabase/postgres-meta` | 8080 | Database metadata API |
| Imgproxy | `darthsim/imgproxy` | 8081 | Image transformation |
| Inbucket | `inbucket/inbucket` | 9000 | Local email testing (dev only) |

### 1.2 Service Communication Flow

```
[Client Request]
       ↓
    [Kong:8000] ─── API Gateway / Router
       ↓
   ┌───┴───┬───────┬───────┬───────┐
   ↓       ↓       ↓       ↓       ↓
[PostgREST] [GoTrue] [Realtime] [Storage] [Edge Runtime]
   ↓       ↓       ↓       ↓       ↓
   └───────┴───────┴───────┴───────┘
                   ↓
            [PostgreSQL:5432]
```

### 1.3 PostgreSQL Extensions (Pre-installed)

- `pgvector` - Vector similarity search for AI/ML
- `postgis` - Geospatial data
- `pg_graphql` - GraphQL API
- `pg_stat_statements` - Query performance monitoring
- `pgjwt` - JWT generation
- `uuid-ossp` - UUID generation
- `pgsodium` - Encryption
- `pg_cron` - Scheduled jobs
- `http` - HTTP requests from SQL
- `plv8` - JavaScript in PostgreSQL

---

## 2. Prerequisites

### 2.1 Hardware Requirements

| Deployment | CPU | RAM | Storage | Notes |
|------------|-----|-----|---------|-------|
| Minimum (dev) | 2 cores | 4 GB | 20 GB | Single user, light workloads |
| Recommended | 4 cores | 8 GB | 50 GB | Small team, moderate traffic |
| Production | 8+ cores | 16+ GB | 100+ GB SSD | High availability, backups |

### 2.2 Software Requirements

```bash
# Docker (v20.10+)
docker --version

# Docker Compose (v2.0+)
docker compose version

# Git
git --version

# Optional: Supabase CLI (for migrations, functions)
npm install -g supabase
supabase --version
```

### 2.3 Network Requirements

- Ports 5432, 8000, 8443, 3000 available locally
- Outbound HTTPS for pulling images
- DNS resolution for service discovery (optional)

---

## 3. Installation Methods

### 3.1 Method A: Docker Compose (Recommended for Production)

```bash
# Clone the official repository
git clone --depth 1 https://github.com/supabase/supabase
cd supabase/docker

# Copy environment template
cp .env.example .env

# Generate secure secrets (CRITICAL)
# Replace ALL default values in .env

# Start all services
docker compose up -d

# Verify all containers running
docker compose ps
```

### 3.2 Method B: Supabase CLI (Recommended for Development)

```bash
# Initialize project
mkdir my-project && cd my-project
supabase init

# Start local stack
supabase start

# View status and credentials
supabase status

# Stop when done
supabase stop
```

### 3.3 Method C: Minimal Custom Compose

For resource-constrained environments, create a minimal stack:

```yaml
# docker-compose.minimal.yml
version: "3.8"

services:
  db:
    image: supabase/postgres:15.6.1.143
    ports:
      - "5432:5432"
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data

  rest:
    image: postgrest/postgrest:v12.2.3
    ports:
      - "3000:3000"
    environment:
      PGRST_DB_URI: postgres://authenticator:${POSTGRES_PASSWORD}@db:5432/postgres
      PGRST_DB_ANON_ROLE: anon
      PGRST_JWT_SECRET: ${JWT_SECRET}
    depends_on:
      - db

volumes:
  postgres_data:
```

---

## 4. Configuration

### 4.1 Critical Environment Variables

```bash
# .env file - CHANGE ALL DEFAULTS

# Database
POSTGRES_PASSWORD=<generate-64-char-random>
POSTGRES_DB=postgres
POSTGRES_PORT=5432

# JWT (MUST be identical across all services)
JWT_SECRET=<generate-64-char-random>
ANON_KEY=<generate-jwt-with-anon-role>
SERVICE_ROLE_KEY=<generate-jwt-with-service-role>

# API
KONG_HTTP_PORT=8000
KONG_HTTPS_PORT=8443
API_EXTERNAL_URL=http://localhost:8000

# Auth
GOTRUE_SITE_URL=http://localhost:3000
GOTRUE_JWT_EXPIRY=3600
GOTRUE_DISABLE_SIGNUP=false

# Studio
STUDIO_PORT=3000
STUDIO_PG_META_URL=http://meta:8080

# Storage
STORAGE_BACKEND=file
FILE_STORAGE_BACKEND_PATH=/var/lib/storage

# Edge Functions
FUNCTIONS_VERIFY_JWT=true
```

### 4.2 Generating Secure Keys

```bash
# Generate random password
openssl rand -base64 48

# Generate JWT secret
openssl rand -base64 64

# Generate ANON_KEY (JWT with anon role)
# Use: https://supabase.com/docs/guides/self-hosting#api-keys
# Or programmatically with pgjwt
```

### 4.3 Kong Routes Configuration

Kong routes requests based on path prefixes:

| Path Prefix | Upstream Service | Purpose |
|-------------|------------------|---------|
| `/rest/v1/*` | PostgREST | REST API |
| `/auth/v1/*` | GoTrue | Authentication |
| `/realtime/v1/*` | Realtime | WebSocket |
| `/storage/v1/*` | Storage | File operations |
| `/functions/v1/*` | Edge Runtime | Serverless functions |
| `/pg/*` | Postgres Meta | Database metadata |
| `/graphql/v1/*` | pg_graphql | GraphQL endpoint |

---

## 5. Network Access Patterns

### 5.1 Access Matrix

| Access Type | Method | Exposed Services | Security |
|-------------|--------|------------------|----------|
| Local dev | localhost | All | None needed |
| Internal network | Tailscale | All (via MagicDNS) | WireGuard encrypted |
| Public API | Cloudflare Tunnel | Kong only | DDoS protection, WAF |
| Direct DB | Tailscale only | PostgreSQL | Never expose publicly |

### 5.2 Tailscale Configuration (Internal Access)

```bash
# Install Tailscale on host
curl -fsSL https://tailscale.com/install.sh | sh
tailscale up

# Access via Tailscale IP or MagicDNS
# Example: http://homelab.tail1234.ts.net:8000

# Recommended: Keep these Tailscale-only
# - Studio dashboard (port 3000)
# - Direct PostgreSQL (port 5432)
# - Inbucket email testing (port 9000)
```

### 5.3 Cloudflare Tunnel Configuration (Public Access)

```yaml
# cloudflared config.yml
tunnel: supabase-api
credentials-file: /etc/cloudflared/credentials.json

ingress:
  # Public API endpoint
  - hostname: api.yourdomain.com
    service: http://localhost:8000
    originRequest:
      noTLSVerify: true
  
  # Catch-all
  - service: http_status:404
```

```bash
# Install and authenticate
cloudflared tunnel login

# Create tunnel
cloudflared tunnel create supabase-api

# Route DNS
cloudflared tunnel route dns supabase-api api.yourdomain.com

# Run tunnel
cloudflared tunnel run supabase-api
```

### 5.4 Environment Variables for Public Access

```bash
# Update .env for public domain
API_EXTERNAL_URL=https://api.yourdomain.com
GOTRUE_SITE_URL=https://yourapp.com
GOTRUE_API_EXTERNAL_URL=https://api.yourdomain.com

# CORS settings
GOTRUE_EXTERNAL_CORS_ALLOWED_ORIGINS=https://yourapp.com,http://localhost:3000
```

---

## 6. MCP Integration

### 6.1 MCP Access Options

| Scenario | MCP Endpoint | Transport |
|----------|--------------|-----------|
| Supabase CLI local | `http://localhost:54321/mcp` | HTTP |
| Self-hosted compose | `http://localhost:8080/mcp` | HTTP |
| Generic Postgres | Direct connection string | stdio |
| Cloud Supabase | `https://mcp.supabase.com/mcp` | HTTP |

### 6.2 Local MCP Configuration

```json
{
  "mcpServers": {
    "supabase-local": {
      "type": "http",
      "url": "http://localhost:54321/mcp"
    }
  }
}
```

### 6.3 Postgres MCP (Direct Database Access)

```json
{
  "mcpServers": {
    "postgres-local": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-postgres",
        "postgresql://postgres:yourpassword@localhost:5432/postgres"
      ]
    }
  }
}
```

### 6.4 MCP via Tailscale (Remote Development)

```json
{
  "mcpServers": {
    "supabase-homelab": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-postgres",
        "postgresql://postgres:yourpassword@homelab.tail1234.ts.net:5432/postgres"
      ]
    }
  }
}
```

### 6.5 MCP Security Best Practices

- **Never connect MCP to production data** - Use development/staging only
- **Read-only mode** - Create a read-only Postgres user for MCP
- **Project scoping** - Limit to specific schemas
- **Review tool calls** - Keep manual approval enabled in your MCP client

```sql
-- Create read-only MCP user
CREATE USER mcp_readonly WITH PASSWORD 'secure_password';
GRANT CONNECT ON DATABASE postgres TO mcp_readonly;
GRANT USAGE ON SCHEMA public TO mcp_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO mcp_readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO mcp_readonly;
```

---

## 7. Edge Functions (Deno Runtime)

### 7.1 Runtime Isolation

The `supabase/edge-runtime` container is **purpose-built for Supabase Edge Functions**:

- Expects specific directory structure (`/supabase/functions/`)
- Supabase-specific request routing
- Auto-injected headers and client initialization
- **Not reusable** for generic Deno workloads

### 7.2 Deploying Functions Locally

```bash
# Create function
supabase functions new my-function

# Serve locally (hot reload)
supabase functions serve my-function

# Deploy to local runtime
supabase functions deploy my-function --no-verify-jwt
```

### 7.3 Function Directory Structure

```
supabase/
└── functions/
    ├── my-function/
    │   └── index.ts
    ├── another-function/
    │   └── index.ts
    └── _shared/
        └── utils.ts
```

### 7.4 Generic Deno (Separate Container)

For non-Supabase Deno workloads, run a separate container:

```yaml
# Add to docker-compose.yml
services:
  deno-worker:
    image: denoland/deno:latest
    volumes:
      - ./deno-apps:/app
    command: run --allow-all /app/main.ts
```

---

## 8. Data Management

### 8.1 Backup Strategies

```bash
# Full database dump
docker exec supabase-db pg_dump -U postgres postgres > backup.sql

# With compression
docker exec supabase-db pg_dump -U postgres -Fc postgres > backup.dump

# Automated daily backup (cron)
0 2 * * * docker exec supabase-db pg_dump -U postgres -Fc postgres > /backups/$(date +\%Y\%m\%d).dump
```

### 8.2 Restore Process

```bash
# From SQL file
cat backup.sql | docker exec -i supabase-db psql -U postgres

# From compressed dump
docker exec -i supabase-db pg_restore -U postgres -d postgres < backup.dump
```

### 8.3 Storage Backup

```bash
# Backup storage volume
docker run --rm \
  -v supabase_storage:/data \
  -v $(pwd)/backups:/backup \
  alpine tar czf /backup/storage-$(date +%Y%m%d).tar.gz /data
```

### 8.4 Migration Workflow

```bash
# Generate migration from schema changes
supabase db diff -f my_migration

# Apply migrations
supabase db push

# Reset database (destructive)
supabase db reset
```

---

## 9. Monitoring and Observability

### 9.1 Health Checks

```bash
# Kong gateway
curl http://localhost:8000/health

# PostgREST
curl http://localhost:3000/

# GoTrue
curl http://localhost:9999/health

# Database
docker exec supabase-db pg_isready -U postgres
```

### 9.2 Container Logs

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f db
docker compose logs -f rest
docker compose logs -f auth

# With timestamps
docker compose logs -f --timestamps
```

### 9.3 PostgreSQL Monitoring

```sql
-- Active connections
SELECT * FROM pg_stat_activity;

-- Database size
SELECT pg_size_pretty(pg_database_size('postgres'));

-- Table sizes
SELECT relname, pg_size_pretty(pg_total_relation_size(relid))
FROM pg_catalog.pg_statio_user_tables
ORDER BY pg_total_relation_size(relid) DESC;

-- Slow queries (if pg_stat_statements enabled)
SELECT query, calls, mean_exec_time, total_exec_time
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;
```

### 9.4 Resource Monitoring

```bash
# Container resource usage
docker stats

# Specific containers
docker stats supabase-db supabase-rest supabase-kong
```

---

## 10. Troubleshooting

### 10.1 Common Issues

| Symptom | Cause | Solution |
|---------|-------|----------|
| 502 Bad Gateway | Upstream service down | Check `docker compose ps`, restart failed services |
| JWT invalid | Key mismatch | Verify `JWT_SECRET` identical across all services |
| Auth redirects broken | Wrong `SITE_URL` | Update `GOTRUE_SITE_URL` and `API_EXTERNAL_URL` |
| Realtime not connecting | WebSocket blocked | Ensure proxy supports WebSocket upgrade |
| Storage upload fails | Volume permissions | Check storage volume ownership |
| Functions timeout | Resource limits | Increase container memory/CPU limits |

### 10.2 Debug Commands

```bash
# Restart all services
docker compose restart

# Restart specific service
docker compose restart auth

# Recreate containers (config changes)
docker compose up -d --force-recreate

# View container details
docker inspect supabase-db

# Shell into container
docker exec -it supabase-db bash
```

### 10.3 Reset Everything

```bash
# Stop and remove all containers, networks, volumes
docker compose down -v

# Remove all images
docker compose down --rmi all

# Fresh start
docker compose up -d
```

---

## 11. Production Checklist

### 11.1 Security

- [ ] All default passwords changed
- [ ] JWT_SECRET is 64+ characters, randomly generated
- [ ] ANON_KEY and SERVICE_ROLE_KEY regenerated
- [ ] Studio dashboard not publicly accessible
- [ ] PostgreSQL port (5432) not publicly exposed
- [ ] HTTPS enabled for all public endpoints
- [ ] Rate limiting configured in Kong
- [ ] RLS (Row Level Security) enabled on all tables
- [ ] Email confirmation enabled for auth

### 11.2 Reliability

- [ ] Automated database backups configured
- [ ] Storage backups configured
- [ ] Health check monitoring in place
- [ ] Container restart policies set (`restart: unless-stopped`)
- [ ] Log aggregation configured
- [ ] Alerting for service failures

### 11.3 Performance

- [ ] PostgreSQL connection pooling (PgBouncer) if needed
- [ ] Adequate memory allocated to containers
- [ ] SSD storage for database
- [ ] CDN for storage assets (optional)

---

## 12. Quick Reference

### 12.1 Default Ports

| Port | Service | Protocol |
|------|---------|----------|
| 5432 | PostgreSQL | TCP |
| 8000 | Kong HTTP | HTTP |
| 8443 | Kong HTTPS | HTTPS |
| 3000 | Studio | HTTP |
| 9999 | GoTrue | HTTP |
| 4000 | Realtime | WebSocket |
| 5000 | Storage | HTTP |
| 9000 | Edge Runtime | HTTP |

### 12.2 API Endpoints

```
REST API:     http://localhost:8000/rest/v1/
Auth:         http://localhost:8000/auth/v1/
Realtime:     ws://localhost:8000/realtime/v1/
Storage:      http://localhost:8000/storage/v1/
Functions:    http://localhost:8000/functions/v1/
GraphQL:      http://localhost:8000/graphql/v1
```

### 12.3 CLI Commands Cheatsheet

```bash
supabase start              # Start local stack
supabase stop               # Stop local stack
supabase status             # View credentials and URLs
supabase db reset           # Reset database to migrations
supabase db diff            # Generate migration from changes
supabase db push            # Apply migrations
supabase functions serve    # Local function development
supabase functions deploy   # Deploy function
supabase gen types          # Generate TypeScript types
```

---

## 13. Additional Resources

- **Official Docs**: https://supabase.com/docs/guides/self-hosting
- **Docker Repository**: https://github.com/supabase/supabase/tree/master/docker
- **MCP Setup**: https://supabase.com/docs/guides/getting-started/mcp
- **Self-hosted MCP**: https://supabase.com/docs/guides/self-hosting/enable-mcp
- **Community Discord**: https://discord.supabase.com
