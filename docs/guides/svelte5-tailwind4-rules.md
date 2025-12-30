# SvelteKit + Tailwind CSS Development Rules

## Project Context
This project uses **SvelteKit 2.x** with **Svelte 5** (runes-based) and **Tailwind CSS v4.x**. All code must follow KISS (Keep It Simple, Stupid), SOLID principles, Clean Code practices, and Test-Driven Development (TDD).

**Critical Svelte 5 Syntax Changes:**
- Use standard HTML event attributes (`onclick`) instead of directives (`on:click`)
- Use `children` snippet instead of `<slot />`
- Always use `import type` for type-only imports
- Prefer modern color spaces (oklch) over hex/rgb for Tailwind variables

---

## Core Development Principles

### KISS - Keep It Simple, Stupid
- Write the simplest code that solves the problem
- Avoid premature optimization
- Prefer explicit over clever
- One component does one thing well
- Delete code rather than comment it out

### SOLID Principles (Adapted for Frontend)
- **Single Responsibility**: Each component/function has one clear purpose
- **Open/Closed**: Components open for extension (via props/slots) but closed for modification
- **Liskov Substitution**: Child components should be substitutable for parent types
- **Interface Segregation**: Don't force components to depend on props they don't use
- **Dependency Inversion**: Depend on abstractions (types/interfaces) not concrete implementations

### Clean Code
- Functions should be small (< 20 lines ideal)
- Meaningful names (no abbreviations like `usr`, use `user`)
- No magic numbers - use named constants
- Maximum nesting depth of 3 levels
- Comments explain "why" not "what"

### Test-Driven Development (TDD)
- Write tests before implementation (Red-Green-Refactor)
- Test files co-located with components: `Button.test.ts` next to `Button.svelte`
- Use Vitest for unit tests, Playwright for E2E
- Aim for 80%+ coverage on business logic
- Mock external dependencies

---

## Svelte 5 Runes Best Practices

### State Management with $state
```svelte
<script lang="ts">
  // ✅ GOOD: Explicit reactive state
  let count = $state(0);
  let items = $state<string[]>([]);
  
  // ❌ BAD: Non-reactive (plain variables)
  let count = 0; // Won't trigger updates
</script>
```

### Derived Values with $derived
```svelte
<script lang="ts">
  let price = $state(100);
  let quantity = $state(2);
  
  // ✅ GOOD: Derived updates automatically
  const total = $derived(price * quantity);
  
  // ✅ GOOD: Complex derivation
  const formattedTotal = $derived.by(() => {
    return `$${total.toFixed(2)}`;
  });
  
  // ❌ BAD: Manual recalculation
  function calculateTotal() {
    return price * quantity;
  }
</script>
```

### Props with $props
```svelte
<script lang="ts">
  // ✅ GOOD: Typed props with defaults
  interface Props {
    title: string;
    count?: number;
    onUpdate?: (value: number) => void;
  }
  
  let { title, count = 0, onUpdate }: Props = $props();
  
  // ❌ BAD: Untyped props
  let { title, count, onUpdate } = $props();
</script>
```

### Two-way Binding with $bindable
```svelte
<!-- Parent.svelte -->
<script lang="ts">
  let value = $state('');
</script>

<Input bind:value />

<!-- Input.svelte -->
<script lang="ts">
  interface Props {
    value?: string;
  }
  
  // ✅ GOOD: Bindable prop
  let { value = $bindable('') }: Props = $props();
</script>

<input bind:value />
```

### Side Effects with $effect
```svelte
<script lang="ts">
  let query = $state('');
  
  // ✅ GOOD: Effect automatically tracks dependencies
  $effect(() => {
    if (query.length > 2) {
      fetchResults(query);
    }
  });
  
  // ✅ GOOD: Cleanup function
  $effect(() => {
    const interval = setInterval(() => {
      console.log('tick');
    }, 1000);
    
    return () => clearInterval(interval);
  });
  
  // ❌ BAD: Don't update state inside $effect (causes infinite loops)
  $effect(() => {
    count = count + 1; // NEVER DO THIS
  });
</script>
```

