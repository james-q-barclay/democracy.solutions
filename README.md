# Democracy Solutions

**Blockchain-based voting platform for Swedish associations using BankID authentication and Cardano blockchain.**

[![Status](https://img.shields.io/badge/Status-Development-yellow)]()
[![License](https://img.shields.io/badge/License-MIT-blue)](./LICENSE)
[![Tests](https://img.shields.io/badge/Tests-Passing-green)]()

**🌐 Live Demo:** [https://democracy.solutions](https://democracy.solutions)

---

## Overview

Democracy Solutions enables secure, transparent voting for Swedish associations and company boards:

- **Swedish Identity**: BankID authentication via Signicat
- **Blockchain Votes**: Immutable vote storage on Cardano
- **Two Voting Models**: 1-member-1-vote (associations) and weighted shares (company boards)
- **Audit Trail**: Verify your vote on the blockchain

## Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend | SvelteKit 2, Svelte 5, Tailwind v4 |
| Smart Contracts | Aiken (Cardano Plutus V3) |
| Transaction Building | Lucid Evolution v0.4.29 |
| Backend | Supabase (PostgreSQL, Edge Functions) |
| Authentication | BankID via Signicat |
| Blockchain | Cardano Preprod Testnet |

## Project Structure

```
democracy-solutions/
├── frontend/          # SvelteKit web application
├── contracts/         # Aiken smart contracts (32 tests)
├── offchain/          # Lucid transaction building
├── supabase/          # Database + Edge Functions
└── docs/              # Documentation
```

## Quick Start

### Prerequisites

- Node.js 20+
- Aiken CLI v1.1.19
- Supabase CLI
- Docker

### Development Setup

```bash
# Clone repository
git clone https://github.com/james-q-barclay/democracy.solutions.git
cd democracy.solutions

# Frontend
cd frontend
npm install
npm run dev

# Contracts
cd ../contracts
aiken check
aiken build

# Supabase (local)
cd ../supabase
supabase start
```

## Documentation

| Document | Purpose |
|----------|---------|
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Development guidelines |
| [CHANGELOG.md](./CHANGELOG.md) | Project history |
| [docs/architecture.md](./docs/architecture.md) | System design |
| [docs/audits/](./docs/audits/) | Security audits |
| [docs/planning/](./docs/planning/) | Project plans |
| [docs/guides/](./docs/guides/) | Development guides |
| [docs/reference/](./docs/reference/) | Quick references |

## Architecture

```
User → BankID → Signicat → Supabase Auth
                              ↓
                     Check Eligibility (DB)
                              ↓
                     submit-vote (Edge Fn)
                              ↓
                     Lucid Evolution → Cardano
                              ↓
                     Return tx_hash → User
```

### Key Design Decisions

- **Custodial Wallet**: Foundation wallet signs all transactions (users don't handle crypto)
- **Personnummer Hash**: SHA-256 hash stored, never raw personnummer
- **Vote UTxOs**: Each vote creates a UTxO for transparent counting
- **Batch Processing**: Votes are batched for efficient blockchain submission

## Voting Flow

1. User authenticates with BankID (Swedish digital identity)
2. System verifies membership/share ownership in database
3. User selects vote option on election
4. Vote is queued in `pending_votes` table
5. Batch processor builds Cardano transaction with Lucid Evolution
6. Foundation wallet signs and submits to blockchain
7. User receives transaction hash for independent verification

## Testing

```bash
# Frontend unit tests
cd frontend && npm run test

# Frontend E2E tests
cd frontend && npx playwright test

# Smart contract tests
cd contracts && aiken check

# Offchain tests
cd offchain && npm test
```

**Test Coverage:**
- Smart Contracts: 32 tests (all passing)
- Frontend Unit: 68 tests
- E2E: 20 tests

## Security

- All votes are recorded on Cardano blockchain for immutability
- Personnummer (Swedish ID) is hashed before storage
- Row Level Security (RLS) on all database tables
- Foundation wallet keys stored in secure secrets manager
- Security audits documented in `docs/audits/`

## Project Context

This is an exam project (30 yhp) for the Blockchain Developer program at Medieinstitutet.

**Timeline:**
- Coding: Dec 5-30, 2025
- Documentation: Dec 30 - Jan 8, 2026
- Presentation: Jan 8-9, 2026

## License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

---

**Last Updated:** 2025-12-30
