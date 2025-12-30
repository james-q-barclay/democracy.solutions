// Democracy Solutions - Signicat BankID OAuth2 + PKCE Edge Function
// Custom OIDC flow since Supabase doesn't support generic OIDC providers
//
// Flow:
// 1. /auth-signicat?action=login  → Generate PKCE, redirect to Signicat
// 2. Signicat authenticates user with BankID
// 3. /auth-signicat?action=callback&code=xxx → Exchange code, create session
//
// Environment Variables Required:
// - SIGNICAT_CLIENT_ID
// - SIGNICAT_CLIENT_SECRET
// - SIGNICAT_ISSUER_URL (optional, defaults to sandbox)
// - SUPABASE_URL
// - SUPABASE_SERVICE_ROLE_KEY

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Signicat configuration
const SIGNICAT_ISSUER = Deno.env.get("SIGNICAT_ISSUER_URL") ||
  "https://ltis-investments-ab.sandbox.signicat.com/auth/open";
const SIGNICAT_CLIENT_ID = Deno.env.get("SIGNICAT_CLIENT_ID") ||
  "sandbox-magnificent-comb-133";
const SIGNICAT_CLIENT_SECRET = Deno.env.get("SIGNICAT_CLIENT_SECRET") || "";

// OIDC endpoints (from discovery)
const AUTH_ENDPOINT = `${SIGNICAT_ISSUER}/connect/authorize`;
const TOKEN_ENDPOINT = `${SIGNICAT_ISSUER}/connect/token`;
const USERINFO_ENDPOINT = `${SIGNICAT_ISSUER}/connect/userinfo`;

// Determine environment and URLs
const FRONTEND_URL = Deno.env.get("FRONTEND_URL") || "http://localhost:5173";

// CORS headers
const corsHeaders = {
  "Access-Control-Allow-Origin": FRONTEND_URL,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Credentials": "true",
};

// PKCE helper functions
async function generatePKCE(): Promise<{ verifier: string; challenge: string }> {
  // Generate random verifier (43-128 chars)
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  const verifier = base64UrlEncode(array);

  // Create SHA-256 hash of verifier
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const hash = await crypto.subtle.digest("SHA-256", data);
  const challenge = base64UrlEncode(new Uint8Array(hash));

  return { verifier, challenge };
}

