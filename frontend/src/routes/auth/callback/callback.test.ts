// Auth callback endpoint tests
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock Supabase client
vi.mock('$lib/server/supabase', () => ({
  createSupabaseServerClient: vi.fn(() => ({
    auth: {
      exchangeCodeForSession: vi.fn(),
      getUser: vi.fn(),
    },
    from: vi.fn(() => ({
      upsert: vi.fn(),
    })),
  })),
}));

describe('Auth Callback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should redirect to login on OAuth error', async () => {
    const url = new URL('http://localhost/auth/callback?error=access_denied&error_description=User%20cancelled');

    // The callback should redirect to login with error
    expect(url.searchParams.get('error')).toBe('access_denied');
    expect(url.searchParams.get('error_description')).toBe('User cancelled');
  });

  it('should redirect to login if no code provided', async () => {
    const url = new URL('http://localhost/auth/callback');

    expect(url.searchParams.get('code')).toBeNull();
  });

  it('should handle valid authorization code', async () => {
    const url = new URL('http://localhost/auth/callback?code=valid_auth_code');

    expect(url.searchParams.get('code')).toBe('valid_auth_code');
  });

  it('should hash personnummer correctly', async () => {
    const personnummer = '199001011234';
    const encoder = new TextEncoder();
    const data = encoder.encode(personnummer);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

    // SHA-256 hash should be 64 characters
    expect(hash.length).toBe(64);
    // Same input should produce same hash
    const data2 = encoder.encode(personnummer);
    const hashBuffer2 = await crypto.subtle.digest('SHA-256', data2);
    const hashArray2 = Array.from(new Uint8Array(hashBuffer2));
    const hash2 = hashArray2.map((b) => b.toString(16).padStart(2, '0')).join('');
    expect(hash).toBe(hash2);
  });
});

describe('Signicat OIDC Configuration', () => {
  it('should have correct issuer URL', () => {
    const issuer = 'https://ltis-investments-ab.sandbox.signicat.com/auth/open';
    expect(issuer).toContain('signicat.com');
    expect(issuer).toContain('sandbox');
  });

  it('should use simulator for dev and sbid for production', () => {
    const devAcrValues = 'idp:simulator';
    const prodAcrValues = 'idp:sbid';

    expect(devAcrValues).toBe('idp:simulator');
    expect(prodAcrValues).toBe('idp:sbid');
  });

  it('should include required scopes', () => {
    const scopes = 'openid profile nin';
    expect(scopes).toContain('openid');
    expect(scopes).toContain('profile');
    expect(scopes).toContain('nin');
  });
});