### Event Handling (Svelte 5 Standard HTML Attributes)
```svelte
<script lang="ts">
  function handleClick() {
    console.log('clicked');
  }
  
  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    console.log('submitted');
  }
</script>

<!-- ✅ GOOD: Standard HTML attributes (lowercase, no colon) -->
<button onclick={handleClick}>Click me</button>
<form onsubmit={handleSubmit}>
  <input type="text" />
</form>

<!-- ❌ BAD: Deprecated on: directive -->
<button on:click={handleClick}>Click me</button>
<form on:submit={handleSubmit}>
  <input type="text" />
</form>

<!-- ✅ GOOD: Inline handlers -->
<button onclick={() => count++}>Increment</button>

<!-- ✅ GOOD: Event modifiers using standard DOM APIs -->
<button onclick={(e) => {
  e.stopPropagation();
  handleClick();
}}>
  Click me
</button>
```

### Universal Reactivity (Runes in .svelte.ts files)

**Class-Based Pattern (Recommended):**
```typescript
// stores/counter.svelte.ts
export class Counter {
  count = $state(0);
  doubled = $derived(this.count * 2);

  constructor(initial = 0) {
    this.count = initial;
  }

  increment = () => {
    this.count += 1;
  }

  reset = () => {
    this.count = 0;
  }
}

// Component.svelte
<script lang="ts">
  import { Counter } from './stores/counter.svelte';
  
  const counter = new Counter(10);
</script>

<button onclick={counter.increment}>
  Count: {counter.count} (doubled: {counter.doubled})
</button>
```

**Factory Function Pattern (Alternative):**
```typescript
// stores/counter.svelte.ts
export function createCounter(initial = 0) {
  let count = $state(initial);
  let doubled = $derived(count * 2);
  
  function increment() {
    count += 1;
  }
  
  function reset() {
    count = initial;
  }
  
  return {
    get count() { return count; },
    get doubled() { return doubled; },
    increment,
    reset
  };
}
```

---

## SvelteKit Patterns

### File-Based Routing
```
src/routes/
  +page.svelte          # / route
  +layout.svelte        # Layout for all pages
  about/
    +page.svelte        # /about
  blog/
    +page.svelte        # /blog
    [slug]/
      +page.svelte      # /blog/[slug]
  api/
    users/
      +server.ts        # API endpoint
```

### Load Functions
```typescript
// +page.ts (runs on both server and client)
export async function load({ fetch, params }) {
  const response = await fetch(`/api/posts/${params.id}`);
  const post = await response.json();
  
  return {
    post
  };
}

// +page.server.ts (runs only on server)
export async function load({ locals, params }) {
  const post = await locals.db.getPost(params.id);
  
  return {
    post
  };
}
```

### Form Actions
```typescript
// +page.server.ts
import { fail } from '@sveltejs/kit';
import type { Actions } from './$types';

export const actions: Actions = {
  default: async ({ request, locals }) => {
    const data = await request.formData();
    const email = data.get('email');
    
    if (!email || typeof email !== 'string') {
      return fail(400, { email, missing: true });
    }
    
    await locals.db.createUser({ email });
    
    return { success: true };
  }
};
```

### Page Components
```svelte
<!-- +page.svelte -->
<script lang="ts">
  import type { PageData } from './$types';
  
  // ✅ GOOD: Type-safe props from load function
  let { data }: { data: PageData } = $props();
</script>

<h1>{data.post.title}</h1>
<p>{data.post.content}</p>
```

---

## Component Architecture

### Component Organization
```
src/lib/
  components/
    ui/              # Reusable UI primitives
      Button.svelte
      Input.svelte
      Card.svelte
    features/        # Feature-specific components
      UserProfile.svelte
      PostList.svelte
    layouts/         # Layout components
      Header.svelte
      Footer.svelte
```

### Component Structure
```svelte
<!-- ✅ GOOD: Clear separation of concerns -->
<script lang="ts">
  // 1. Imports
  import { Button } from '$lib/components/ui';
  import type { User } from '$lib/types';
  
  // 2. Props
  interface Props {
    user: User;
    onUpdate?: (user: User) => void;
  }
  
  let { user, onUpdate }: Props = $props();
  
  // 3. Local state
  let isEditing = $state(false);
  
  // 4. Derived state
  const displayName = $derived(`${user.firstName} ${user.lastName}`);
  
  // 5. Functions
  function handleEdit() {
    isEditing = true;
  }
  
  function handleSave() {
    isEditing = false;
    onUpdate?.(user);
  }
</script>

<!-- 6. Template -->
<div class="user-card">
  <h2>{displayName}</h2>
  
  {#if isEditing}
    <Button onclick={handleSave}>Save</Button>
  {:else}
    <Button onclick={handleEdit}>Edit</Button>
  {/if}
</div>

<!-- 7. Styles (if component-specific) -->
<style>
  .user-card {
    /* Component-specific styles */
  }
</style>
```

