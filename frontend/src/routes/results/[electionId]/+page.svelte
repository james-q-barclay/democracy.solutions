<script lang="ts">
  import type { PageData } from './$types';
  import Card from '$lib/components/ui/Card.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import TxVerificationModal from '$lib/components/ui/TxVerificationModal.svelte';
  import { handleSuccess } from '$lib/utils/error-handler';

  let { data }: { data: PageData } = $props();

  const election = $derived(data.election);
  const tallies = $derived(data.tallies);
  const totalVotes = $derived(data.totalVotes);
  const justVoted = $derived(data.justVoted);
  const txHash = $derived(data.txHash);

  // Modal state
  let isModalOpen = $state(false);

  const isClosed = $derived(
    election.status === 'closed' || new Date() > new Date(election.deadline)
  );

  const formattedDeadline = $derived(
    new Date(election.deadline).toLocaleDateString('sv-SE', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );

  // Show success toast if just voted
  $effect(() => {
    if (justVoted) {
      handleSuccess('Your vote has been recorded on the blockchain!');
    }
  });

  // Colors for the bar chart
  const barColors = ['bg-primary', 'bg-secondary', 'bg-success', 'bg-warning', 'bg-error'];

  function openTxModal() {
    isModalOpen = true;
  }

  function closeTxModal() {
    isModalOpen = false;
  }
</script>

<svelte:head>
  <title>Results: {election.title} - Democracy Solutions</title>
</svelte:head>

<div class="max-w-2xl mx-auto">
  <!-- Back link -->
  <a href="/" class="text-primary hover:underline mb-4 inline-block"> &larr; Back to elections </a>

  <Card variant="elevated" padding="lg">
    <div class="flex items-start justify-between mb-4">
      <h1 class="text-2xl font-bold text-foreground">
        {election.title}
      </h1>
      <span
        class="px-2 py-1 rounded-full text-xs font-medium text-white
                   {isClosed ? 'bg-muted-foreground' : 'bg-primary'}"
      >
        {isClosed ? 'Closed' : 'Active'}
      </span>
    </div>

    <p class="text-muted-foreground mb-6">
      Deadline: {formattedDeadline}
    </p>

    {#if justVoted && txHash}
      <div class="bg-success/20 text-success p-4 rounded-lg mb-6">
        <p class="font-medium">Vote submitted successfully!</p>
        <p class="text-sm mt-1">
          Transaction:
          <button
            onclick={openTxModal}
            class="font-mono bg-success/30 px-2 py-0.5 rounded hover:bg-success/40 transition-colors cursor-pointer inline-flex items-center gap-1"
          >
            <span class="break-all">{txHash.slice(0, 16)}...{txHash.slice(-8)}</span>
            <svg class="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </button>
        </p>
      </div>
    {/if}

    <!-- Results Summary -->
    <div class="mb-6">
      <h2 class="text-lg font-semibold mb-4">Results</h2>
      <p class="text-sm text-muted-foreground mb-4">
        Total votes: <span class="font-medium text-foreground">{totalVotes}</span>
      </p>

      <!-- Bar Chart -->
      <div class="space-y-4">
        {#each tallies as tally, idx (tally.option_index)}
          <div class="space-y-1">
            <div class="flex justify-between text-sm">
              <span class="font-medium text-foreground">{tally.label}</span>
              <span class="text-muted-foreground">
                {tally.count} votes ({tally.percentage}%)
              </span>
            </div>
            <div class="h-8 bg-muted rounded-lg overflow-hidden">
              <div
                class="h-full {barColors[
                  idx % barColors.length
                ]} transition-all duration-500 flex items-center px-2"
                style="width: {Math.max(tally.percentage, 2)}%"
              >
                {#if tally.percentage > 15}
                  <span class="text-white text-xs font-medium">
                    {tally.percentage}%
                  </span>
                {/if}
              </div>
            </div>
          </div>
        {/each}
      </div>
    </div>

    <!-- Vote counts table -->
    <div class="border-t border-muted-foreground/10 pt-4 mt-6">
      <h3 class="text-sm font-medium text-muted-foreground mb-3">Detailed Results</h3>
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-muted-foreground/10">
            <th class="text-left py-2 font-medium">Option</th>
            <th class="text-right py-2 font-medium">Votes</th>
            <th class="text-right py-2 font-medium">Percentage</th>
          </tr>
        </thead>
        <tbody>
          {#each tallies as tally (tally.option_index)}
            <tr class="border-b border-muted-foreground/10">
              <td class="py-2">{tally.label}</td>
              <td class="text-right py-2">{tally.count}</td>
              <td class="text-right py-2">{tally.percentage}%</td>
            </tr>
          {/each}
          <tr class="font-medium">
            <td class="py-2">Total</td>
            <td class="text-right py-2">{totalVotes}</td>
            <td class="text-right py-2">100%</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Actions -->
    <div class="mt-6 flex gap-3">
      <Button href="/" variant="primary">Back to Elections</Button>
      {#if !isClosed}
        <Button href="/vote/{election.id}" variant="ghost">Vote</Button>
      {/if}
    </div>
  </Card>

  <!-- Blockchain info -->
  <p class="mt-4 text-sm text-muted-foreground text-center">
    Results are verified on the Cardano blockchain for transparency.
  </p>
</div>

<!-- Transaction Verification Modal -->
{#if txHash}
  <TxVerificationModal
    isOpen={isModalOpen}
    {txHash}
    status="submitted"
    electionTitle={election.title}
    onclose={closeTxModal}
  />
{/if}
