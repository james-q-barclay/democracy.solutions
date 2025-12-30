import type { Actions } from './$types';
import { redirect } from '@sveltejs/kit';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';

export const actions: Actions = {
  default: async ({ cookies, locals }) => {
    // Clear dev session (matches how it was set in login/+page.server.ts)
    cookies.delete('dev_session', { path: '/' });

    // Clear real Supabase session - must match the attributes used when setting
    // See auth/callback/+server.ts for how these are set
    cookies.set('sb-access-token', '', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      maxAge: 0, // Expire immediately
    });
    cookies.set('sb-refresh-token', '', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      maxAge: 0, // Expire immediately
    });

    // Sign out from Supabase (clears server-side session)
    if (locals.supabase) {
      await locals.supabase.auth.signOut();
    }

    // Redirect through Edge Function to clear signicat_auth cookie
    // (cookie is set on api.democracy.solutions, frontend can't clear it)
    throw redirect(303, `${PUBLIC_SUPABASE_URL}/functions/v1/auth-signicat?action=logout`);
  },
};
