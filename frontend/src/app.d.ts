// App-level type declarations for SvelteKit
import type { SupabaseClient, Session } from '@supabase/supabase-js';

// Custom user type that extends Supabase User with our dev user properties
interface AppUser {
  id: string; // Supabase auth user ID (used for Edge Function auth)
  member_id?: string; // Database member.id (used for DB queries)
  email?: string;
  name?: string;
  personnummer_hash?: string;
  role?: 'member' | 'admin';
}

// Custom session type that works with both Supabase and dev sessions
interface AppSession {
  user: AppUser;
  access_token: string;
  expires_at?: number;
}

declare global {
  namespace App {
    interface Locals {
      supabase: SupabaseClient;
      session: AppSession | null;
    }
    interface PageData {
      session: AppSession | null;
    }
    // interface Error {}
    // interface Platform {}
  }
}

export {};
