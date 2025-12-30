import type { Handle } from '@sveltejs/kit';
import { createSupabaseServerClient } from '$lib/server/supabase';
import { dev } from '$app/environment';

interface DevSession {
  user: {
    id: string;
    email: string;
    name: string;
    personnummer_hash: string;
    role: 'member' | 'admin';
  };
  access_token: string;
  expires_at: number;
}

export const handle: Handle = async ({ event, resolve }) => {
  // Create Supabase client for this request
  event.locals.supabase = createSupabaseServerClient();

  // Check for dev session first (dev mode bypass)
  const devSessionCookie = event.cookies.get('dev_session');
  if (devSessionCookie && dev) {
    try {
      const devSession: DevSession = JSON.parse(devSessionCookie);

      // Check if session is still valid
      if (devSession.expires_at > Date.now()) {
        event.locals.session = {
          user: devSession.user,
          access_token: devSession.access_token,
          expires_at: devSession.expires_at,
        };
      } else {
        // Session expired, clear it
        event.cookies.delete('dev_session', { path: '/' });
        event.locals.session = null;
      }
    } catch {
      // Invalid session cookie
      event.cookies.delete('dev_session', { path: '/' });
      event.locals.session = null;
    }
  } else {
    // Check for real Supabase session (from BankID/Signicat)
    const accessToken = event.cookies.get('sb-access-token');
    if (accessToken) {
      try {
        event.locals.supabase = createSupabaseServerClient(accessToken);
        const { data: { user }, error } = await event.locals.supabase.auth.getUser();

        if (user && !error) {
          // Get member info from database
          const { data: member } = await event.locals.supabase
            .from('members')
            .select('id, display_name, role, personnummer_hash')
            .eq('auth_id', user.id)
            .single();

          event.locals.session = {
            user: {
              id: user.id, // Keep as Supabase auth user ID for Edge Function auth
              member_id: member?.id, // Database member.id for DB queries
              email: user.email || '',
              name: member?.display_name || user.user_metadata?.name || 'User',
              personnummer_hash: member?.personnummer_hash || '',
              role: (member?.role as 'member' | 'admin') || 'member',
            },
            access_token: accessToken,
            expires_at: Date.now() + 3600000, // 1 hour
          };
        } else {
          // Invalid token, clear cookies
          event.cookies.delete('sb-access-token', { path: '/' });
          event.cookies.delete('sb-refresh-token', { path: '/' });
          event.locals.session = null;
        }
      } catch {
        event.locals.session = null;
      }
    } else {
      event.locals.session = null;
    }
  }

  return resolve(event);
};
