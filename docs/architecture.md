# Democracy Solutions - Architecture

**Last Updated:** 2025-12-26

---

## System Overview

Democracy Solutions is a blockchain-based voting platform for Swedish associations using BankID authentication and Cardano blockchain for immutable vote storage.

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │   Browser    │  │   BankID     │  │   Mobile BankID      │  │
│  │   (SvelteKit)│  │   App        │  │   App                │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
└─────────┼─────────────────┼─────────────────────┼───────────────┘
          │                 │                     │
          ▼                 ▼                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Authentication Layer                         │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                    Criipto / Idura                       │    │
│  │              (BankID-to-OIDC Translation)               │    │
│  └────────────────────────┬────────────────────────────────┘    │
└───────────────────────────┼─────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Application Layer                           │
│  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐     │
│  │    Supabase    │  │  Edge Functions │  │   PostgreSQL   │     │
│  │      Auth      │  │  (submit-vote)  │  │   (members,    │     │
│  │                │  │  (get-results)  │  │    elections)  │     │
│  └────────┬───────┘  └────────┬───────┘  └────────┬───────┘     │
└───────────┼───────────────────┼───────────────────┼─────────────┘
            │                   │                   │
            │                   ▼                   │
            │    ┌──────────────────────────┐       │
            │    │     HashiCorp Vault      │       │
            │    │    (Secrets Management)  │       │
            │    └────────────┬─────────────┘       │
            │                 │                     │
            │                 ▼                     │
┌───────────┼─────────────────────────────────────────────────────┐
│           │          Blockchain Layer                            │
│  ┌────────▼────────┐  ┌────────────────┐  ┌────────────────┐    │
│  │  Lucid Evolution │  │   Cardano      │  │    Aiken       │    │
│  │  (Tx Building)   │  │   Node         │  │   Validators   │    │
│  │                  │  │   (Ogmios)     │  │   (Plutus V3)  │    │
│  └────────┬─────────┘  └────────┬───────┘  └────────────────┘    │
│           │                     │                                 │
│           │      ┌──────────────┴──────────────┐                 │
│           └──────►      Cardano Blockchain     │                 │
│                  │      (Preprod Testnet)      │                 │
│                  └─────────────────────────────┘                 │
└──────────────────────────────────────────────────────────────────┘
```

---

## Component Architecture

### Frontend (`frontend/`)

| Component | Technology | Purpose |
|-----------|------------|---------|
| Framework | SvelteKit 2 | Server-side rendering + SPA |
| UI | Svelte 5 (runes) | Reactive components |
| Styling | Tailwind v4 | CSS framework |
| State | Svelte 5 stores | `$state`, `$derived`, `$effect` |
| Forms | SvelteKit actions | Server-side form handling |

**Key Patterns:**
- Server-side data loading in `+page.server.ts`
- Client-side reactivity with Svelte 5 runes
- Session management via httpOnly cookies
- Toast notifications for user feedback

### Smart Contracts (`contracts/`)

| Validator | Purpose | Tests |
|-----------|---------|-------|
| `vote.ak` | Vote UTxO creation/spending | 12 |
| `election.ak` | Election lifecycle management | 17 |
| `hello.ak` | Tracer bullet (development) | 3 |

**Datum Structures:**
```aiken
type VoteDatum {
  election_id: ByteArray,
  voter_hash: ByteArray,
  option_index: Int,
  weight: Int,
}

type ElectionDatum {
  election_id: ByteArray,
  options: List<ByteArray>,
  deadline: Int,
  status: ElectionStatus,
}
```

### Edge Functions (`supabase/functions/`)

| Function | Purpose |
|----------|---------|
| `submit-vote` | Validate + build + submit vote transaction |
| `health-check` | System health verification |

**Service Modules:**
- `validation.ts` - Request validation
- `eligibility.ts` - Member/share eligibility
- `blockchain.ts` - Cardano transaction submission

### Database (`supabase/`)

**Core Tables:**
| Table | Purpose |
|-------|---------|
| `organizations` | Association/company records |
| `members` | Member records with personnummer_hash |
| `elections` | Election configuration |
| `vote_receipts` | Vote transaction records |
| `shareholdings` | Share ownership for weighted voting |
| `error_logs` | Centralized error logging |

---

## Data Flow

### Vote Submission Flow

```
1. User authenticates with BankID
   Browser → Criipto → Supabase Auth → Session Cookie

