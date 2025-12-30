<script lang="ts">
  import type { PageData, ActionData } from './$types';
  import { enhance } from '$app/forms';
  import Button from '$lib/components/ui/Button.svelte';
  import Card from '$lib/components/ui/Card.svelte';
  import { handleError, ErrorCodes } from '$lib/utils/error-handler';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let selectedOption = $state<number | null>(null);
  let isSubmitting = $state(false);

  const election = $derived(data.election);
  const isClosed = $derived(data.isClosed);

  const formattedDeadline = $derived(
    new Date(election.deadline).toLocaleDateString('sv-SE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );

  // Map form error codes to ErrorCodes
  function getErrorCode(code?: string) {
    switch (code) {
      case 'NO_SELECTION':
        return ErrorCodes.GEN_002;
      case 'INVALID_OPTION':
        return ErrorCodes.VOTE_003;
      case 'ALREADY_VOTED':
        return ErrorCodes.VOTE_001;
      case 'ELECTION_CLOSED':
        return ErrorCodes.VOTE_002;
      case 'VOTE_FAILED':
      case 'CONNECTION_ERROR':
        return ErrorCodes.VOTE_004;
      default:
        return ErrorCodes.GEN_001;
    }
  }

  // Show error toast if form action failed
  $effect(() => {
    if (form?.error) {
      handleError(form.error, {
        code: getErrorCode(form.code),
        endpoint: `/vote/${election.id}`,
        method: 'POST',
      });
    }
  });
</script>

<svelte:head>
  <title>Vote: {election.title} - Democracy Solutions</title>
</svelte:head>

<div class="max-w-2xl mx-auto">
  <!-- Back link -->
  <a href="/" class="text-primary hover:underline mb-4 inline-block"> &larr; Back to elections </a>

  <Card variant="elevated" padding="lg">
    <h1 class="text-2xl font-bold text-foreground mb-2">
      {election.title}
    </h1>

    <p class="text-muted-foreground mb-6">
      Deadline: {formattedDeadline}
    </p>

    {#if isClosed}
      <div class="bg-warning/20 text-warning-foreground p-4 rounded-lg mb-6">
        <p class="font-medium">This election is closed</p>
        <p class="text-sm mt-1">Voting is no longer possible.</p>
        <a href="/results/{election.id}" class="text-primary underline mt-2 inline-block">
          View results
        </a>
      </div>
    {:else}
      <form
        method="POST"
        action="?/vote"
        use:enhance={() => {
          isSubmitting = true;
          return async ({ update }) => {
            isSubmitting = false;
            await update();
          };
        }}
      >
        <fieldset disabled={isSubmitting} class="space-y-3">
          <legend class="text-lg font-medium mb-4">Select your choice:</legend>

          {#each election.options as option (option.index)}
            <label
              class="flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-colors
                     {selectedOption === option.index
                ? 'border-primary bg-primary/10'
                : 'border-muted-foreground/20 hover:border-primary/50'}"
            >
              <input
                type="radio"
                name="option_index"
                value={option.index}
                bind:group={selectedOption}
                class="w-5 h-5 text-primary"
              />
              <span class="text-foreground font-medium">{option.label}</span>
            </label>
          {/each}
        </fieldset>

        {#if form?.error}
          <div class="mt-4 p-3 bg-error/20 text-error rounded-lg text-sm">
            {form.error}
          </div>
        {/if}

        <div class="mt-6 flex gap-3">
          <Button
            type="submit"
            variant="primary"
            disabled={selectedOption === null || isSubmitting}
            loading={isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Vote'}
          </Button>

          <Button href="/" variant="ghost">Cancel</Button>
        </div>
      </form>

      <p class="mt-6 text-sm text-muted-foreground">
        Your vote will be recorded on the Cardano blockchain. This action cannot be undone.
      </p>
    {/if}
  </Card>
</div>
