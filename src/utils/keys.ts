import { importJWK, exportJWK, type JWK, type CryptoKey, generateKeyPair } from "jose";
import { MCP_SIGNING_KEY_PRIVATE, MCP_SIGNING_KEY_PUBLIC } from "./config.js";

const ALG = "ES256";

let cachedPrivateKey: CryptoKey | Uint8Array | undefined;
let cachedPublicJwk: JWK | undefined;
let cachedPublicKid: string | undefined;

function parseJwk(raw: string, label: string): JWK {
  try {
    return JSON.parse(raw) as JWK;
  } catch {
    throw new Error(`${label} is not valid JSON. Generate a keypair with: npm run generate-keys`);
  }
}

/**
 * Loads the fixed ES256 signing keypair from env vars. This keypair is the
 * only "database" the OAuth layer needs: every client registration, auth
 * code, and token is a JWT signed with this key, so any stateless serverless
 * instance can verify what any other instance issued, as long as they share
 * this env var.
 */
export async function getSigningPrivateKey(): Promise<CryptoKey | Uint8Array> {
  if (cachedPrivateKey) return cachedPrivateKey;
  if (!MCP_SIGNING_KEY_PRIVATE) {
    throw new Error(
      "MCP_SIGNING_KEY_PRIVATE is not set. Generate a keypair with: npm run generate-keys"
    );
  }
  const jwk = parseJwk(MCP_SIGNING_KEY_PRIVATE, "MCP_SIGNING_KEY_PRIVATE");
  cachedPrivateKey = (await importJWK(jwk, ALG)) as CryptoKey;
  return cachedPrivateKey;
}

export async function getVerificationKey(): Promise<CryptoKey | Uint8Array> {
  if (!MCP_SIGNING_KEY_PUBLIC) {
    throw new Error(
      "MCP_SIGNING_KEY_PUBLIC is not set. Generate a keypair with: npm run generate-keys"
    );
  }
  const jwk = parseJwk(MCP_SIGNING_KEY_PUBLIC, "MCP_SIGNING_KEY_PUBLIC");
  return (await importJWK(jwk, ALG)) as CryptoKey;
}

export function getPublicJwk(): JWK {
  if (cachedPublicJwk) return cachedPublicJwk;
  if (!MCP_SIGNING_KEY_PUBLIC) {
    throw new Error(
      "MCP_SIGNING_KEY_PUBLIC is not set. Generate a keypair with: npm run generate-keys"
    );
  }
  cachedPublicJwk = parseJwk(MCP_SIGNING_KEY_PUBLIC, "MCP_SIGNING_KEY_PUBLIC");
  return cachedPublicJwk;
}

export function getPublicKid(): string {
  if (cachedPublicKid) return cachedPublicKid;
  const jwk = getPublicJwk();
  cachedPublicKid = (jwk.kid as string) || "mojo-mcp-1";
  return cachedPublicKid;
}

export const SIGNING_ALG = ALG;

/** Used only by scripts/generate-keys.ts to produce a fresh keypair. */
export async function generateSigningKeypair() {
  const { publicKey, privateKey } = await generateKeyPair(ALG, { extractable: true });
  const kid = "mojo-mcp-1";
  const publicJwk = { ...(await exportJWK(publicKey)), kid, alg: ALG, use: "sig" };
  const privateJwk = { ...(await exportJWK(privateKey)), kid, alg: ALG, use: "sig" };
  return { publicJwk, privateJwk };
}