### Composition with Snippets (Svelte 5)

**Named Snippets:**
```svelte
<!-- Parent.svelte -->
<script lang="ts">
  import Card from './Card.svelte';
</script>

<Card>
  {#snippet header()}
    <h2>Custom Header</h2>
  {/snippet}
  
  {#snippet body()}
    <p>Custom body content</p>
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
  <div class="card-header">
    {#if header}
      {@render header()}
    {:else}
      <h2>Default Header</h2>
    {/if}
  </div>
  
  <div class="card-body">
    {#if body}
      {@render body()}
    {/if}
  </div>
</div>
```

**Children Snippet (Replaces `<slot />`):**
```svelte
<!-- Parent.svelte -->
<script lang="ts">
  import Button from './Button.svelte';
</script>

<Button>Click me</Button>
<Button>
  <strong>Bold</strong> text
</Button>

<!-- Button.svelte -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  
  interface Props {
    children: Snippet;
    variant?: 'primary' | 'secondary';
  }
  
  let { children, variant = 'primary' }: Props = $props();
</script>

<button class="btn-{variant}">
  {@render children()}
</button>
```

**Snippets with Parameters:**
```svelte
<!-- List.svelte -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  
  interface Props<T> {
    items: T[];
    renderItem: Snippet<[T, number]>; // [item, index]
  }
  
  let { items, renderItem }: Props<any> = $props();
</script>

<ul>
  {#each items as item, index}
    <li>{@render renderItem(item, index)}</li>
  {/each}
</ul>

<!-- Parent.svelte -->
<script lang="ts">
  import List from './List.svelte';
  
  const users = [
    { id: 1, name: 'Alice' },
    { id: 2, name: 'Bob' }
  ];
</script>

<List items={users}>
  {#snippet renderItem(user, index)}
    <span>{index + 1}. {user.name}</span>
  {/snippet}
</List>
```

---

## Tailwind CSS v4 Best Practices

### Configuration (CSS-First)
```css
/* src/app.css */
@import "tailwindcss";

/* Custom theme variables - Prefer oklch for modern color spaces */
@theme {
  /* ✅ GOOD: Use oklch for better color consistency across displays */
  --color-primary: oklch(0.6 0.2 250);
  --color-secondary: oklch(0.5 0.15 200);
  --color-accent: oklch(0.7 0.25 150);
  
  /* Background and text colors */
  --color-background: oklch(1 0 0);
  --color-foreground: oklch(0.2 0 0);
  
  /* Semantic colors */
  --color-success: oklch(0.65 0.15 145);
  --color-warning: oklch(0.75 0.15 85);
  --color-error: oklch(0.55 0.22 25);
  
  /* Typography */
  --font-sans: 'Inter', system-ui, sans-serif;
  --font-mono: 'Fira Code', 'Courier New', monospace;
  
  /* Spacing */
  --spacing-xl: 2rem;
  --spacing-2xl: 3rem;
}

/* Dark mode variables */
@media (prefers-color-scheme: dark) {
  @theme {
    --color-background: oklch(0.2 0 0);
    --color-foreground: oklch(0.95 0 0);
  }
}

/* Custom utilities */
@utility glass {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

@utility shimmer {
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.1),
    transparent
  );
  animation: shimmer 2s infinite;
}

@keyframes shimmer {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}
```

**Why oklch?**
- Perceptually uniform (unlike RGB/HSL)
- Wider color gamut support for modern displays
- Better interpolation for gradients and animations
- Future-proof for P3 and wider color spaces

### Utility-First Approach
```svelte
<!-- ✅ GOOD: Utility classes for simple styling -->
<button class="rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90">
  Click me
</button>

<!-- ❌ BAD: Custom CSS for simple things -->
<button class="custom-button">Click me</button>

<style>
  .custom-button {
    background-color: blue;
    padding: 0.5rem 1rem;
    border-radius: 0.5rem;
    color: white;
  }
</style>
```

