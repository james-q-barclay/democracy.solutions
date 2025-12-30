import type { PageServerLoad } from './$types';
import type { Election, VoteTally } from '$lib/types';
import { error } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { logError } from '$lib/server/error-logger';

export const load: PageServerLoad = async ({ params, locals, url, fetch }) => {
  const { electionId } = params;
  const justVoted = url.searchParams.get('voted') === 'true';
  const txHash = url.searchParams.get('tx');

  // Fetch election details
  const { data: election, error: fetchError } = await locals.supabase
    .from('elections')
    .select('*')
    .eq('id', electionId)
    .single();

  if (fetchError || !election) {
    throw error(404, 'Election not found');
  }

  // Query results from blockchain via Edge Function
  let tallies: VoteTally[] = [];
  let totalVotes = 0;

  try {
    const response = await fetch(`${PUBLIC_SUPABASE_URL}/functions/v1/get-results`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ election_id: electionId }),
    });

    if (response.ok) {
      const result = await response.json();

      // Convert result to VoteTally format
      const options = result.options as Array<{ index: number; label: string; weight: number }>;
      totalVotes = result.totalVotes;

      tallies = options.map((option) => ({
        option_index: option.index,
        label: option.label,
        count: option.weight,
        percentage:
          result.totalWeight > 0 ? Math.round((option.weight / result.totalWeight) * 100) : 0,
      }));

      // Sort by count descending
      tallies.sort((a, b) => b.count - a.count);
    } else {
      await logError(`Failed to fetch results: HTTP ${response.status}`, {
        code: 'RESULTS_FETCH',
        endpoint: '/results/' + electionId,
        method: 'GET',
      });
      // Fallback to empty results
      const options = election.options as Array<{ index: number; label: string }>;
      tallies = options.map((option) => ({
        option_index: option.index,
        label: option.label,
        count: 0,
        percentage: 0,
      }));
    }
  } catch (err) {
    await logError(err instanceof Error ? err.message : 'Unknown error fetching results', {
      code: 'RESULTS_ERROR',
      endpoint: '/results/' + electionId,
      method: 'GET',
    });
    // Fallback to empty results
    const options = election.options as Array<{ index: number; label: string }>;
    tallies = options.map((option) => ({
      option_index: option.index,
      label: option.label,
      count: 0,
      percentage: 0,
    }));
  }

  return {
    election: election as Election,
    tallies,
    totalVotes,
    justVoted,
    txHash,
  };
};
