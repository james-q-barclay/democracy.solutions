<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '$lib/utils/cn';

  interface Props {
    variant?: 'default' | 'outlined' | 'elevated';
    padding?: 'none' | 'sm' | 'md' | 'lg';
    children?: Snippet;
    class?: string;
  }

  let { variant = 'default', padding = 'md', children, class: className }: Props = $props();

  const baseStyles = 'rounded-lg';

  const variants = {
    default: 'bg-muted',
    outlined: 'border border-muted-foreground/20 bg-background',
    elevated: 'bg-background shadow-lg',
  };

  const paddings = {
    none: '',
    sm: 'p-3',
    md: 'p-5',
    lg: 'p-8',
  };

  const classes = $derived(cn(baseStyles, variants[variant], paddings[padding], className));
</script>

<div class={classes}>
  {@render children?.()}
</div>