### Component Variants Pattern
```svelte
<script lang="ts">
  import { cn } from '$lib/utils'; // Assuming tailwind-merge/clsx utility
  import type { Snippet } from 'svelte';

  interface Props {
    variant?: 'primary' | 'secondary' | 'ghost';
    size?: 'sm' | 'md' | 'lg';
    class?: string; // Allow external classes
    children: Snippet;
  }
  
  let { 
    variant = 'primary', 
    size = 'md', 
    class: className, 
    children 
  }: Props = $props();
  
  // ✅ GOOD: Computed class names
  const baseClasses = 'rounded-lg font-medium transition-colors';
  
  const variantClasses = {
    primary: 'bg-primary text-white hover:bg-primary/90',
    secondary: 'bg-secondary text-white hover:bg-secondary/90',
    ghost: 'bg-transparent hover:bg-gray-100'
  };
  
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };
</script>

<button class={cn(baseClasses, variantClasses[variant], sizeClasses[size], className)}>
  {@render children()}
</button>
```

**Tailwind Merge Utility** (`src/lib/utils.ts`):
```typescript
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

### Responsive Design
```svelte
<!-- ✅ GOOD: Mobile-first responsive classes -->
<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
  {#each items as item}
    <Card {item} />
  {/each}
</div>

<!-- ✅ GOOD: Container queries (Tailwind v4) -->
<div class="@container">
  <div class="@sm:flex @lg:grid @lg:grid-cols-2">
    <!-- Content -->
  </div>
</div>
```

### Dark Mode
```svelte
<!-- ✅ GOOD: Dark mode with class strategy -->
<div class="bg-white text-gray-900 dark:bg-gray-900 dark:text-white">
  <h1 class="text-2xl font-bold">Hello World</h1>
</div>

<!-- ✅ GOOD: With CSS variables -->
<div class="bg-background text-foreground">
  <h1 class="text-2xl font-bold">Hello World</h1>
</div>

<style>
  :global(:root) {
    --background: oklch(1 0 0);
    --foreground: oklch(0.2 0 0);
  }
  
  :global(.dark) {
    --background: oklch(0.2 0 0);
    --foreground: oklch(0.95 0 0);
  }
</style>
```

### Extracting Components vs Applying Utilities
```svelte
<!-- ❌ BAD: Repeating utility strings everywhere -->
<button class="rounded-lg bg-blue-500 px-4 py-2 text-white hover:bg-blue-600">Save</button>
<button class="rounded-lg bg-blue-500 px-4 py-2 text-white hover:bg-blue-600">Cancel</button>
<button class="rounded-lg bg-blue-500 px-4 py-2 text-white hover:bg-blue-600">Submit</button>

<!-- ✅ GOOD: Extract to a component -->
<Button>Save</Button>
<Button>Cancel</Button>
<Button>Submit</Button>

<!-- Button.svelte -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  
  interface Props {
    children: Snippet;
  }
  
  let { children }: Props = $props();
</script>

<button class="rounded-lg bg-blue-500 px-4 py-2 text-white hover:bg-blue-600">
  {@render children()}
</button>
```

---

## TypeScript Patterns

### Strict Type Safety
```typescript
// ✅ GOOD: Enable strict mode in tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true
  }
}
```

### Type-Only Imports (Critical)
```typescript
// ✅ GOOD: Always use 'import type' for type-only imports
import type { User, Post } from '$lib/types';
import type { PageData } from './$types';
import type { Snippet } from 'svelte';

// ❌ BAD: Regular imports for types can cause circular dependencies
import { User, Post } from '$lib/types';
```

### Type Definitions
```typescript
// src/lib/types/index.ts

// ✅ GOOD: Domain types
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
}

export interface Post {
  id: string;
  title: string;
  content: string;
  authorId: string;
  publishedAt: Date | null;
}

// ✅ GOOD: API response types
export interface ApiResponse<T> {
  data: T;
  error?: string;
  metadata?: {
    page: number;
    total: number;
  };
}

// ✅ GOOD: Form data types
export interface CreateUserForm {
  email: string;
  password: string;
  confirmPassword: string;
}
```

### Type Guards
```typescript
// ✅ GOOD: Type predicates
export function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    'email' in value &&
    typeof (value as User).id === 'string' &&
    typeof (value as User).email === 'string'
  );
}
```

### Debugging with $inspect (Development Only)
```svelte
<script lang="ts">
  let count = $state(0);
  let user = $state({ name: 'Alice', age: 30 });
  
  // ✅ GOOD: Use $inspect for reactive debugging
  $inspect(count); // Logs whenever count changes
  $inspect(user).with(console.table); // Custom logger
  
  // ⚠️ IMPORTANT: Remove $inspect before production builds
