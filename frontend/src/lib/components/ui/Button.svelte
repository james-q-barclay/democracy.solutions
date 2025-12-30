<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '$lib/utils/cn';

  interface Props {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    loading?: boolean;
    href?: string;
    type?: 'button' | 'submit' | 'reset';
    onclick?: () => void;
    children?: Snippet;
    class?: string;
  }

  let {
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    href,
    type = 'button',
    onclick,
    children,
    class: className,
  }: Props = $props();

  const baseStyles =
    'inline-flex items-center justify-center font-medium rounded-default transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-primary text-white hover:bg-primary-dark',
    secondary: 'bg-secondary text-white hover:opacity-90',
    ghost: 'bg-transparent text-foreground hover:bg-muted',
    danger: 'bg-error text-white hover:opacity-90',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const classes = $derived(cn(baseStyles, variants[variant], sizes[size], className));
  const isDisabled = $derived(disabled || loading);
</script>

{#if href && !isDisabled}
  <a {href} class={classes}>
    {#if loading}
      <span class="mr-2 animate-spin">...</span>
    {/if}
    {@render children?.()}
  </a>
{:else}
  <button {type} class={classes} disabled={isDisabled} {onclick}>
    {#if loading}
      <span class="mr-2 animate-spin">...</span>
    {/if}
    {@render children?.()}
  </button>
{/if}
