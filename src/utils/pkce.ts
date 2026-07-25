import { createHash } from "node:crypto";

/**
 * RFC 7636 PKCE: verify that `code_verifier` hashes (SHA-256, base64url, no
 * padding) to the `code_challenge` that was presented at the /authorize step.
 * Only the S256 method is supported — "plain" is rejected as insufficiently
 * secure for a public client flow.
 */
export function verifyPkce(codeVerifier: string, codeChallenge: string): boolean {
  if (!codeVerifier || !codeChallenge) return false;
  const computed = createHash("sha256").update(codeVerifier).digest("base64url");
  return timingSafeEqualStrings(computed, codeChallenge);
}

function timingSafeEqualStrings(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}