</script>
```

---

## Testing Patterns

### Unit Tests with Vitest
```typescript
// Button.test.ts
import { render, screen, fireEvent } from '@testing-library/svelte';
import { describe, it, expect, vi } from 'vitest';
import Button from './Button.svelte';

describe('Button', () => {
  it('renders with correct text', () => {
    render(Button, { props: { children: 'Click me' } });
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });
  
  it('calls onClick when clicked', async () => {
    const onClick = vi.fn();
    render(Button, { props: { onClick } });
    
    await fireEvent.click(screen.getByRole('button'));
    
    expect(onClick).toHaveBeenCalledTimes(1);
  });
  
  it('applies variant classes correctly', () => {
    const { container } = render(Button, {
      props: { variant: 'secondary' }
    });
    
    const button = container.querySelector('button');
    expect(button).toHaveClass('bg-secondary');
  });
});
```

### Integration Tests
```typescript
// UserProfile.test.ts
import { render, screen, waitFor } from '@testing-library/svelte';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import UserProfile from './UserProfile.svelte';

// Mock API calls
vi.mock('$app/environment', () => ({
  browser: true
}));

describe('UserProfile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  
  it('displays user information after loading', async () => {
    const user = {
      id: '1',
      name: 'John Doe',
      email: '[email protected]'
    };
    
    render(UserProfile, { props: { userId: '1' } });
    
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('[email protected]')).toBeInTheDocument();
    });
  });
});
```

### E2E Tests with Playwright
```typescript
// tests/auth.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('user can sign in', async ({ page }) => {
    await page.goto('/login');
    
    await page.fill('[name="email"]', '[email protected]');
    await page.fill('[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    
    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('h1')).toContainText('Dashboard');
  });
  
  test('displays error for invalid credentials', async ({ page }) => {
    await page.goto('/login');
    
    await page.fill('[name="email"]', '[email protected]');
    await page.fill('[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('.error-message')).toContainText(
      'Invalid credentials'
    );
  });
});
```

---

## Performance Optimization

### Code Splitting
```typescript
// ✅ GOOD: Dynamic imports for heavy components
<script lang="ts">
  import { onMount } from 'svelte';
  
  let HeavyComponent;
  
  onMount(async () => {
    const module = await import('./HeavyComponent.svelte');
    HeavyComponent = module.default;
  });
</script>

{#if HeavyComponent}
  <svelte:component this={HeavyComponent} />
{/if}
```

### Image Optimization
```svelte
<!-- ✅ GOOD: Use modern formats with fallbacks -->
<picture>
  <source srcset="/images/hero.avif" type="image/avif" />
  <source srcset="/images/hero.webp" type="image/webp" />
  <img
    src="/images/hero.jpg"
    alt="Hero image"
    loading="lazy"
    width="1200"
    height="600"
  />
</picture>
```

### Debouncing and Throttling
```svelte
<script lang="ts">
  let searchQuery = $state('');
  let debouncedQuery = $state('');
  
  // ✅ GOOD: Debounce search input
  $effect(() => {
    const timer = setTimeout(() => {
      debouncedQuery = searchQuery;
    }, 300);
    
    return () => clearTimeout(timer);
  });
  
  // Fetch results based on debounced query
  $effect(() => {
    if (debouncedQuery.length > 2) {
      fetchSearchResults(debouncedQuery);
    }
  });
</script>

<input bind:value={searchQuery} placeholder="Search..." />
```

---

## Security Best Practices

### XSS Prevention
```svelte
<!-- ✅ GOOD: Svelte escapes by default -->
<div>{userInput}</div>

<!-- ⚠️ DANGER: Only use @html with sanitized content -->
<div>{@html sanitizedHTML}</div>

<!-- ❌ BAD: Never use @html with user input directly -->
<div>{@html userInput}</div>
```

### CSRF Protection
```typescript
// hooks.server.ts
import { sequence } from '@sveltejs/kit/hooks';

export const handle = sequence(
  // CSRF protection
  async ({ event, resolve }) => {
    if (event.request.method !== 'GET') {
      const token = event.request.headers.get('x-csrf-token');
      const sessionToken = event.locals.session?.csrfToken;
      
      if (token !== sessionToken) {
        return new Response('Invalid CSRF token', { status: 403 });
      }
    }
    
    return resolve(event);
  }
);
```

### Content Security Policy
```typescript
// svelte.config.js
export default {
  kit: {
    csp: {
      mode: 'auto',
      directives: {
        'default-src': ['self'],
        'script-src': ['self'],
        'style-src': ['self', 'unsafe-inline'],
        'img-src': ['self', 'data:', 'https:'],
        'connect-src': ['self']
      }
    }
  }
};
```

---

## Accessibility (a11y)

### Semantic HTML
```svelte
<!-- ✅ GOOD: Semantic elements -->
<nav aria-label="Main navigation">
  <ul>
    <li><a href="/">Home</a></li>
    <li><a href="/about">About</a></li>
  </ul>
</nav>

<main>
  <article>
    <h1>Article Title</h1>
    <p>Content...</p>
  </article>
</main>

<!-- ❌ BAD: div soup -->
<div class="nav">
  <div class="nav-item"><div>Home</div></div>
</div>
```

### ARIA Attributes
```svelte
<script lang="ts">
  let isOpen = $state(false);
</script>

<!-- ✅ GOOD: Proper ARIA attributes -->
<button
  aria-expanded={isOpen}
  aria-controls="menu"
  on:click={() => isOpen = !isOpen}
>
  Menu
</button>

<div id="menu" hidden={!isOpen} role="menu">
  <a href="/profile" role="menuitem">Profile</a>
  <a href="/settings" role="menuitem">Settings</a>
</div>
```

### Keyboard Navigation
```svelte
<script lang="ts">
  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClick();
    }
  }
  
  function handleClick() {
    console.log('clicked');
  }
