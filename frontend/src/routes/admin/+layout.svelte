<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { LayoutData } from './$types';

  let { data, children }: { data: LayoutData; children: Snippet } = $props();

  const navItems = [
    { href: '/admin', label: 'Dashboard', icon: 'home' },
    { href: '/admin/meetings', label: 'Meetings', icon: 'calendar' },
  ];

  let currentPath = $state('');

  $effect(() => {
    if (typeof window !== 'undefined') {
      currentPath = window.location.pathname;
    }
  });
</script>

<div class="flex min-h-[calc(100vh-8rem)]">
  <!-- Sidebar -->
  <aside class="w-64 bg-surface border-r border-border hidden md:block">
    <div class="p-4">
      <h2 class="text-lg font-semibold text-foreground mb-4">Admin Panel</h2>
      <p class="text-sm text-muted-foreground mb-6">Welcome, {data.user.name}</p>

      <nav class="space-y-1">
        {#each navItems as item}
          <a
            href={item.href}
            class="flex items-center gap-3 px-3 py-2 rounded-md transition-colors
              {currentPath === item.href
              ? 'bg-primary/10 text-primary font-medium'
              : 'text-muted-foreground hover:bg-primary/5 hover:text-foreground'}"
          >
            {#if item.icon === 'home'}
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            {:else if item.icon === 'calendar'}
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            {/if}
            {item.label}
          </a>
        {/each}
      </nav>
    </div>
  </aside>

  <!-- Main content -->
  <div class="flex-1 p-6">
    {@render children()}
  </div>
</div>
