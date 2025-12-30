<script lang="ts">
  import { ui } from '$lib/stores/ui.svelte';
  import { cn } from '$lib/utils/cn';

  const typeStyles = {
    success: 'bg-success text-white',
    error: 'bg-error text-white',
    info: 'bg-primary text-white',
    warning: 'bg-warning text-foreground',
  };
</script>

<div class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm">
  {#each ui.toasts as toast (toast.id)}
    <div
      class={cn(
        'px-4 py-3 rounded-lg shadow-lg flex items-center justify-between gap-3 animate-in slide-in-from-right',
        typeStyles[toast.type]
      )}
      role="alert"
    >
      <p class="text-sm font-medium">{toast.message}</p>
      <button
        onclick={() => ui.removeToast(toast.id)}
        class="opacity-70 hover:opacity-100 transition-opacity"
        aria-label="Dismiss"
      >
        &times;
      </button>
    </div>
  {/each}
</div>

<style>
  @keyframes slide-in-from-right {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }

  .animate-in {
    animation: slide-in-from-right 0.2s ease-out;
  }
</style>
