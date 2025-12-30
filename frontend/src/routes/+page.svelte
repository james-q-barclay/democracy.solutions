<script lang="ts">
  import type { PageData } from './$types';
  import Button from '$lib/components/ui/Button.svelte';
  import ElectionCard from '$lib/components/features/ElectionCard.svelte';
  import { handleError, ErrorCodes } from '$lib/utils/error-handler';

  let { data }: { data: PageData } = $props();

  const isLoggedIn = $derived(data.session !== null);
  const meetings = $derived(data.meetings ?? []);
  const elections = $derived(data.elections ?? []);
  const hasMeetings = $derived(meetings.length > 0);
  const hasElections = $derived(elections.length > 0);
  const loadError = $derived(data.error);

  function getOrgName(orgs: unknown): string {
    if (!orgs) return '';
    if (Array.isArray(orgs) && orgs.length > 0) return orgs[0].name;
    if (typeof orgs === 'object' && 'name' in orgs) return (orgs as { name: string }).name;
    return '';
  }

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('sv-SE');
  }

  // Error is shown in the UI below - no toast needed
</script>

<svelte:head>
  <title>Democracy Solutions - Blockchain Voting</title>
</svelte:head>

<div class="max-w-4xl mx-auto">
  <!-- Hero Section -->
  <section class="text-center py-12">
    <h1 class="text-4xl font-bold text-primary mb-4">Democracy Solutions</h1>
    <p class="text-xl text-muted-foreground mb-8">
      Secure blockchain voting for Swedish associations
    </p>

    {#if isLoggedIn}
      <p class="text-lg mb-6">Welcome back! View active elections below.</p>
    {:else}
      <div class="flex gap-4 justify-center">
        <Button href="/login" variant="primary">Login with BankID</Button>
      </div>
    {/if}
  </section>

  <!-- Meetings Section (AGM) -->
  {#if hasMeetings}
    <section class="py-8">
      <h2 class="text-2xl font-semibold mb-6">Active Meetings</h2>

      <div class="grid gap-4">
        {#each meetings as meeting (meeting.id)}
          <a
            href="/meeting/{meeting.id}"
            class="block bg-surface border border-border rounded-lg p-6 hover:border-primary transition-colors"
          >
            <div class="flex items-start justify-between">
              <div>
                <h3 class="text-lg font-semibold text-foreground">{meeting.title}</h3>
                <p class="text-muted text-sm">
                  {getOrgName((meeting as unknown as Record<string, unknown>).organizations)} • {formatDate(meeting.scheduled_date)}
                </p>
                {#if meeting.description}
                  <p class="text-foreground mt-2">{meeting.description}</p>
                {/if}
              </div>
              <span
                class="px-3 py-1 text-sm rounded-full {meeting.status === 'voting'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-blue-100 text-blue-800'}"
              >
                {meeting.status === 'voting' ? 'Vote Now' : 'Active'}
              </span>
            </div>
            {#if isLoggedIn}
              <p class="text-primary text-sm mt-4">Click to view elections &rarr;</p>
            {/if}
          </a>
        {/each}
      </div>
    </section>
  {/if}

  <!-- Standalone Elections Section -->
  <section class="py-8">
    <h2 class="text-2xl font-semibold mb-6">
      {hasMeetings ? 'Standalone Elections' : 'Active Elections'}
    </h2>

    {#if loadError}
      <div class="bg-error/20 text-error rounded-lg p-6 text-center">
        <p class="font-medium">Failed to load elections</p>
        <p class="text-sm mt-1">Please try refreshing the page.</p>
      </div>
    {:else if hasElections}
      <div class="grid gap-4">
        {#each elections as election (election.id)}
          <ElectionCard {election} showVoteButton={isLoggedIn} />
        {/each}
      </div>
    {:else}
      <div class="bg-muted rounded-lg p-8 text-center">
        <p class="text-muted-foreground">
          {#if isLoggedIn}
            {hasMeetings ? 'No standalone elections at the moment.' : 'No active elections at the moment. Check back later!'}
          {:else}
            Login with BankID to participate in elections.
          {/if}
        </p>
      </div>
    {/if}
  </section>
</div>
