// Auth store using Svelte 5 runes
import type { User, Session } from '@supabase/supabase-js';

class AuthStore {
  user = $state<User | null>(null);
  session = $state<Session | null>(null);
  isLoading = $state(true);

  isAuthenticated = $derived(this.user !== null);
  isAdmin = $derived(this.user?.user_metadata?.role === 'admin');

  setSession(session: Session | null) {
    this.session = session;
    this.user = session?.user ?? null;
    this.isLoading = false;
  }

  clear() {
    this.session = null;
    this.user = null;
    this.isLoading = false;
  }
}

export const auth = new AuthStore();
