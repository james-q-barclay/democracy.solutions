<script lang="ts">
  import type { PageData, ActionData } from './$types';
  import { enhance } from '$app/forms';
  import Button from '$lib/components/ui/Button.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import { handleError, ErrorCodes } from '$lib/utils/error-handler';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let isLoading = $state(false);
  let selectedMethod = $state<'bankid' | 'simulator' | 'dev'>('bankid');

  const isDev = $derived(data.isDev);

  // Error is shown in the form UI below - no toast needed
</script>

<svelte:head>
  <title>Login - Democracy Solutions</title>
</svelte:head>

<div class="max-w-md mx-auto mt-12">
  <Card variant="elevated" padding="lg">
    <div class="text-center mb-8">
      <span class="text-5xl mb-4 block">🗳</span>
      <h1 class="text-2xl font-bold text-foreground">Welcome</h1>
      <p class="text-muted-foreground mt-2">Login to participate in elections</p>
    </div>

    <form
      method="POST"
      action="?/login"
      use:enhance={() => {
        isLoading = true;
        return async ({ update }) => {
          isLoading = false;
          await update();
        };
      }}
    >
      <input type="hidden" name="method" value={selectedMethod} />

      <div class="space-y-4">
        <!-- BankID Option (Real) -->
        <label
          class="flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-colors
                 {selectedMethod === 'bankid'
            ? 'border-primary bg-primary/10'
            : 'border-muted-foreground/20 hover:border-primary/50'}"
        >
          <input
            type="radio"
            name="login_method"
            value="bankid"
            bind:group={selectedMethod}
            class="w-5 h-5 text-primary"
          />
          <div class="flex-1">
            <span class="font-medium text-foreground">BankID</span>
            <p class="text-sm text-muted-foreground">Secure Swedish digital identity</p>
          </div>
          <span class="text-2xl">🇸🇪</span>
        </label>

        <!-- Simulator Option (for testing) -->
        <label
          class="flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-colors
                 {selectedMethod === 'simulator'
            ? 'border-warning bg-warning/10'
            : 'border-muted-foreground/20 hover:border-warning/50'}"
        >
          <input
            type="radio"
            name="login_method"
            value="simulator"
            bind:group={selectedMethod}
            class="w-5 h-5 text-warning"
          />
          <div class="flex-1">
            <span class="font-medium text-foreground">Test Mode</span>
            <p class="text-sm text-muted-foreground">Signicat simulator (no real BankID needed)</p>
          </div>
          <span class="text-2xl">🧪</span>
        </label>

        <!-- Dev Mode Option (only in development) -->
        {#if isDev}
          <label
            class="flex items-center gap-4 p-4 rounded-lg border cursor-pointer transition-colors
                   {selectedMethod === 'dev'
              ? 'border-warning bg-warning/10'
              : 'border-muted-foreground/20 hover:border-warning/50'}"
          >
            <input
              type="radio"
              name="login_method"
              value="dev"
              bind:group={selectedMethod}
              class="w-5 h-5 text-warning"
            />
            <div class="flex-1">
              <span class="font-medium text-foreground">Dev Mode</span>
              <p class="text-sm text-muted-foreground">Skip auth for testing (dev only)</p>
            </div>
            <span class="text-2xl">🔧</span>
          </label>
        {/if}
      </div>

      {#if form?.error}
        <div class="mt-4 p-3 bg-error/20 text-error rounded-lg text-sm">
          {form.error}
        </div>
      {/if}

      <Button
        type="submit"
        variant="primary"
        class="w-full mt-6"
        loading={isLoading}
        disabled={isLoading}
      >
        {#if selectedMethod === 'bankid'}
          Login with BankID
        {:else if selectedMethod === 'simulator'}
          Login with Test Mode
        {:else}
          Continue as Test User
        {/if}
      </Button>
    </form>

    {#if isDev}
      <p class="mt-4 text-xs text-center text-warning">Dev mode enabled - BankID will be mocked</p>
    {/if}

    <p class="mt-6 text-xs text-center text-muted-foreground">
      By logging in, you agree to our terms of service. Your identity is verified securely via
      BankID.
    </p>
  </Card>
</div>
