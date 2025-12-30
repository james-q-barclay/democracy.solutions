<script lang="ts">
  import type { PageData, ActionData } from './$types';
  import { enhance } from '$app/forms';
  import TxVerificationModal from '$lib/components/ui/TxVerificationModal.svelte';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let showElectionModal = $state(false);
  let isSubmitting = $state(false);

  // Transaction verification modal state
  let showTxModal = $state(false);
  let selectedTx = $state<{
    txHash: string;
    electionTitle: string;
    optionLabel?: string;
    status: string;
    timestamp: string;
    weight?: number;
    isElectionTx?: boolean;
  } | null>(null);

  function openVoteTxModal(vote: { tx_hash: string; option_index: number; weight: number; status: string; created_at: string }, election: { title: string; options: { index: number; label: string }[] }) {
    const option = election.options.find((o) => o.index === vote.option_index);
    selectedTx = {
      txHash: vote.tx_hash,
      electionTitle: election.title,
      optionLabel: option?.label || `Option ${vote.option_index}`,
      status: vote.status,
      timestamp: vote.created_at,
      weight: vote.weight,
    };
    showTxModal = true;
  }

  function openElectionTxModal(election: { title: string; tx_hash: string; created_at: string }) {
    selectedTx = {
      txHash: election.tx_hash,
      electionTitle: election.title,
      status: 'confirmed',
      timestamp: election.created_at,
      isElectionTx: true,
    };
    showTxModal = true;
  }

  function closeTxModal() {
    showTxModal = false;
    selectedTx = null;
  }

  const statusColors: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-800',
    active: 'bg-blue-100 text-blue-800',
    voting: 'bg-green-100 text-green-800',
    closed: 'bg-purple-100 text-purple-800',
  };

  type StatusAction = { next: string; label: string; color: string };
  const statusActions: Record<string, StatusAction[]> = {
    draft: [
      { next: 'active', label: 'Activate Meeting', color: 'bg-blue-600 hover:bg-blue-700' },
      { next: 'closed', label: 'Cancel Meeting', color: 'bg-red-600 hover:bg-red-700' },
    ],
    active: [
      { next: 'voting', label: 'Start Voting', color: 'bg-green-600 hover:bg-green-700' },
      { next: 'closed', label: 'Close Meeting', color: 'bg-red-600 hover:bg-red-700' },
    ],
    voting: [{ next: 'closed', label: 'Close Voting', color: 'bg-purple-600 hover:bg-purple-700' }],
    closed: [],
  };

  function getStatusActions(status: string): StatusAction[] {
    return statusActions[status] || [];
  }

  const majorityLabels: Record<string, string> = {
    simple: 'Simple Majority (>50%)',
    two_thirds: 'Two-Thirds (>66.67%)',
    ninety_percent: 'Ninety Percent (>90%)',
  };

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('sv-SE');
  }

  function formatDateTime(dateStr: string): string {
    return new Date(dateStr).toLocaleString('sv-SE');
  }

  // Compute tomorrow's date for min deadline
  const tomorrow = $derived(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
</script>

<div class="space-y-6">
  <!-- Header -->
  <div class="flex items-start justify-between">
    <div>
      <a href="/admin/meetings" class="text-sm text-muted-foreground hover:text-foreground mb-2 inline-block">
        &larr; Back to Meetings
      </a>
      <h1 class="text-2xl font-bold text-foreground">{data.meeting.title}</h1>
      {#if data.meeting.description}
        <p class="text-muted-foreground mt-1">{data.meeting.description}</p>
      {/if}
    </div>
    <span class="px-3 py-1 text-sm rounded-full {statusColors[data.meeting.status]}">
      {data.meeting.status}
    </span>
  </div>

  {#if form?.error}
    <div class="p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
      {form.error}
    </div>
  {/if}

  {#if form?.success}
    <div class="p-4 bg-green-50 border border-green-200 rounded-md text-green-700">
      Operation completed successfully!
    </div>
  {/if}

  <!-- Meeting Info -->
  <div class="bg-surface border border-border rounded-lg p-4">
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div>
        <p class="text-sm text-muted-foreground">Scheduled Date</p>
        <p class="font-medium text-foreground">{formatDate(data.meeting.scheduled_date)}</p>
      </div>
      <div>
        <p class="text-sm text-muted-foreground">Organization</p>
        <p class="font-medium text-foreground">
          {(data.meeting.organizations as unknown as { name: string } | null)?.name || 'N/A'}
        </p>
      </div>
      <div>
        <p class="text-sm text-muted-foreground">Elections</p>
        <p class="font-medium text-foreground">{data.elections.length}</p>
      </div>
      <div>
        <p class="text-sm text-muted-foreground">Total Votes</p>
        <p class="font-medium text-foreground">{data.elections.reduce((sum, e) => sum + e.vote_count, 0)}</p>
      </div>
    </div>

    <!-- Status Actions -->
    {#if getStatusActions(data.meeting.status).length > 0}
      <div class="flex gap-2 mt-4 pt-4 border-t border-border">
        {#each getStatusActions(data.meeting.status) as action}
          <form
            method="POST"
            action="?/updateStatus"
            use:enhance={() => {
              isSubmitting = true;
              return async ({ update }) => {
                await update();
                isSubmitting = false;
              };
            }}
          >
            <input type="hidden" name="status" value={action.next} />
            <button
              type="submit"
              disabled={isSubmitting}
              class="px-4 py-2 text-white rounded-md {action.color} disabled:opacity-50"
            >
              {action.label}
            </button>
          </form>
        {/each}
      </div>
    {/if}
  </div>

  <!-- Elections -->
  <div class="bg-surface border border-border rounded-lg p-4">
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-semibold text-foreground">Elections</h2>
      {#if data.meeting.status === 'draft' || data.meeting.status === 'active'}
        <button
          onclick={() => (showElectionModal = true)}
          class="px-3 py-1.5 bg-primary text-white text-sm rounded-md hover:bg-primary/90"
        >
          + Add Election
        </button>
      {/if}
    </div>

    {#if data.elections.length === 0}
      <p class="text-muted-foreground text-center py-8">
        No elections yet. Add elections to this meeting before activating.
      </p>
    {:else}
      <div class="space-y-3">
        {#each data.elections as election}
          <div class="p-4 bg-background border border-border rounded-md">
            <div class="flex items-start justify-between">
              <div>
                <h3 class="font-medium text-foreground">{election.title}</h3>
                <p class="text-sm text-muted-foreground">
                  {majorityLabels[election.required_majority]} &bull;
                  Deadline: {formatDateTime(election.deadline)}
                </p>
                {#if election.tx_hash}
                  <button
                    onclick={() => openElectionTxModal(election)}
                    class="mt-1 inline-flex items-center gap-1 text-xs text-success hover:text-success/80 transition-colors"
                    title="View election creation transaction"
                  >
                    <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    On-chain: {election.tx_hash.slice(0, 8)}...
                  </button>
                {/if}
              </div>
              <div class="text-right">
                <span class="px-2 py-1 text-xs rounded-full {statusColors[election.status]}">
                  {election.status}
                </span>
                <p class="text-sm text-muted-foreground mt-1">{election.vote_count} votes</p>
              </div>
            </div>

            <!-- Vote Results -->
            {#if election.vote_count > 0}
              <div class="mt-4 space-y-2">
                {#each election.options as option}
                  {@const percentage = election.vote_count > 0 ? Math.round((option.votes / election.vote_count) * 100) : 0}
                  <div class="flex items-center gap-3">
                    <span class="w-24 text-sm text-foreground truncate">{option.label}</span>
                    <div class="flex-1 bg-gray-100 rounded-full h-4 overflow-hidden">
                      <div
                        class="h-full bg-primary transition-all duration-300"
                        style="width: {percentage}%"
                      ></div>
                    </div>
                    <span class="w-16 text-sm text-muted-foreground text-right">
                      {option.votes} ({percentage}%)
                    </span>
                  </div>
                {/each}
              </div>

              <!-- Recent Blockchain Transactions -->
              {#if election.recent_votes && election.recent_votes.length > 0}
                <div class="mt-4 pt-3 border-t border-border">
                  <p class="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                    <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    Recent Blockchain Transactions
                  </p>
                  <div class="flex flex-wrap gap-1">
                    {#each election.recent_votes as vote}
                      <button
                        onclick={() => openVoteTxModal(vote, election)}
                        class="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary text-xs font-mono rounded hover:bg-primary/20 transition-colors"
                        title="View transaction on blockchain"
                      >
                        {vote.tx_hash.slice(0, 8)}...
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </button>
                    {/each}
                  </div>
                </div>
              {/if}
            {:else}
              <!-- No votes yet - just show options -->
              <div class="mt-3 flex flex-wrap gap-2">
                {#each election.options as option}
                  <span class="px-2 py-1 bg-surface text-sm text-foreground rounded border border-border">
                    {option.label}
                  </span>
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<!-- Create Election Modal -->
{#if showElectionModal}
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div class="bg-surface border border-border rounded-lg p-6 w-full max-w-md mx-4">
      <h2 class="text-xl font-bold text-foreground mb-4">Add Election</h2>

      <form
        method="POST"
        action="?/createElection"
        use:enhance={() => {
          isSubmitting = true;
          return async ({ result, update }) => {
            await update();
            isSubmitting = false;
            if (result.type === 'success') {
              showElectionModal = false;
            }
          };
        }}
        class="space-y-4"
      >
        <div>
          <label for="title" class="block text-sm font-medium text-foreground mb-1">
            Question/Title *
          </label>
          <input
            type="text"
            id="title"
            name="title"
            required
            class="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
            placeholder="Approve Budget 2025?"
          />
        </div>

        <div>
          <label for="options" class="block text-sm font-medium text-foreground mb-1">
            Options * (one per line, min 2)
          </label>
          <textarea
            id="options"
            name="options"
            rows="4"
            required
            class="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground font-mono text-sm"
            placeholder="Yes&#10;No&#10;Abstain"
          ></textarea>
        </div>

        <div>
          <label for="deadline" class="block text-sm font-medium text-foreground mb-1">
            Voting Deadline *
          </label>
          <input
            type="datetime-local"
            id="deadline"
            name="deadline"
            required
            min="{tomorrow()}T00:00"
            class="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
          />
        </div>

        <div>
          <label for="required_majority" class="block text-sm font-medium text-foreground mb-1">
            Required Majority
          </label>
          <select
            id="required_majority"
            name="required_majority"
            class="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
          >
            <option value="simple">Simple Majority (&gt;50%)</option>
            <option value="two_thirds">Two-Thirds (&gt;66.67%)</option>
            <option value="ninety_percent">Ninety Percent (&gt;90%)</option>
          </select>
        </div>

        <div class="flex gap-3 pt-2">
          <button
            type="button"
            onclick={() => (showElectionModal = false)}
            class="flex-1 px-4 py-2 border border-border rounded-md text-foreground hover:bg-surface-hover"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="flex-1 px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 disabled:opacity-50"
          >
            {isSubmitting ? 'Creating...' : 'Add Election'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}

<!-- Transaction Verification Modal -->
{#if selectedTx}
  <TxVerificationModal
    isOpen={showTxModal}
    txHash={selectedTx.txHash}
    status={selectedTx.status === 'submitted' ? 'submitted' : selectedTx.status === 'confirmed' ? 'confirmed' : 'pending'}
    electionTitle={selectedTx.electionTitle}
    optionLabel={selectedTx.optionLabel}
    timestamp={selectedTx.timestamp}
    weight={selectedTx.weight}
    isElectionTx={selectedTx.isElectionTx}
    onclose={closeTxModal}
  />
{/if}
