import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { randomUUID } from "node:crypto";
import { getSigningPrivateKey, getVerificationKey, getPublicKid, SIGNING_ALG } from "./keys.js";
import {
  AUTH_CODE_TTL_SECONDS,
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  MCP_SCOPE,
} from "./config.js";

/**
 * All OAuth "storage" in this server is a signed JWT rather than a database
 * row: client registrations, authorization codes, access tokens, and
 * refresh tokens are each a distinct `typ` of self-verifying JWT. Any
 * stateless serverless instance can verify what any other instance issued,
 * as long as they share the ES256 keypair (see utils/keys.ts).
 */

export type TokenType = "client-reg" | "auth-code" | "access" | "refresh";

interface BaseClaims extends JWTPayload {
  typ: TokenType;
}

export interface ClientRegClaims extends BaseClaims {
  typ: "client-reg";
  client_name: string;
  redirect_uris: string[];
}

export interface AuthCodeClaims extends BaseClaims {
  typ: "auth-code";
  client_id: string;
  redirect_uri: string;
  code_challenge: string;
  scope: string;
}

export interface AccessTokenClaims extends BaseClaims {
  typ: "access";
  scope: string;
  client_id: string;
}

export interface RefreshTokenClaims extends BaseClaims {
  typ: "refresh";
  scope: string;
  client_id: string;
}

async function sign(claims: JWTPayload, expiresInSeconds: number | undefined, audience?: string): Promise<string> {
  const key = await getSigningPrivateKey();
  let builder = new SignJWT(claims)
    .setProtectedHeader({ alg: SIGNING_ALG, kid: getPublicKid() })
    .setIssuedAt()
    .setJti(randomUUID());
  if (expiresInSeconds !== undefined) {
    builder = builder.setExpirationTime(Math.floor(Date.now() / 1000) + expiresInSeconds);
  }
  if (audience) {
    builder = builder.setAudience(audience);
  }
  return builder.sign(key);
}

async function verify<T extends BaseClaims>(token: string, expectedType: TokenType, audience?: string): Promise<T> {
  const key = await getVerificationKey();
  const { payload } = await jwtVerify(token, key, {
    algorithms: [SIGNING_ALG],
    ...(audience ? { audience } : {}),
  });
  if (payload.typ !== expectedType) {
    throw new Error(`Expected token type "${expectedType}" but got "${String(payload.typ)}"`);
  }
  return payload as T;
}

// --- Client registration (acts as client_id) ---

export async function signClientRegistration(clientName: string, redirectUris: string[]): Promise<string> {
  return sign({ typ: "client-reg", client_name: clientName, redirect_uris: redirectUris } satisfies ClientRegClaims, undefined);
}

export async function verifyClientRegistration(clientId: string): Promise<ClientRegClaims> {
  return verify<ClientRegClaims>(clientId, "client-reg");
}

// --- Authorization code ---

export async function signAuthCode(params: {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  scope?: string;
}): Promise<string> {
  return sign(
    {
      typ: "auth-code",
      client_id: params.clientId,
      redirect_uri: params.redirectUri,
      code_challenge: params.codeChallenge,
      scope: params.scope || MCP_SCOPE,
    } satisfies AuthCodeClaims,
    AUTH_CODE_TTL_SECONDS
  );
}

export async function verifyAuthCode(code: string): Promise<AuthCodeClaims> {
  return verify<AuthCodeClaims>(code, "auth-code");
}

// --- Access / refresh tokens ---

export async function signAccessToken(params: { clientId: string; scope?: string; audience: string }): Promise<string> {
  return sign(
    {
      typ: "access",
      sub: "vatsal-patel-mcp",
      client_id: params.clientId,
      scope: params.scope || MCP_SCOPE,
    } satisfies AccessTokenClaims,
    ACCESS_TOKEN_TTL_SECONDS,
    params.audience
  );
}

export async function signRefreshToken(params: { clientId: string; scope?: string; audience: string }): Promise<string> {
  return sign(
    {
      typ: "refresh",
      sub: "vatsal-patel-mcp",
      client_id: params.clientId,
      scope: params.scope || MCP_SCOPE,
    } satisfies RefreshTokenClaims,
    REFRESH_TOKEN_TTL_SECONDS,
    params.audience
  );
}

export async function verifyAccessToken(token: string, audience?: string): Promise<AccessTokenClaims> {
  return verify<AccessTokenClaims>(token, "access", audience);
}

export async function verifyRefreshToken(token: string, audience?: string): Promise<RefreshTokenClaims> {
  return verify<RefreshTokenClaims>(token, "refresh", audience);
}

export function isJwtToken(credential: string): boolean {
  const parts = credential.split(".");
  return parts.length === 3 && credential.length > 20;
}
