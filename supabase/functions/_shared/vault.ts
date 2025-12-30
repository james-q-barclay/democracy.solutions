// Vault client for Edge Functions
// Fetches secrets from HashiCorp Vault at runtime
//
// REQUIRED ENVIRONMENT VARIABLES:
// - VAULT_ADDR: Vault server address (default: http://vault:8200)
// - VAULT_TOKEN: Vault authentication token (REQUIRED - no default)

const VAULT_ADDR = Deno.env.get("VAULT_ADDR") ?? "http://vault:8200";
const VAULT_TOKEN = Deno.env.get("VAULT_TOKEN") ?? "";

interface VaultSecret {
  data: {
    data: Record<string, string>;
  };
}

let secretsCache: Record<string, Record<string, string>> = {};

/**
 * Fetch a secret from Vault KV v2
 */
export async function getSecret(path: string): Promise<Record<string, string>> {
  // Check cache first
  if (secretsCache[path]) {
    return secretsCache[path];
  }

  if (!VAULT_TOKEN) {
    throw new Error("VAULT_TOKEN environment variable is required");
  }

  const url = `${VAULT_ADDR}/v1/secret/data/${path}`;

  const response = await fetch(url, {
    headers: {
      "X-Vault-Token": VAULT_TOKEN,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    console.error(`[Vault] Error fetching secret (${response.status}):`, error);
    throw new Error("Failed to retrieve secrets from Vault");
  }

  const result: VaultSecret = await response.json();
  secretsCache[path] = result.data.data;

  return result.data.data;
}

/**
 * Get foundation wallet secrets
 */
export async function getFoundationWallet(): Promise<{
  seedPhrase: string;
  address: string;
  paymentKeyHash: string;
}> {
  const secrets = await getSecret("apps/democracy-solutions/cardano/foundation-wallet");

  return {
    seedPhrase: secrets.seed_phrase,
    address: secrets.address,
    paymentKeyHash: secrets.payment_key_hash,
  };
}

/**
 * Get Blockfrost credentials (fallback)
 */
export async function getBlockfrostCredentials(): Promise<{
  projectId: string;
  apiUrl: string;
}> {
  const secrets = await getSecret("apps/democracy-solutions/cardano/blockfrost");

  return {
    projectId: secrets.project_id,
    apiUrl: secrets.api_url,
  };
}
