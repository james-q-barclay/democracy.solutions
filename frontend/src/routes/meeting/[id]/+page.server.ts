// Member meeting view - Shows all elections for voting
import type { PageServerLoad, Actions } from './$types';
import { error, fail, redirect } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';

export const load: PageServerLoad = async ({ params, locals }) => {
  const session = locals.session;

  // Require authentication
  if (!session) {
    throw redirect(303, `/login?redirect=/meeting/${params.id}`);
  }

  const supabase = locals.supabase;

  // Get meeting
  const { data: meeting, error: meetingError } = await supabase
    .from('meetings')
    .select(`
      id,
      title,
      description,
      scheduled_date,
      status,
      organization_id,
      organizations (
        id,
        name
      )
    `)
    .eq('id', params.id)
    .single();

  if (meetingError || !meeting) {
    throw error(404, 'Meeting not found');
  }

  // Check if meeting is open for voting
  if (meeting.status !== 'active' && meeting.status !== 'voting') {
    throw error(403, 'This meeting is not open for voting');
  }

  // Get member ID from session (already populated in hooks.server.ts)
  const memberId = session.user.member_id;

  if (!memberId) {
    throw error(403, 'You are not a member');
  }

  // Get elections for this meeting
  const { data: elections } = await supabase
    .from('elections')
    .select('id, title, options, deadline, status, required_majority')
    .eq('meeting_id', params.id)
    .eq('status', 'active')
    .order('created_at', { ascending: true });

  // Get user's votes for each election
  const { data: userVotes } = await supabase
    .from('pending_votes')
    .select('election_id, option_index, status')
    .eq('member_id', memberId)
    .in(
      'election_id',
      (elections || []).map((e) => e.id)
    );

  // Map elections with user's vote status
  const electionsWithVotes = (elections || []).map((election) => {
    const userVote = userVotes?.find((v) => v.election_id === election.id);
    return {
      ...election,
      userVote: userVote
        ? {
            option_index: userVote.option_index,
            status: userVote.status,
          }
        : null,
    };
  });

  return {
    meeting,
    elections: electionsWithVotes,
    user: session.user,
  };
};

export const actions: Actions = {
  vote: async ({ request, params, locals }) => {
    const session = locals.session;
    if (!session) {
      return fail(401, { error: 'Unauthorized' });
    }

    const formData = await request.formData();
    const election_id = formData.get('election_id') as string;
    const option_index = parseInt(formData.get('option_index') as string, 10);

    if (!election_id || isNaN(option_index)) {
      return fail(400, { error: 'Invalid vote data' });
    }

    // Call submit-vote Edge Function
    const response = await fetch(`${PUBLIC_SUPABASE_URL}/functions/v1/submit-vote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        election_id,
        option_index,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return fail(response.status, {
        error: result.error || 'Failed to submit vote',
        election_id,
      });
    }

    return {
      success: true,
      election_id,
      vote_id: result.vote_id,
    };
  },
};
