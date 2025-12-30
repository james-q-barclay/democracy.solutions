import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createSupabaseServerClient } from '$lib/server/supabase';
import { logError, logInfo } from '$lib/server/error-logger';

export const GET: RequestHandler = async ({ url, cookies }) => {
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const tokenType = url.searchParams.get('type');
  const error = url.searchParams.get('error');
  const errorDescription = url.searchParams.get('error_description');

  // Handle OAuth errors
  if (error) {
    throw redirect(303, `/login?error=${encodeURIComponent(errorDescription || error)}`);
  }

  try {
    const supabase = createSupabaseServerClient();
    let session;

    // Handle magic link token from custom Signicat auth flow
    // KISS: token_hash doesn't require email parameter (per Supabase docs)
    if (tokenHash && tokenType === 'magiclink') {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: 'magiclink',
      });

      if (verifyError) {
        await logError(verifyError.message, {
          code: 'AUTH_MAGIC_LINK_VERIFY',
          endpoint: '/auth/callback',
          method: 'GET',
        });
        throw redirect(303, `/login?error=${encodeURIComponent(verifyError.message)}`);
      }

      session = data?.session;
    }
    // Handle standard OAuth code flow (for future/alternative auth)
    else if (code) {
      const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError) {
        await logError(exchangeError.message, {
          code: 'AUTH_TOKEN_EXCHANGE',
          endpoint: '/auth/callback',
          method: 'GET',
        });
        throw redirect(303, `/login?error=${encodeURIComponent(exchangeError.message)}`);
      }

      session = data.session;
    } else {
      await logError('No authorization code or token received', {
        code: 'AUTH_NO_CODE',
        endpoint: '/auth/callback',
        method: 'GET',
      });
      throw redirect(303, '/login?error=No authorization code');
    }

    if (!session) {
      await logError('No session returned from auth', {
        code: 'AUTH_NO_SESSION',
        endpoint: '/auth/callback',
        method: 'GET',
      });
      throw redirect(303, '/login?error=Authentication failed');
    }

    // Session is now established
    const data = { session };

    // Get user info including BankID claims
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      await logError(userError?.message || 'Failed to get user info', {
        code: 'AUTH_GET_USER',
        endpoint: '/auth/callback',
        method: 'GET',
      });
      throw redirect(303, '/login?error=Failed to get user info');
    }

    // Extract personnummer from user metadata (from Signicat nin claim)
    const userMeta = userData.user.user_metadata || {};
    const personnummer = userMeta.nin || userMeta.national_identity_number;
    const displayName = userMeta.name || userMeta.given_name || 'User';

    await logInfo('BankID auth successful', {
      endpoint: '/auth/callback',
      method: 'GET',
    });

    // Check if member exists, create if not
    if (personnummer) {
      // Hash personnummer for storage
      const encoder = new TextEncoder();
      const data = encoder.encode(personnummer);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const personnummerHash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

      // Upsert member record
      const { error: memberError } = await supabase.from('members').upsert(
        {
          auth_id: userData.user.id,
          personnummer_hash: personnummerHash,
          display_name: displayName,
          role: 'member',
        },
        {
          onConflict: 'auth_id',
        }
      );

      if (memberError) {
        await logError(memberError.message, {
          code: 'AUTH_MEMBER_UPSERT',
          endpoint: '/auth/callback',
          method: 'GET',
          severity: 'warning', // Non-fatal, user is still authenticated
        });
        // Continue anyway - user is authenticated
      }
    }

    // Store session token in cookie for server-side auth
    cookies.set('sb-access-token', data.session.access_token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    cookies.set('sb-refresh-token', data.session.refresh_token, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    // Redirect to home page
    throw redirect(303, '/');
  } catch (err) {
    if (err instanceof Response) {
      throw err; // Re-throw redirects
    }
    await logError(err instanceof Error ? err.message : 'Unknown auth callback error', {
      code: 'AUTH_CALLBACK',
      endpoint: '/auth/callback',
      method: 'GET',
      severity: 'error',
    });
    throw redirect(303, '/login?error=Authentication failed');
  }
};
