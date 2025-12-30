# Changelog

All notable changes to Democracy Solutions are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Pending
- Admin dashboard improvements
- Weighted voting for company boards

---

## [1.0.0] - 2025-12-30

### Added
- **Blockchain Voting**: Full Cardano integration with Aiken smart contracts
- **BankID Authentication**: Swedish digital identity via Signicat OIDC
- **SvelteKit Frontend**: Modern UI with Svelte 5 runes and Tailwind v4
- **Election Management**: Create, manage, and finalize elections on-chain
- **Vote Privacy**: SHA-256 hashed personnummer for voter privacy
- **Batch Processing**: Efficient blockchain submission via pending_votes queue
- **E2E Testing**: 20 Playwright tests covering all user flows

### Smart Contracts
- `vote.ak` - Vote validator with security hardening (12 tests)
- `election.ak` - Election lifecycle validator (17 tests)
- `hello.ak` - Initial tracer bullet validator (3 tests)

### Infrastructure
- Supabase backend with PostgreSQL and Edge Functions
- HashiCorp Vault for secrets management
- Cloudflare Tunnel for secure public access
- Local Cardano node with Ogmios for transaction building

---

## [0.3.0] - 2025-12-28

### Added
- AGM (Årsmöte) platform with meetings and organizations
- Batch blockchain submission for efficient vote processing
- Auto-membership creation on BankID signup
- Test Mode button for Signicat simulator access

### Changed
- Migrated to Lucid Evolution v0.4.29 for Conway era compatibility
- Async vote submission (instant response, background blockchain)

### Fixed
- Auth token handling using Supabase PKCE `hashed_token`
- Session ID mismatch between auth_id and member_id
- Cookie deletion with correct secure attributes
- Svelte 5 infinite loop in $effect blocks

---

## [0.2.0] - 2025-12-26

### Added
- Custom Signicat auth Edge Function for OIDC
- Server-side error logging to database
- Production Docker containerization
- Cloudflare Tunnel DNS configuration
- Playwright E2E testing infrastructure

### Changed
- Frontend runs in production container (not dev server)
- All console.log replaced with proper DB logging

### Security
- Removed hardcoded secrets from codebase
- Implemented centralized error handling
- Added Row Level Security policies

---

## [0.1.0] - 2025-12-11

### Added
- Project structure (monorepo)
- Aiken smart contracts (32 tests passing)
- Supabase schema (7 migrations)
- Edge Functions with Lucid integration
- Foundation wallet with 10,000 test ADA
- Basic SvelteKit frontend skeleton

---

## Project Context

**Exam Project**: 30 yhp - Blockchain Developer, Medieinstitutet
**Author**: James Barclay
**Timeline**: December 5-30, 2025

## Test Coverage

| Component | Tests | Status |
|-----------|-------|--------|
| Aiken Smart Contracts | 32 | ✅ Passing |
| Frontend Unit Tests | 68 | ✅ Passing |
| E2E Tests | 20 | ✅ Passing |

## Verified Transactions

- Election Creation: `9321f814f2bea97d746a3a90cbccb51cd1c75517fc89b90765bbd94ea5338824`
- Vote Submission: `a4ff30fa3b256bc1a14d9b64e9aecc69730bf6c3f1fb69c03860d7732aa1aca1`
- Batch Processing: `d0f750772952895b589f5d35d9473f88fa76eb36b1df0b7f456137096cccdf3f`
