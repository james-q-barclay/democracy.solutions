import type { PageServerLoad, Actions } from './$types';
import type { Election } from '$lib/types';
import { error, fail, redirect, isRedirect } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';

export const load: PageServerLoad = async ({ params, locals }) => {
  const { electionId } = params;

  // Fetch election details
  const { data: election, error: fetchError } = await locals.supabase
    .from('elections')
    .select('*')
    .eq('id', electionId)
    .single();

  if (fetchError || !election) {
    throw error(404, 'Election not found');
  }

  // Check if election is still active
  const deadline = new Date(election.deadline);
  const isExpired = new Date() > deadline;
  const isClosed = election.status === 'closed' || isExpired;

  return {
    election: election as Election,
    isClosed,
  };
};

export const actions: Actions = {
  vote: async ({ request, params, locals, fetch }) => {
    const { electionId } = params;
    const formData = await request.formData();
    const optionIndex = formData.get('option_index');

    // Validate input
    if (optionIndex === null || optionIndex === '') {
      return fail(400, {
        error: 'Please select an option',
        code: 'NO_SELECTION',
      });
    }

    const optionIndexNum = parseInt(optionIndex.toString(), 10);
    if (isNaN(optionIndexNum) || optionIndexNum < 0) {
      return fail(400, {
        error: 'Invalid option selected',
        code: 'INVALID_OPTION',
      });
    }

    // Require authentication for voting
    if (!locals.session?.access_token) {
      return fail(401, {
        error: 'You must be logged in to vote',
        code: 'UNAUTHORIZED',
      });
    }

    try {
      const response = await fetch(`${PUBLIC_SUPABASE_URL}/functions/v1/submit-vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${locals.session.access_token}`,
        },
        body: JSON.stringify({
          election_id: electionId,
          option_index: optionIndexNum,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        return fail(response.status, {
          error: result.error ?? 'Failed to submit vote',
          code: result.code ?? 'VOTE_FAILED',
        });
      }

      // Success - redirect to results with success message
      throw redirect(303, `/results/${electionId}?voted=true&tx=${result.tx_hash}`);
    } catch (err) {
      // Handle redirect (it throws)
      if (isRedirect(err)) {
        throw err;
      }

      return fail(500, {
        error: 'Failed to connect to voting service',
        code: 'CONNECTION_ERROR',
      });
    }
  },
};
