<script lang="ts">
  import { page } from '$app/stores';
  import Button from '$lib/components/ui/Button.svelte';

  const session = $derived($page.data.session);
  const isLoggedIn = $derived(session !== null);
  const userName = $derived(session?.user?.name ?? session?.user?.email ?? 'User');
  const isAdmin = $derived(session?.user?.role === 'admin');
</script>

<header
  class="border-b border-muted-foreground/10 bg-background/95 backdrop-blur sticky top-0 z-40"
>
  <div class="container mx-auto px-4">
    <nav class="flex items-center justify-between h-16">
      <!-- Logo -->
      <a href="/" class="flex items-center gap-2 font-bold text-xl text-primary">
        <span class="text-2xl">🗳</span>
        <span>Democracy Solutions</span>
      </a>

      <!-- Navigation -->
      <div class="flex items-center gap-4">
        {#if isLoggedIn}
          {#if isAdmin}
            <a
              href="/admin"
              class="px-3 py-1.5 text-sm font-medium rounded-default transition-colors
                     text-primary hover:bg-primary/10"
            >
              Admin
            </a>
          {/if}
          <span class="text-sm text-muted-foreground">
            Welcome, <span class="font-medium text-foreground">{userName}</span>
          </span>
          <form method="POST" action="/logout">
            <button
              type="submit"
              class="px-3 py-1.5 text-sm font-medium rounded-default transition-colors
                     bg-transparent text-foreground hover:bg-muted"
            >
              Logout
            </button>
          </form>
        {:else}
          <Button href="/login" variant="primary" size="sm">Login</Button>
        {/if}
      </div>
    </nav>
  </div>
</header>