2. User selects vote option
   Browser → POST /vote/[electionId] → +page.server.ts

3. Server validates and submits
   +page.server.ts → Edge Function → Validation Service
                                   → Eligibility Service
                                   → Blockchain Service

4. Transaction building
   Blockchain Service → Lucid Evolution → Build Tx
                      → Sign with Foundation Wallet
                      → Submit via Ogmios → Cardano

5. Receipt storage
   Edge Function → vote_receipts table → tx_hash stored

6. User receives confirmation
   Redirect to /results/[electionId]?voted=true&tx=[hash]
```

### Results Query Flow

```
1. User visits results page
   Browser → GET /results/[electionId] → +page.server.ts

2. Server fetches election
   +page.server.ts → Supabase → elections table

3. Vote tally (current: mock, planned: blockchain)
   Edge Function → Lucid → Query validator UTxOs
                         → Parse VoteDatum
                         → Aggregate by option_index

4. Display results
   Return to +page.svelte → Render bar chart + table
```

---

## Security Architecture

### Authentication Flow

```
BankID → Criipto (OIDC) → Supabase Auth → JWT
                                        → Session Cookie (httpOnly)
```

### Secret Management

```
HashiCorp Vault
├── cardano/
│   ├── foundation-wallet (seed, address, pkh)
│   └── blockfrost (project_id, url)
└── supabase (api keys, jwt secret)
```

### Privacy Protection

- **Personnummer**: Only SHA-256 hash stored, never raw
- **Vote Privacy**: Voter identity not linked to vote option on-chain
- **Audit Trail**: Users can verify their vote via tx_hash

---

## Deployment Architecture

### Local Development

```
Beast (96GB RAM, 12-core)
├── Supabase Local (PostgreSQL, Edge Runtime, Studio)
├── Cardano Node (Preprod, 100% synced)
├── Ogmios (WebSocket API)
├── Kupo (UTxO indexer)
├── HashiCorp Vault (dev mode)
└── Frontend Dev Server (localhost:5173)
```

### Production (Planned)

```
Supabase Cloud
├── PostgreSQL (managed)
├── Edge Functions (Deno Deploy)
└── Auth (Criipto integration)

Cardano Preprod
├── Foundation Wallet (custodial)
└── Vote UTxOs at validator address

Frontend
├── Cloudflare Pages
└── democracy.solutions domain
```

---

## Key Design Decisions

### 1. Custodial Wallet

**Decision:** Foundation wallet signs all transactions; users don't handle crypto.

**Rationale:**
- Target users are association members, not crypto-savvy
- Simplifies UX (no wallet connection)
- Foundation pays tx fees from funded wallet

### 2. Personnummer Hashing

**Decision:** Store SHA-256 hash of personnummer, never raw.

**Rationale:**
- GDPR compliance
- Still enables uniqueness verification
- Hash collision probability negligible

### 3. Vote as UTxO

**Decision:** Each vote creates a new UTxO at validator address.

**Rationale:**
- Transparent on-chain counting
- Auditable by anyone
- Standard eUTxO pattern

### 4. Two Voting Models

**Decision:** Support both 1-member-1-vote and weighted shares.

**Rationale:**
- Associations: Democratic principle
- Company boards: Shareholding proportional voting
- Same infrastructure, different weight calculation

---

## Technology Stack Summary

| Layer | Technology | Version |
|-------|------------|---------|
| Frontend | SvelteKit | 2.x |
| UI Framework | Svelte | 5.x |
| CSS | Tailwind | 4.x |
| Smart Contracts | Aiken | 1.1.x |
| Plutus | V3 | Conway era |
| Tx Building | Lucid Evolution | 0.3.x |
| Backend | Supabase | Latest |
| Database | PostgreSQL | 15 |
| Chain Interaction | Ogmios | 6.x |
| Secrets | HashiCorp Vault | Latest |
| Blockchain | Cardano Preprod | - |

---

**Last Updated:** 2025-12-26