</script>

<!-- ✅ GOOD: Keyboard accessible -->
<div
  role="button"
  tabindex="0"
  onclick={handleClick}
  onkeydown={handleKeydown}
>
  Click me
</div>
```

---

## Error Handling

### Error Boundaries
```svelte
<!-- +error.svelte -->
<script lang="ts">
  import { page } from '$app/stores';
</script>

<div class="error-page">
  <h1>Oops! Something went wrong</h1>
  <p>{$page.error?.message}</p>
  <a href="/">Go back home</a>
</div>
```

### Try-Catch in Load Functions
```typescript
// +page.server.ts
export async function load({ params, locals }) {
  try {
    const post = await locals.db.getPost(params.id);
    
    if (!post) {
      throw error(404, 'Post not found');
    }
    
    return { post };
  } catch (err) {
    console.error('Error loading post:', err);
    throw error(500, 'Failed to load post');
  }
}
```

---

## Environment Variables

### Type-Safe Env Vars
```typescript
// src/lib/env.ts
import { env } from '$env/dynamic/private';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  API_KEY: z.string().min(1),
  NODE_ENV: z.enum(['development', 'production', 'test'])
});

export const ENV = envSchema.parse(env);
```

### Client vs Server Vars
```typescript
// ✅ GOOD: Use correct import
import { PUBLIC_API_URL } from '$env/static/public'; // Client-safe
import { PRIVATE_API_KEY } from '$env/static/private'; // Server-only

// ❌ BAD: Exposing private vars to client
import { PRIVATE_API_KEY } from '$env/static/private';
// Then using in a component - will fail
```

---

## Code Style and Formatting

### Prettier Configuration
```json
{
  "useTabs": false,
  "tabWidth": 2,
  "semi": true,
  "singleQuote": true,
  "trailingComma": "es5",
  "printWidth": 100,
  "plugins": ["prettier-plugin-svelte", "prettier-plugin-tailwindcss"],
  "overrides": [
    {
      "files": "*.svelte",
      "options": {
        "parser": "svelte"
      }
    }
  ]
}
```

### ESLint Rules
```json
{
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:svelte/recommended"
  ],
  "rules": {
    "no-console": ["warn", { "allow": ["warn", "error"] }],
    "no-unused-vars": "off",
    "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
    "svelte/no-at-html-tags": "error"
  }
}
```

---

## Git Workflow

### Commit Messages
```bash
# ✅ GOOD: Conventional commits
feat: add user authentication flow
fix: resolve navigation menu overflow on mobile
refactor: extract button variants to separate component
test: add unit tests for UserProfile component
docs: update README with setup instructions

# ❌ BAD: Vague messages
updated stuff
fix bug
changes
```

### Branch Naming
```bash
# ✅ GOOD: Descriptive branch names
feature/user-authentication
fix/mobile-nav-overflow
refactor/button-component
test/user-profile-coverage

# ❌ BAD: Unclear names
dev
new-feature
fixes
```

---

## Common Pitfalls to Avoid

### 1. Mutating Props
```svelte
<!-- ❌ BAD: Never mutate props directly -->
<script lang="ts">
  interface Props {
    user: User;
  }
  
  let { user }: Props = $props();
  
  function updateUser() {
    user.name = 'New Name'; // DON'T DO THIS
  }
