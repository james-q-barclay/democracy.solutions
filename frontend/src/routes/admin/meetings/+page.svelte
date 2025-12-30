<script lang="ts">
  import type { PageData, ActionData } from './$types';
  import { enhance } from '$app/forms';

  let { data, form }: { data: PageData; form: ActionData } = $props();

  let showCreateModal = $state(false);
  let isSubmitting = $state(false);

  const statusColors: Record<string, string> = {
    draft: 'bg-gray-100 text-gray-800',
    active: 'bg-blue-100 text-blue-800',
    voting: 'bg-green-100 text-green-800',
    closed: 'bg-purple-100 text-purple-800',
  };

  const statusActions: Record<string, { next: string; label: string } | undefined> = {
    draft: { next: 'active', label: 'Activate' },
    active: { next: 'voting', label: 'Start Voting' },
    voting: { next: 'closed', label: 'Close Meeting' },
    closed: undefined,
  };

  function getStatusAction(status: string) {
    return statusActions[status];
  }

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('sv-SE');
  }
</script>

<div class="space-y-6">
  <div class="flex items-center justify-between">
    <h1 class="text-2xl font-bold text-foreground">Meetings</h1>
    <button
      onclick={() => (showCreateModal = true)}
      class="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition-colors"
    >
      + New Meeting
    </button>
  </div>

  {#if form?.error}
    <div class="p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
      {form.error}
    </div>
  {/if}

  {#if form?.success}
    <div class="p-4 bg-green-50 border border-green-200 rounded-md text-green-700">
      Meeting created successfully!
    </div>
  {/if}

  <!-- Meetings Table -->
  <div class="bg-surface border border-border rounded-lg overflow-hidden">
    <table class="w-full">
      <thead class="bg-surface border-b border-border">
        <tr>
          <th class="px-4 py-3 text-left text-sm font-semibold text-foreground">Title</th>
          <th class="px-4 py-3 text-left text-sm font-semibold text-foreground">Date</th>
          <th class="px-4 py-3 text-left text-sm font-semibold text-foreground">Status</th>
          <th class="px-4 py-3 text-right text-sm font-semibold text-foreground">Actions</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-border">
        {#if data.meetings.length === 0}
          <tr>
            <td colspan="4" class="px-4 py-8 text-center text-muted-foreground">
              No meetings yet. Create your first meeting!
            </td>
          </tr>
        {:else}
          {#each data.meetings as meeting}
            <tr class="hover:bg-primary/5">
              <td class="px-4 py-3">
                <a
                  href="/admin/meetings/{meeting.id}"
                  class="font-medium text-foreground hover:text-primary"
                >
                  {meeting.title}
                </a>
                {#if meeting.description}
                  <p class="text-sm text-muted-foreground truncate max-w-xs">{meeting.description}</p>
                {/if}
              </td>
              <td class="px-4 py-3 text-sm text-muted-foreground">
                {formatDate(meeting.scheduled_date)}
              </td>
              <td class="px-4 py-3">
                <span class="px-2 py-1 text-xs rounded-full {statusColors[meeting.status]}">
                  {meeting.status}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <div class="flex items-center justify-end gap-2">
                  <a
                    href="/admin/meetings/{meeting.id}"
                    class="text-sm text-primary hover:underline"
                  >
                    View
                  </a>
                  {#if getStatusAction(meeting.status)}
                    {@const action = getStatusAction(meeting.status)!}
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
                      <input type="hidden" name="meeting_id" value={meeting.id} />
                      <input type="hidden" name="status" value={action.next} />
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        class="text-sm px-2 py-1 bg-primary/10 text-primary rounded hover:bg-primary/20 disabled:opacity-50"
                      >
                        {action.label}
                      </button>
                    </form>
                  {/if}
                </div>
              </td>
            </tr>
          {/each}
        {/if}
      </tbody>
    </table>
  </div>
</div>

<!-- Create Modal -->
{#if showCreateModal}
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
    <div class="bg-surface border border-border rounded-lg p-6 w-full max-w-md mx-4">
      <h2 class="text-xl font-bold text-foreground mb-4">Create New Meeting</h2>

      <form
        method="POST"
        action="?/create"
        use:enhance={() => {
          isSubmitting = true;
          return async ({ result, update }) => {
            await update();
            isSubmitting = false;
            if (result.type === 'success') {
              showCreateModal = false;
            }
          };
        }}
        class="space-y-4"
      >
        <div>
          <label for="title" class="block text-sm font-medium text-foreground mb-1">
            Title *
          </label>
          <input
            type="text"
            id="title"
            name="title"
            required
            class="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder="Annual General Meeting 2025"
          />
        </div>

        <div>
          <label for="description" class="block text-sm font-medium text-foreground mb-1">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows="3"
            class="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-transparent"
            placeholder="Optional description..."
          ></textarea>
        </div>

        <div>
          <label for="scheduled_date" class="block text-sm font-medium text-foreground mb-1">
            Date *
          </label>
          <input
            type="date"
            id="scheduled_date"
            name="scheduled_date"
            required
            class="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        <div class="flex gap-3 pt-2">
          <button
            type="button"
            onclick={() => (showCreateModal = false)}
            class="flex-1 px-4 py-2 border border-border rounded-md text-foreground hover:bg-surface-hover"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            class="flex-1 px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 disabled:opacity-50"
          >
            {isSubmitting ? 'Creating...' : 'Create Meeting'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