function base64UrlEncode(buffer: Uint8Array): string {
  const base64 = btoa(String.fromCharCode(...buffer));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Generate random state for CSRF protection
function generateState(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return base64UrlEncode(array);
}

Deno.serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const url = new URL(req.url);
  const action = url.searchParams.get("action");

  try {
    if (action === "login") {
      return await handleLogin(url);
    } else if (action === "callback") {
      return await handleCallback(url, req);
    } else if (action === "logout") {
      // Clear the signicat_auth cookie and redirect to frontend
      return new Response(null, {
        status: 302,
        headers: {
          ...corsHeaders,
          "Location": `${FRONTEND_URL}/`,
          "Set-Cookie": "signicat_auth=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
        },
      });
    } else {
      return new Response(
        JSON.stringify({ error: "Invalid action. Use ?action=login, ?action=callback, or ?action=logout" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
  } catch (error) {
    console.error("[auth-signicat] Error:", error);
    return new Response(
      JSON.stringify({ error: "Authentication failed" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

async function handleLogin(url: URL): Promise<Response> {
  // Generate PKCE pair
  const pkce = await generatePKCE();
  const state = generateState();

  // Get optional parameters
  const useDev = url.searchParams.get("dev") === "true";

  // Build callback URL (use public Supabase URL, not internal Docker URL)
  const supabaseUrl = Deno.env.get("PUBLIC_SUPABASE_URL") || "http://127.0.0.1:54321";
  const callbackUrl = new URL(`${supabaseUrl}/functions/v1/auth-signicat`);
  callbackUrl.searchParams.set("action", "callback");

  // Build Signicat authorization URL
  const authUrl = new URL(AUTH_ENDPOINT);
  authUrl.searchParams.set("client_id", SIGNICAT_CLIENT_ID);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid profile nin"); // nin = Swedish personal number
  authUrl.searchParams.set("redirect_uri", callbackUrl.toString());
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", pkce.challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  // Use simulator if dev param passed, otherwise real BankID
  if (useDev) {
    authUrl.searchParams.set("acr_values", "idp:simulator");
  } else {
    authUrl.searchParams.set("acr_values", "idp:sbid"); // Swedish BankID
  }

  // Store PKCE verifier and state in a secure cookie
  const cookieData = JSON.stringify({
    verifier: pkce.verifier,
    state: state,
    redirect_uri: callbackUrl.toString(),
  });

  // Redirect to Signicat
  return new Response(null, {
    status: 302,
    headers: {
      ...corsHeaders,
      "Location": authUrl.toString(),
      "Set-Cookie": `signicat_auth=${encodeURIComponent(cookieData)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`,
    },
  });
}

async function handleCallback(url: URL, req: Request): Promise<Response> {
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const errorDescription = url.searchParams.get("error_description");

  // Handle OAuth errors
  if (error) {
    console.error("[auth-signicat] OAuth error:", error, errorDescription);
    return redirectToFrontend(`/login?error=${encodeURIComponent(errorDescription || error)}`);
  }

  if (!code || !state) {
    return redirectToFrontend("/login?error=missing_code_or_state");
  }

  // Get PKCE verifier from cookie
  const cookieHeader = req.headers.get("cookie") || "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((c) => {
      const [key, ...val] = c.trim().split("=");
      return [key, val.join("=")];
    })
  );

  let codeVerifier = "";
  if (cookies.signicat_auth) {
    try {
      const authData = JSON.parse(decodeURIComponent(cookies.signicat_auth));
      codeVerifier = authData.verifier || "";
      // Verify state matches (CSRF protection)
      if (authData.state !== state) {
        console.error("[auth-signicat] State mismatch - possible CSRF");
        return redirectToFrontend("/login?error=state_mismatch");
      }
    } catch (_e) {
      // Cookie parsing failed - continue without PKCE verifier
    }
  }

  // Exchange authorization code for tokens
  const tokenParams: Record<string, string> = {
    grant_type: "authorization_code",
    code: code,
    redirect_uri: `${Deno.env.get("PUBLIC_SUPABASE_URL") || "http://127.0.0.1:54321"}/functions/v1/auth-signicat?action=callback`,
  };

  // Add PKCE verifier if available
  if (codeVerifier) {
    tokenParams.code_verifier = codeVerifier;
  }

  const tokenResponse = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Authorization": `Basic ${btoa(`${SIGNICAT_CLIENT_ID}:${SIGNICAT_CLIENT_SECRET}`)}`,
    },
    body: new URLSearchParams(tokenParams),
  });

  if (!tokenResponse.ok) {
    const errorText = await tokenResponse.text();
    console.error("[auth-signicat] Token exchange failed:", errorText);
    return redirectToFrontend("/login?error=token_exchange_failed");
  }

  const tokens = await tokenResponse.json();

  // Get user info from Signicat
  const userInfoResponse = await fetch(USERINFO_ENDPOINT, {
    headers: {
      "Authorization": `Bearer ${tokens.access_token}`,
    },
  });

  if (!userInfoResponse.ok) {
    console.error("[auth-signicat] UserInfo fetch failed");
    return redirectToFrontend("/login?error=userinfo_failed");
  }

  const userInfo = await userInfoResponse.json();

  // Create or update user in Supabase
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  // Hash the personnummer (nin) for privacy
  const personnummer = userInfo.nin || userInfo.sub; // fallback to sub if no nin
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    encoder.encode(personnummer)
  );
  const personnummerHash = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  // Check if member exists
  const { data: existingMember } = await supabase
    .from("members")
    .select("id, auth_id")
    .eq("personnummer_hash", personnummerHash)
    .single();

  let userId: string;
  let isNewUser = false;

  if (existingMember?.auth_id) {
    // Existing user with auth linked
    userId = existingMember.auth_id;
  } else {
    // Create new auth user or link existing member
    const email = `${personnummerHash.substring(0, 8)}@bankid.democracy.solutions`;

    // Try to create user in Supabase Auth
    const { data: authUser, error: createError } = await supabase.auth.admin.createUser({
      email: email,
      email_confirm: true,
      user_metadata: {
        provider: "signicat",
        name: userInfo.name || "BankID User",
        personnummer_hash: personnummerHash,
      },
    });

    if (createError && !createError.message.includes("already been registered")) {
      console.error("[auth-signicat] User creation failed:", createError.message);
      return redirectToFrontend("/login?error=user_creation_failed");
    }

    userId = authUser?.user?.id || "";
    isNewUser = true;

    // Default organization ID (from migration)
    const DEFAULT_ORG_ID = Deno.env.get("DEFAULT_ORGANIZATION_ID") ||
      "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

    // If member exists without auth_id, link them
    if (existingMember && !existingMember.auth_id) {
      await supabase
        .from("members")
        .update({ auth_id: userId })
        .eq("id", existingMember.id);

      // Check if membership exists, create if not
      const { data: existingMembership } = await supabase
        .from("memberships")
        .select("id")
        .eq("member_id", existingMember.id)
        .eq("organization_id", DEFAULT_ORG_ID)
        .single();

      if (!existingMembership) {
        await supabase.from("memberships").insert({
          member_id: existingMember.id,
          organization_id: DEFAULT_ORG_ID,
          status: "active",
          valid_until: null,
        });
        console.log("[auth-signicat] Created membership for existing member:", existingMember.id);
      }
    } else if (authUser?.user) {
      // Create new member record
      const { data: newMember, error: memberError } = await supabase
        .from("members")
        .insert({
          auth_id: userId,
          personnummer_hash: personnummerHash,
          display_name: userInfo.name || "BankID User",
          role: "member",
        })
        .select("id")
        .single();

      if (memberError) {
        console.error("[auth-signicat] Member creation failed:", memberError.message);
      } else if (newMember) {
        // Auto-create membership to default organization
        const { error: membershipError } = await supabase.from("memberships").insert({
          member_id: newMember.id,
          organization_id: DEFAULT_ORG_ID,
          status: "active",
          valid_until: null,
        });

        if (membershipError) {
          console.error("[auth-signicat] Membership creation failed:", membershipError.message);
        } else {
          console.log("[auth-signicat] Created member and membership:", newMember.id);
        }
      }
    }
  }

  // Generate a magic link for the user (creates valid Supabase auth token)
  const userEmail = `${personnummerHash.substring(0, 8)}@bankid.democracy.solutions`;

  const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
    type: "magiclink",
    email: userEmail,
    options: {
      redirectTo: `${FRONTEND_URL}/`,
    },
  });

  if (linkError) {
    console.error("[auth-signicat] Magic link generation failed:", linkError);
    return redirectToFrontend("/login?error=session_failed");
  }

  // KISS: Just use hashed_token - it's always available for magiclink
  const tokenHash = linkData.properties?.hashed_token;

  if (!tokenHash) {
    console.error("[auth-signicat] No hashed_token in generateLink response");
    return redirectToFrontend("/login?error=token_generation_failed");
  }

  // Redirect to frontend with token_hash (no email needed for verifyOtp)
  return redirectToFrontend(`/auth/callback?token_hash=${tokenHash}&type=magiclink`);
}

function redirectToFrontend(path: string): Response {
  return new Response(null, {
    status: 302,
    headers: {
      ...corsHeaders,
      "Location": `${FRONTEND_URL}${path}`,
    },
  });
}
