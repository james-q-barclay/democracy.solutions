# Contributing to Democracy Solutions

Thank you for your interest in contributing to Democracy Solutions!

## Project Overview

Democracy Solutions is a blockchain-based voting platform for Swedish associations. The project uses:
- **Frontend**: SvelteKit 2 + Svelte 5 + Tailwind v4
- **Smart Contracts**: Aiken (Cardano Plutus V3)
- **Transaction Building**: Lucid Evolution
- **Backend**: Supabase (PostgreSQL + Edge Functions)
- **Authentication**: BankID via Signicat

## Repository Structure

```
democracy-solutions/
├── frontend/          # SvelteKit web application
├── contracts/         # Aiken smart contracts
├── offchain/          # Lucid transaction building
├── supabase/          # Database + Edge Functions
└── docs/              # Documentation
```

## Development Setup

### Prerequisites

- Node.js 20+
- Aiken CLI v1.1.19
- Supabase CLI
- Docker (for local Cardano node)

### Getting Started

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

## Development Guidelines

### Core Principles

1. **KISS (Keep It Simple)** - Focus on MVP, prefer simple patterns
2. **TDD (Test-Driven Development)** - Write tests first
3. **Separation of Concerns** - Each workspace has single responsibility
4. **DRY (Don't Repeat Yourself)** - Shared types and components

### Svelte 5 Rules (CRITICAL)

```svelte
<!-- Use Runes -->
<script lang="ts">
  let count = $state(0);
  let doubled = $derived(count * 2);
  let { data }: { data: PageData } = $props();
</script>

<!-- Use standard HTML attributes -->
<button onclick={() => count++}>Click</button>

<!-- Use Snippets -->
{@render children()}
```

**DO NOT use legacy Svelte 4 syntax** (`$:`, `on:click`, `<slot />`).

### Tailwind v4 Rules (CRITICAL)

```css
/* Use @theme in app.css */
@import "tailwindcss";
@theme {
  --color-primary: oklch(0.6 0.15 250);
}
```

**DO NOT use** `@apply` or `tailwind.config.js`.

### Aiken Smart Contracts

- Validators in `validators/`
- Shared types in `lib/democracy/`
- All tests must pass before committing

```bash
cd contracts
aiken check    # Type check + run tests
aiken build    # Compile to plutus.json
```

## Testing

### Frontend Tests

```bash
cd frontend
npm run test      # Unit tests (Vitest)
npm run test:e2e  # E2E tests (Playwright)
```

### Contract Tests

```bash
cd contracts
aiken check       # Run all Aiken tests
```

### Offchain Tests

```bash
cd offchain
npm test          # Vitest
```

## Code Style

### TypeScript

- Use strict mode
- Explicit types for function parameters and return values
- Use `type` imports when possible

### Commit Messages

Follow conventional commits:

```
feat(frontend): add vote confirmation modal
fix(contracts): correct vote weight validation
docs: update API documentation
test(e2e): add login flow tests
```

## Security Guidelines

### Vote Privacy

- Never store raw personnummer
- Only store SHA-256 hash in database and on-chain
- Individual votes cannot be linked to identity

### Custodial Wallet

- Foundation wallet handles all blockchain transactions
- Users never handle crypto keys
- Private keys stored in secure secrets manager

### Row Level Security

- All database tables have RLS policies
- Users can only see their own vote receipts
- Only admins can create elections

## Pull Request Process

1. Create a feature branch from `main`
2. Write tests for new functionality
3. Ensure all tests pass
4. Update documentation if needed
5. Submit PR with clear description

## Questions?

Open an issue on GitHub for questions or suggestions.

---

**Last Updated:** 2025-12-30
