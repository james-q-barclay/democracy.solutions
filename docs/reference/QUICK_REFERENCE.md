# Svelte 5 + Tailwind v4 Quick Reference

## Svelte 5 Runes Cheat Sheet

### State
```typescript
// Reactive state
let count = $state(0);
let user = $state({ name: 'Alice', age: 30 });
let items = $state<string[]>([]);
```

### Derived
```typescript
// Auto-updating computed values
const doubled = $derived(count * 2);
const fullName = $derived(`${user.firstName} ${user.lastName}`);

// Complex derivation
const summary = $derived.by(() => {
  return items.map(i => i.toUpperCase()).join(', ');
});
```

### Props
```typescript
interface Props {
  title: string;
  count?: number;
  onUpdate?: (val: number) => void;
}

let { title, count = 0, onUpdate }: Props = $props();
```

### Bindable (Two-way binding)
```typescript
interface Props {
  value?: string;
}

let { value = $bindable('') }: Props = $props();
```

### Effect
```typescript
// Side effects with automatic dependency tracking
$effect(() => {
  console.log(`Count is ${count}`);
  
  // Cleanup
  return () => console.log('Cleanup');
});
```

### Inspect (Debug only)
```typescript
$inspect(count); // Logs on change
$inspect(user).with(console.table);
```

---

## Event Handling

### Standard HTML Attributes (Svelte 5)
```svelte
<!-- ✅ CORRECT -->
<button onclick={handleClick}>Click</button>
<form onsubmit={handleSubmit}>...</form>
<input oninput={handleInput} />

<!-- ❌ DEPRECATED -->
<button on:click={handleClick}>Click</button>
```

### Inline Handlers
```svelte
<button onclick={() => count++}>+1</button>
<button onclick={(e) => {
  e.stopPropagation();
  handleClick();
}}>Click</button>
```

---

## Children & Snippets

### Children (replaces `<slot />`)
```svelte
<!-- Parent.svelte -->
<Button>Click me</Button>

<!-- Button.svelte -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  
  interface Props {
    children: Snippet;
  }
  
  let { children }: Props = $props();
</script>

<button>
  {@render children()}
</button>
```

### Named Snippets
```svelte
<!-- Parent -->
<Card>
  {#snippet header()}
    <h2>Title</h2>
  {/snippet}
  
  {#snippet body()}
    <p>Content</p>
  {/snippet}
</Card>

<!-- Card.svelte -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  
  interface Props {
    header?: Snippet;
    body?: Snippet;
  }
  
  let { header, body }: Props = $props();
</script>

<div class="card">
  {#if header}{@render header()}{/if}
  {#if body}{@render body()}{/if}
</div>
```

---

## Tailwind v4 Quick Reference

### Configuration (CSS-first)
```css
/* app.css */
@import "tailwindcss";

@theme {
  /* Use oklch for modern displays */
  --color-primary: oklch(0.6 0.2 250);
  --color-secondary: oklch(0.5 0.15 200);
  
  --font-sans: 'Inter', system-ui, sans-serif;
  --spacing-xl: 2rem;
}

/* Custom utilities */
@utility glass {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
}
```

### Class Merging (REQUIRED)
```typescript
// utils.ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

```svelte
<!-- Component.svelte -->
<script lang="ts">
  import { cn } from '$lib/utils';
  
  interface Props {
    class?: string;
  }
  
  let { class: className }: Props = $props();
</script>

<div class={cn('p-4 bg-white', className)}>
  <!-- Properly merged classes -->
</div>
```

### Container Queries
```svelte
<div class="@container">
  <div class="@sm:flex @lg:grid @lg:grid-cols-2">
    <!-- Responsive to container, not viewport -->
  </div>
</div>
```

### Modern Colors
```css
/* ✅ Prefer oklch */
--color-brand: oklch(0.65 0.25 250);

/* ❌ Avoid for new projects */
--color-brand: #3b82f6;
```

---

## TypeScript Essentials

### Type-Only Imports
```typescript
// ✅ ALWAYS use import type
import type { User } from '$lib/types';
import type { PageData } from './$types';
import type { Snippet } from 'svelte';

// ❌ Can cause circular dependencies
import { User } from '$lib/types';
```

### Strict Mode
```json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true
  }
}
```

---

## Common Migrations

### Svelte 4 → Svelte 5

```svelte
<!-- OLD (Svelte 4) -->
<script lang="ts">
  export let count: number = 0;
  $: doubled = count * 2;
</script>

<button on:click={() => count++}>
  Count: {count}
</button>

<slot />

<!-- NEW (Svelte 5) -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  
  interface Props {
    count?: number;
    children: Snippet;
  }
  
  let { count = $state(0), children }: Props = $props();
  const doubled = $derived(count * 2);
</script>

<button onclick={() => count++}>
  Count: {count}
</button>

{@render children()}
```

---

## Testing Quick Reference

```typescript
// Button.test.ts
import { render, screen, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import Button from './Button.svelte';

describe('Button', () => {
  it('renders and handles clicks', async () => {
    const onclick = vi.fn();
    
    render(Button, { 
      props: { 
        onclick,
        children: () => 'Click me'
      } 
    });
    
    await fireEvent.click(screen.getByRole('button'));
    expect(onclick).toHaveBeenCalledTimes(1);
  });
});
```

---

## Checklist Before Commit

- [ ] Using `$state`, `$derived`, `$props` (not `export let`, `$:`)
- [ ] Using `onclick` (not `on:click`)
- [ ] Using `{@render children()}` (not `<slot />`)
- [ ] Using `import type` for types
- [ ] Classes merged with `cn()` utility
- [ ] No `$inspect()` in code
- [ ] Tests passing
- [ ] Formatted with Prettier

---

## Installation

```bash
# Core
npm install @sveltejs/kit svelte tailwindcss

# Class merging (REQUIRED)
npm install clsx tailwind-merge

# Tailwind v4
npm install -D @tailwindcss/vite

# Testing
npm install -D vitest @testing-library/svelte @playwright/test

# Code quality
npm install -D prettier prettier-plugin-svelte prettier-plugin-tailwindcss
npm install -D eslint eslint-plugin-svelte
```

---

## Additional Resources

- 🔗 [Svelte 5 Docs](https://svelte.dev/docs/svelte/overview)
- 🔗 [Tailwind v4 Docs](https://tailwindcss.com/docs)
- 🔗 [SvelteKit Docs](https://kit.svelte.dev/docs)
