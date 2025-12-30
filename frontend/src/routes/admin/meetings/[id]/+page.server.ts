// Admin meeting detail - Load meeting with elections
import type { PageServerLoad, Actions } from './$types';
import { error, fail } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';

export const load: PageServerLoad = async ({ params, locals }) => {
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
      created_at,
      closed_at,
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

  // Get elections for this meeting
  const { data: elections } = await supabase
    .from('elections')
    .select('id, title, options, deadline, status, required_majority, tx_hash, created_at')
    .eq('meeting_id', params.id)
    .order('created_at', { ascending: true });

  // Get vote counts per option for each election, including tx_hashes for verification
  const electionStats = [];
  for (const election of elections || []) {
    // Get all votes for this election with tx_hash for blockchain verification
    const { data: votes } = await supabase
      .from('pending_votes')
      .select('id, option_index, weight, tx_hash, status, created_at')
      .eq('election_id', election.id)
      .order('created_at', { ascending: false });

    // Count votes per option
    const voteCounts: Record<number, number> = {};
    for (const vote of votes || []) {
      voteCounts[vote.option_index] = (voteCounts[vote.option_index] || 0) + 1;
    }

    // Map options with vote counts
    const optionsWithVotes = election.options.map((opt: { index: number; label: string }) => ({
      ...opt,
      votes: voteCounts[opt.index] || 0,
    }));

    // Get recent votes with tx_hashes (limit to 5 for display)
    const recentVotes = (votes || [])
      .filter((v) => v.tx_hash)
      .slice(0, 5)
      .map((v) => ({
        id: v.id,
        option_index: v.option_index,
        weight: v.weight,
        tx_hash: v.tx_hash,
        status: v.status,
        created_at: v.created_at,
      }));

    electionStats.push({
      ...election,
      options: optionsWithVotes,
      vote_count: votes?.length || 0,
      recent_votes: recentVotes,
      tx_hash: election.tx_hash,
    });
  }

  return {
    meeting,
    elections: electionStats,
  };
};

export const actions: Actions = {
  createElection: async ({ request, params, locals }) => {
    const session = locals.session;
    if (!session || session.user.role !== 'admin') {
      return fail(403, { error: 'Unauthorized' });
    }

    const formData = await request.formData();
    const title = formData.get('title') as string;
    const optionsRaw = formData.get('options') as string;
    const deadline = formData.get('deadline') as string;
    const required_majority = formData.get('required_majority') as string;

    if (!title || !optionsRaw || !deadline) {
      return fail(400, { error: 'Title, options, and deadline are required' });
    }

    // Parse options (one per line)
    const optionLabels = optionsRaw
      .split('\n')
      .map((o) => o.trim())
      .filter((o) => o.length > 0);

    if (optionLabels.length < 2) {
      return fail(400, { error: 'At least 2 options are required' });
    }

    const options = optionLabels.map((label, index) => ({ index, label }));

    // Call Edge Function
    const response = await fetch(`${PUBLIC_SUPABASE_URL}/functions/v1/create-election`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        meeting_id: params.id,
        title,
        options,
        deadline,
        required_majority: required_majority || 'simple',
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return fail(response.status, { error: result.error || 'Failed to create election' });
    }

    return { success: true, election: result.election };
  },

  updateStatus: async ({ request, params, locals }) => {
    const session = locals.session;
    if (!session || session.user.role !== 'admin') {
      return fail(403, { error: 'Unauthorized' });
    }

    const formData = await request.formData();
    const status = formData.get('status') as string;

    if (!status) {
      return fail(400, { error: 'Status is required' });
    }

    // Call Edge Function
    const response = await fetch(`${PUBLIC_SUPABASE_URL}/functions/v1/update-meeting-status`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        meeting_id: params.id,
        status,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return fail(response.status, { error: result.error || 'Failed to update status' });
    }

    return { success: true };
  },
};
