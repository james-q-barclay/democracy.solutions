// Auth store tests
import { describe, it, expect, beforeEach } from 'vitest';
import { auth } from './auth.svelte';

describe('AuthStore', () => {
  beforeEach(() => {
    auth.clear();
  });

  it('starts with null user and session', () => {
    expect(auth.user).toBeNull();
    expect(auth.session).toBeNull();
  });

  it('isLoading is false after clear', () => {
    expect(auth.isLoading).toBe(false);
  });

  it('setSession updates user and session', () => {
    const mockSession = {
      access_token: 'test-token',
      refresh_token: 'test-refresh',
      expires_in: 3600,
      token_type: 'bearer',
      user: {
        id: 'test-user-id',
        email: 'test@example.com',
        aud: 'authenticated',
        created_at: '2024-01-01',
        app_metadata: {},
        user_metadata: {},
      },
    };

    auth.setSession(mockSession as any);

    expect(auth.session).toStrictEqual(mockSession);
    expect(auth.user?.id).toBe('test-user-id');
    expect(auth.user?.email).toBe('test@example.com');
    expect(auth.isLoading).toBe(false);
  });

  it('setSession with null clears user', () => {
    // First set a session
    auth.setSession({
      user: { id: 'test', email: 'test@example.com' },
    } as any);

    // Then clear it
    auth.setSession(null);

    expect(auth.user).toBeNull();
    expect(auth.session).toBeNull();
  });

  it('clear resets all state', () => {
    auth.setSession({
      user: { id: 'test', email: 'test@example.com' },
    } as any);

    auth.clear();

    expect(auth.user).toBeNull();
    expect(auth.session).toBeNull();
    expect(auth.isLoading).toBe(false);
  });

  it('isAuthenticated is true when user exists', () => {
    auth.setSession({
      user: { id: 'test', email: 'test@example.com' },
    } as any);

    expect(auth.isAuthenticated).toBe(true);
  });

  it('isAuthenticated is false when user is null', () => {
    auth.clear();
    expect(auth.isAuthenticated).toBe(false);
  });

  it('isAdmin is true when user has admin role', () => {
    auth.setSession({
      user: {
        id: 'test',
        email: 'admin@example.com',
        user_metadata: { role: 'admin' },
      },
    } as any);

    expect(auth.isAdmin).toBe(true);
  });

  it('isAdmin is false when user has no admin role', () => {
    auth.setSession({
      user: {
        id: 'test',
        email: 'user@example.com',
        user_metadata: { role: 'member' },
      },
    } as any);

    expect(auth.isAdmin).toBe(false);
  });
});