</script>

<!-- ✅ GOOD: Use callbacks or events -->
<script lang="ts">
  interface Props {
    user: User;
    onUpdate: (user: User) => void;
  }
  
  let { user, onUpdate }: Props = $props();
  
  function updateUser() {
    onUpdate({ ...user, name: 'New Name' });
  }
</script>
```

### 2. Memory Leaks with $effect
```svelte
<script lang="ts">
  // ❌ BAD: Forgetting cleanup
  $effect(() => {
    const interval = setInterval(() => {
      console.log('tick');
    }, 1000);
    // Missing cleanup!
  });
  
  // ✅ GOOD: Always cleanup
  $effect(() => {
    const interval = setInterval(() => {
      console.log('tick');
    }, 1000);
    
    return () => clearInterval(interval);
  });
</script>
```

### 3. Overusing $effect
```svelte
<!-- ❌ BAD: $effect for derived values -->
<script lang="ts">
  let price = $state(100);
  let quantity = $state(2);
  let total = $state(0);
  
  $effect(() => {
    total = price * quantity; // Use $derived instead!
  });
</script>

<!-- ✅ GOOD: Use $derived -->
<script lang="ts">
  let price = $state(100);
  let quantity = $state(2);
  const total = $derived(price * quantity);
</script>
```

### 4. Tailwind Class Conflicts
```svelte
<!-- ❌ BAD: Conflicting utilities without merge -->
<div class="p-4 px-8">
  <!-- px-8 overrides p-4's horizontal padding -->
</div>

<!-- ✅ GOOD: Use cn() utility to properly merge -->
<script lang="ts">
  import { cn } from '$lib/utils';
  
  const baseClasses = 'p-4';
  const customClasses = 'px-8';
</script>

<div class={cn(baseClasses, customClasses)}>
  <!-- Properly merged: py-4 px-8 -->
</div>

<!-- ✅ GOOD: Or be explicit -->
<div class="px-8 py-4">
  <!-- Clear intent -->
</div>
```

### 5. Using Deprecated Svelte 4 Syntax
```svelte
<!-- ❌ BAD: Deprecated on: directive -->
<button on:click={handleClick}>Click</button>

<!-- ✅ GOOD: Standard HTML attribute -->
<button onclick={handleClick}>Click</button>

<!-- ❌ BAD: Using <slot /> -->
<script lang="ts">
  // Missing children prop
</script>
<div><slot /></div>

<!-- ✅ GOOD: Using children snippet -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  
  interface Props {
    children: Snippet;
  }
  
  let { children }: Props = $props();
</script>
<div>{@render children()}</div>
```

---

## Project Structure Example

```
sveltekit-project/
├── src/
│   ├── lib/
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   │   ├── Button.svelte
│   │   │   │   ├── Button.test.ts
│   │   │   │   ├── Input.svelte
│   │   │   │   └── Card.svelte
│   │   │   └── features/
│   │   │       ├── UserProfile.svelte
│   │   │       └── PostList.svelte
│   │   ├── stores/
│   │   │   └── auth.svelte.ts
│   │   ├── utils/
│   │   │   ├── cn.ts              # Tailwind merge utility
│   │   │   ├── formatters.ts
│   │   │   └── validators.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   └── server/
│   │       └── db.ts
│   ├── routes/
│   │   ├── +layout.svelte
│   │   ├── +page.svelte
│   │   ├── about/
│   │   │   └── +page.svelte
│   │   └── api/
│   │       └── users/
│   │           └── +server.ts
│   ├── app.html
│   └── app.css
├── tests/
│   └── e2e/
│       └── auth.spec.ts
├── static/
│   └── favicon.png
├── .env
├── .env.example
├── svelte.config.js
├── vite.config.ts
├── tailwind.config.js
├── vitest.config.ts
└── package.json
```

---

## Required Dependencies

### Core
```json
{
  "dependencies": {
    "@sveltejs/kit": "^2.0.0",
    "svelte": "^5.0.0",
    "tailwindcss": "^4.0.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.0"
  },
  "devDependencies": {
    "@sveltejs/adapter-auto": "^3.0.0",
    "@sveltejs/vite-plugin-svelte": "^5.0.0",
    "@tailwindcss/vite": "^4.0.0",
    "typescript": "^5.0.0",
    "vite": "^5.0.0",
    "vitest": "^1.0.0",
    "@testing-library/svelte": "^5.0.0",
    "@playwright/test": "^1.40.0",
    "prettier": "^3.0.0",
    "prettier-plugin-svelte": "^3.0.0",
    "prettier-plugin-tailwindcss": "^0.5.0",
    "eslint": "^8.0.0",
    "eslint-plugin-svelte": "^2.0.0"
  }
}
```

### Installation Commands
```bash
# Core setup
npm install @sveltejs/kit svelte tailwindcss

