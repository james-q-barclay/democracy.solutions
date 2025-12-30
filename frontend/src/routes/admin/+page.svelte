<script lang="ts">
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();

  const statusColors: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-800',
    active: 'bg-blue-100 text-blue-800',
    voting: 'bg-green-100 text-green-800',
    closed: 'bg-purple-100 text-purple-800',
  };
</script>

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h1 class="text-2xl font-bold text-foreground">Dashboard</h1>
    <a
      href="/admin/meetings"
      class="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition-colors"
    >
      + New Meeting
    </a>
  </div>

  <!-- Stats Grid -->
  <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
    <div class="bg-surface border border-border rounded-lg p-4">
      <p class="text-sm text-muted-foreground">Total Meetings</p>
      <p class="text-3xl font-bold text-foreground">{data.meetingStats.total}</p>
    </div>
    <div class="bg-surface border border-border rounded-lg p-4">
      <p class="text-sm text-muted-foreground">Active Voting</p>
      <p class="text-3xl font-bold text-green-600">{data.meetingStats.voting}</p>
    </div>
    <div class="bg-surface border border-border rounded-lg p-4">
      <p class="text-sm text-muted-foreground">Total Members</p>
      <p class="text-3xl font-bold text-foreground">{data.memberCount}</p>
    </div>
    <div class="bg-surface border border-border rounded-lg p-4">
      <p class="text-sm text-muted-foreground">Pending Votes</p>
      <p class="text-3xl font-bold text-orange-600">{data.pendingVotes}</p>
    </div>
  </div>

  <!-- Meeting Status Breakdown -->
  <div class="bg-surface border border-border rounded-lg p-4">
    <h2 class="text-lg font-semibold text-foreground mb-4">Meeting Status</h2>
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="text-center p-3 bg-gray-50 rounded-md">
        <p class="text-2xl font-bold text-gray-600">{data.meetingStats.draft}</p>
        <p class="text-sm text-gray-600">Draft</p>
      </div>
      <div class="text-center p-3 bg-blue-50 rounded-md">
        <p class="text-2xl font-bold text-blue-600">{data.meetingStats.active}</p>
        <p class="text-sm text-blue-600">Active</p>
      </div>
      <div class="text-center p-3 bg-green-50 rounded-md">
        <p class="text-2xl font-bold text-green-600">{data.meetingStats.voting}</p>
        <p class="text-sm text-green-600">Voting</p>
      </div>
      <div class="text-center p-3 bg-purple-50 rounded-md">
        <p class="text-2xl font-bold text-purple-600">{data.meetingStats.closed}</p>
        <p class="text-sm text-purple-600">Closed</p>
      </div>
    </div>
  </div>

  <!-- Recent Meetings -->
  <div class="bg-surface border border-border rounded-lg p-4">
    <div class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-semibold text-foreground">Recent Meetings</h2>
      <a href="/admin/meetings" class="text-primary text-sm hover:underline">View all</a>
    </div>

    {#if data.recentMeetings.length === 0}
      <p class="text-muted-foreground text-center py-8">No meetings yet. Create your first meeting!</p>
    {:else}
      <div class="space-y-2">
        {#each data.recentMeetings as meeting}
          <a
            href="/admin/meetings/{meeting.id}"
            class="flex items-center justify-between p-3 bg-background rounded-md hover:bg-primary/5 transition-colors"
          >
            <div>
              <p class="font-medium text-foreground">{meeting.title}</p>
              <p class="text-sm text-muted-foreground">
                {new Date(meeting.scheduled_date).toLocaleDateString('sv-SE')}
              </p>
            </div>
            <span class="px-2 py-1 text-xs rounded-full {statusColors[meeting.status]}">
              {meeting.status}
            </span>
          </a>
        {/each}
      </div>
    {/if}
  </div>
</div>
