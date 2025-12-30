// Admin meetings list - Load all meetings
import type { PageServerLoad, Actions } from './$types';
import { fail } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { logError } from '$lib/server/error-logger';

export const load: PageServerLoad = async ({ locals }) => {
  const supabase = locals.supabase;

  const { data: meetings, error } = await supabase
    .from('meetings')
    .select(`
      id,
      title,
      description,
      scheduled_date,
      status,
      created_at,
      closed_at,
      organization_id,
      organizations (
        id,
        name
      )
    `)
    .order('scheduled_date', { ascending: false });

  if (error) {
    await logError(error.message, {
      code: 'MTG_FETCH',
      endpoint: '/admin/meetings',
      method: 'GET',
    });
    return { meetings: [] };
  }

  return { meetings: meetings || [] };
};

export const actions: Actions = {
  create: async ({ request, locals }) => {
    const session = locals.session;
    if (!session || session.user.role !== 'admin') {
      return fail(403, { error: 'Unauthorized' });
    }

    const formData = await request.formData();
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const scheduled_date = formData.get('scheduled_date') as string;

    if (!title || !scheduled_date) {
      return fail(400, { error: 'Title and date are required' });
    }

    // Call Edge Function
    const response = await fetch(`${PUBLIC_SUPABASE_URL}/functions/v1/create-meeting`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        title,
        description: description || undefined,
        scheduled_date,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return fail(response.status, { error: result.error || 'Failed to create meeting' });
    }

    return { success: true, meeting: result.meeting };
  },

  updateStatus: async ({ request, locals }) => {
    const session = locals.session;
    if (!session || session.user.role !== 'admin') {
      return fail(403, { error: 'Unauthorized' });
    }

    const formData = await request.formData();
    const meeting_id = formData.get('meeting_id') as string;
    const status = formData.get('status') as string;

    if (!meeting_id || !status) {
      return fail(400, { error: 'Meeting ID and status are required' });
    }

    // Call Edge Function
    const response = await fetch(`${PUBLIC_SUPABASE_URL}/functions/v1/update-meeting-status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ meeting_id, status }),
    });

    const result = await response.json();

    if (!response.ok) {
      return fail(response.status, { error: result.error || 'Failed to update status' });
    }

    return { success: true };
  },
};