# Tailwind merge utilities (REQUIRED for proper class merging)
npm install clsx tailwind-merge

# Tailwind v4 Vite plugin
npm install -D @tailwindcss/vite

# Testing
npm install -D vitest @testing-library/svelte @playwright/test

# Code quality
npm install -D prettier prettier-plugin-svelte prettier-plugin-tailwindcss
npm install -D eslint eslint-plugin-svelte
```

---

## Additional Resources

### Official Documentation
- [Svelte 5 Docs](https://svelte.dev/docs/svelte/overview)
- [SvelteKit Docs](https://kit.svelte.dev/docs)
- [Tailwind CSS v4 Docs](https://tailwindcss.com/docs)

### TypeScript
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
- [Type-Safe SvelteKit](https://kit.svelte.dev/docs/types)

### Testing
- [Vitest](https://vitest.dev/)
- [Testing Library](https://testing-library.com/docs/svelte-testing-library/intro/)
- [Playwright](https://playwright.dev/)

---

## Summary Checklist

Before pushing code, verify:

**Svelte 5 Compliance:**
- [ ] All components use Svelte 5 runes (`$state`, `$derived`, `$props`, `$effect`)
- [ ] Events use standard HTML attributes (`onclick`) instead of directives (`on:click`)
- [ ] Components use `children` snippet (`{@render children()}`) instead of `<slot />`
- [ ] Props are properly typed with `interface Props` and destructured from `$props()`
- [ ] No prop mutations (use callbacks/events instead)
- [ ] `import type` used for all type-only imports
- [ ] No deprecated Svelte 4 syntax (`on:`, `<slot />`, `export let`)
- [ ] `$inspect()` removed from production code

**Tailwind CSS v4:**
- [ ] Tailwind classes merged using `cn()` utility (tailwind-merge + clsx)
- [ ] Styles use CSS variables defined in `@theme`
- [ ] Color values use `oklch()` for modern color spaces
- [ ] No conflicting utility classes
- [ ] Container queries use `@container` syntax
- [ ] No inline styles (use Tailwind or component styles)

**TypeScript:**
- [ ] Strict mode enabled in `tsconfig.json`
- [ ] All props, functions, and state properly typed
- [ ] Type guards used where necessary
- [ ] No `any` types (use `unknown` and type guards)

**Testing:**
- [ ] Unit tests written and passing (Vitest)
- [ ] Integration tests for complex components
- [ ] E2E tests for critical user flows (Playwright)
- [ ] Test coverage at 80%+ for business logic

**Code Quality:**
- [ ] Functions are small (< 20 lines ideal)
- [ ] Meaningful variable/function names (no abbreviations)
- [ ] Maximum nesting depth of 3 levels
- [ ] No magic numbers (use named constants)
- [ ] Code formatted with Prettier
- [ ] ESLint shows no errors/warnings
- [ ] No `console.log` in production code

**Accessibility:**
- [ ] Semantic HTML elements used
- [ ] ARIA attributes where appropriate
- [ ] Keyboard navigation supported
- [ ] Focus management implemented
- [ ] Alt text for images
- [ ] Form labels properly associated

**Performance:**
- [ ] Heavy components lazy-loaded
- [ ] Images optimized (WebP/AVIF with fallbacks)
- [ ] Debouncing/throttling on frequent events
- [ ] No unnecessary re-renders

**Security:**
- [ ] User input sanitized (never use `{@html}` with user input)
- [ ] CSRF tokens on forms
- [ ] Content Security Policy configured
- [ ] Environment variables properly scoped (public vs private)

**Git:**
- [ ] Commit message follows conventional commits format
- [ ] Branch name is descriptive (`feature/`, `fix/`, etc.)
- [ ] No sensitive data in commits
- [ ] Changes reviewed (self-review at minimum)

---

**Remember:** Simplicity is sophistication. Write code that is easy to understand, test, and maintain. Future you (and your team) will thank you.
