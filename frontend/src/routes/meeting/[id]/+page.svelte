<script lang="ts">
  import type { PageData, ActionData } from './$types';
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import { onDestroy } from 'svelte';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  // Auto-refresh when there are pending votes
  let pollInterval: ReturnType<typeof setInterval> | null = null;

  $effect(() => {
    // Check if any votes are pending (not yet submitted to blockchain)
    const hasPendingVotes = data.elections.some(
      (e) => e.userVote?.status === 'pending'
    );

    if (hasPendingVotes && !pollInterval) {
      // Poll every 10 seconds while there are pending votes
      pollInterval = setInterval(() => {
        invalidateAll();
      }, 10000);
    } else if (!hasPendingVotes && pollInterval) {
      // Stop polling when no pending votes
      clearInterval(pollInterval);
      pollInterval = null;
    }
  });

  onDestroy(() => {
    if (pollInterval) {
      clearInterval(pollInterval);
    }
  });

  let isSubmitting = $state<Record<string, boolean>>({});

  const majorityLabels: Record<string, string> = {
    simple: 'Simple majority',
    two_thirds: '2/3 majority',
    ninety_percent: '90% majority',
  };

  function formatDateTime(dateStr: string): string {
    return new Date(dateStr).toLocaleString('sv-SE');
  }

  function isDeadlinePassed(deadline: string): boolean {
    return new Date(deadline) < new Date();
  }

  function getOrgName(orgs: unknown): string {
    if (!orgs) return 'N/A';
    if (Array.isArray(orgs) && orgs.length > 0) return orgs[0].name;
    if (typeof orgs === 'object' && 'name' in orgs) return (orgs as { name: string }).name;
    return 'N/A';
  }
</script>

<div class="max-w-3xl mx-auto space-y-6">
  <!-- Meeting Header -->
  <div class="bg-surface border border-border rounded-lg p-6">
    <div class="flex items-start justify-between mb-4">
      <div>
        <h1 class="text-2xl font-bold text-foreground">{data.meeting.title}</h1>
        <p class="text-muted">{getOrgName(data.meeting.organizations)}</p>
      </div>
      <span class="px-3 py-1 text-sm bg-green-100 text-green-800 rounded-full">
        {data.meeting.status === 'voting' ? 'Voting Open' : 'Active'}
      </span>
    </div>
    {#if data.meeting.description}
      <p class="text-foreground">{data.meeting.description}</p>
    {/if}
    <p class="text-sm text-muted mt-2">
      Logged in as: {data.user.name}
    </p>
  </div>

  {#if form?.error}
    <div class="p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
      {form.error}
    </div>
  {/if}

  {#if form?.success}
    <div class="p-4 bg-green-50 border border-green-200 rounded-md text-green-700">
      Vote submitted successfully! Your vote will be recorded on the blockchain.
    </div>
  {/if}

  <!-- Elections -->
  <div class="space-y-4">
    <h2 class="text-lg font-semibold text-foreground">Elections</h2>

    {#if data.elections.length === 0}
      <p class="text-muted text-center py-8 bg-surface border border-border rounded-lg">
        No active elections in this meeting.
      </p>
    {:else}
      {#each data.elections as election}
        {@const hasVoted = election.userVote !== null}
        {@const deadlinePassed = isDeadlinePassed(election.deadline)}

        <div class="bg-surface border border-border rounded-lg p-6">
          <div class="flex items-start justify-between mb-4">
            <div>
              <h3 class="text-lg font-semibold text-foreground">{election.title}</h3>
              <p class="text-sm text-muted">
                {majorityLabels[election.required_majority]} required
              </p>
            </div>
            {#if hasVoted}
              <span class="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
                Voted
              </span>
            {:else if deadlinePassed}
              <span class="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
                Deadline Passed
              </span>
            {/if}
          </div>

          <p class="text-sm text-muted mb-4">
            Deadline: {formatDateTime(election.deadline)}
          </p>

          {#if hasVoted}
            <!-- Show vote confirmation -->
            <div class="bg-green-50 border border-green-200 rounded-md p-4">
              <p class="text-green-800">
                You voted for: <strong>{election.options[election.userVote!.option_index]?.label}</strong>
              </p>
              <p class="text-sm text-green-600 mt-1 flex items-center gap-2">
                Status: {election.userVote!.status === 'submitted' ? 'Submitted to blockchain ✓' : election.userVote!.status === 'confirmed' ? 'Confirmed on blockchain ✓' : 'Pending submission'}
                {#if election.userVote!.status === 'pending'}
                  <span class="inline-block w-2 h-2 bg-orange-400 rounded-full animate-pulse" title="Auto-refreshing"></span>
                {/if}
              </p>
            </div>
          {:else if deadlinePassed}
            <p class="text-muted italic">Voting deadline has passed.</p>
          {:else}
            <!-- Voting Form -->
            <form
              method="POST"
              action="?/vote"
              use:enhance={() => {
                isSubmitting[election.id] = true;
                return async ({ update }) => {
                  await update();
                  isSubmitting[election.id] = false;
                };
              }}
              class="space-y-3"
            >
              <input type="hidden" name="election_id" value={election.id} />

              <div class="space-y-2">
                {#each election.options as option}
                  <label
                    class="flex items-center p-3 border border-border rounded-md cursor-pointer hover:bg-surface-hover transition-colors"
                  >
                    <input
                      type="radio"
                      name="option_index"
                      value={option.index}
                      required
                      class="w-4 h-4 text-primary border-border focus:ring-primary"
                    />
                    <span class="ml-3 text-foreground">{option.label}</span>
                  </label>
                {/each}
              </div>

              <button
                type="submit"
                disabled={isSubmitting[election.id]}
                class="w-full px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {isSubmitting[election.id] ? 'Submitting...' : 'Submit Vote'}
              </button>
            </form>
          {/if}
        </div>
      {/each}
    {/if}
  </div>

  <!-- Back Link -->
  <div class="text-center pt-4">
    <a href="/" class="text-primary hover:underline">
      &larr; Back to Home
    </a>
  </div>
</div>
