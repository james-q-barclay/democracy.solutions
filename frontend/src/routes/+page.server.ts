import type { PageServerLoad } from './$types';
import type { Election, Meeting } from '$lib/types';
import { logError } from '$lib/server/error-logger';

export const load: PageServerLoad = async ({ parent, locals }) => {
  const { session } = await parent();

  // Fetch active meetings (voting open)
  const { data: meetings, error: meetingsError } = await locals.supabase
    .from('meetings')
    .select(`
      id,
      title,
      description,
      scheduled_date,
      status,
      organizations (
        id,
        name
      )
    `)
    .in('status', ['active', 'voting'])
    .order('scheduled_date', { ascending: true });

  if (meetingsError) {
    await logError(meetingsError.message, {
      code: 'MTG_FETCH',
      endpoint: '/',
      method: 'GET',
    });
  }

  // Fetch active elections (standalone, not in meetings)
  const { data: elections, error: electionsError } = await locals.supabase
    .from('elections')
    .select('*')
    .eq('status', 'active')
    .is('meeting_id', null)
    .order('deadline', { ascending: true });

  if (electionsError) {
    await logError(electionsError.message, {
      code: 'ELEC_FETCH',
      endpoint: '/',
      method: 'GET',
    });
    return {
      session,
      meetings: [] as Meeting[],
      elections: [] as Election[],
      error: 'Failed to load elections',
    };
  }

  return {
    session,
    meetings: (meetings ?? []) as Meeting[],
    elections: (elections ?? []) as Election[],
  };
};
