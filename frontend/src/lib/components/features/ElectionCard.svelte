<script lang="ts">
  import type { Election } from '$lib/types';
  import Card from '$lib/components/ui/Card.svelte';
  import Button from '$lib/components/ui/Button.svelte';

  interface Props {
    election: Election;
    hasVoted?: boolean;
    showVoteButton?: boolean;
  }

  let { election, hasVoted = false, showVoteButton = true }: Props = $props();

  const deadlineDate = $derived(new Date(election.deadline));
  const isExpired = $derived(new Date() > deadlineDate);
  const isClosed = $derived(election.status === 'closed' || isExpired);

  const formattedDeadline = $derived(
    deadlineDate.toLocaleDateString('sv-SE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );

  const statusBadge = $derived(() => {
    if (hasVoted) return { text: 'Voted', class: 'bg-success' };
    if (isClosed) return { text: 'Closed', class: 'bg-muted-foreground' };
    return { text: 'Active', class: 'bg-primary' };
  });
</script>

<Card variant="outlined" class="hover:border-primary/50 transition-colors">
  <div class="flex flex-col gap-4">
    <!-- Header -->
    <div class="flex items-start justify-between gap-4">
      <h3 class="text-lg font-semibold text-foreground">
        {election.title}
      </h3>
      <span class="px-2 py-1 rounded-full text-xs font-medium text-white {statusBadge().class}">
        {statusBadge().text}
      </span>
    </div>

    <!-- Options preview -->
    <div class="flex flex-wrap gap-2">
      {#each election.options as option}
        <span class="px-2 py-1 bg-muted rounded text-sm text-muted-foreground">
          {option.label}
        </span>
      {/each}
    </div>

    <!-- Footer -->
    <div class="flex items-center justify-between pt-2 border-t border-muted-foreground/10">
      <span class="text-sm text-muted-foreground">
        Deadline: {formattedDeadline}
      </span>

      <div class="flex gap-2">
        <Button href="/results/{election.id}" variant="ghost" size="sm">Results</Button>

        {#if showVoteButton && !hasVoted && !isClosed}
          <Button href="/vote/{election.id}" variant="primary" size="sm">Vote</Button>
        {/if}
      </div>
    </div>
  </div>
</Card>
