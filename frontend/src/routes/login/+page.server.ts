import type { PageServerLoad, Actions } from './$types';
import { redirect, fail } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { SESSION_EXPIRY_MS, SESSION_EXPIRY_SECONDS } from '$lib/constants';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';

// Dev mode test user
const DEV_USER = {
  id: 'dev-user-001',
  email: 'test@democracy.solutions',
  name: 'Test User',
  personnummer_hash: 'dev_hash_1234567890',
  role: 'member' as const,
};

// Edge Function URL for custom Signicat auth
const AUTH_SIGNICAT_URL = `${PUBLIC_SUPABASE_URL}/functions/v1/auth-signicat`;

export const load: PageServerLoad = async ({ locals }) => {
  // If already logged in, redirect to home
  if (locals.session) {
    throw redirect(303, '/');
  }

  return {
    isDev: dev,
  };
};

export const actions: Actions = {
  login: async ({ request, cookies, url }) => {
    const formData = await request.formData();
    const method = formData.get('method');

    if (method === 'dev' && dev) {
      // Dev mode: Create fake session
      const session = {
        user: DEV_USER,
        access_token: 'dev-token-' + Date.now(),
        expires_at: Date.now() + SESSION_EXPIRY_MS,
      };

      // Store session in cookie
      cookies.set('dev_session', JSON.stringify(session), {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: !dev,
        maxAge: SESSION_EXPIRY_SECONDS,
      });

      throw redirect(303, '/');
    }

    if (method === 'bankid' || method === 'simulator') {
      // Redirect to our custom Signicat auth Edge Function
      // This handles the OAuth2 + PKCE flow with Signicat BankID
      const authUrl = new URL(AUTH_SIGNICAT_URL);
      authUrl.searchParams.set('action', 'login');

      // Use simulator if explicitly selected or in dev mode
      if (method === 'simulator' || dev) {
        authUrl.searchParams.set('dev', 'true');
      }

      throw redirect(303, authUrl.toString());
    }

    return fail(400, {
      error: 'Invalid login method',
    });
  },
};
