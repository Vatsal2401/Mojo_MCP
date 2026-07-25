import type express from "express";
import { resolveBaseUrl, resolveMcpUrl } from "../utils/urls.js";
import { verifyAccessToken, isJwtToken } from "../utils/jwt.js";
import { MCP_STATIC_TOKEN } from "../utils/config.js";

export function getSingleHeaderValue(headerValue: string | string[] | undefined): string | undefined {
  if (Array.isArray(headerValue)) return headerValue[0];
  return headerValue;
}

function getBearerToken(req: express.Request): string | undefined {
  const authHeader = getSingleHeaderValue(req.headers["authorization"]);
  if (!authHeader) return undefined;
  if (authHeader.startsWith("Bearer ")) return authHeader.substring(7).trim();
  return authHeader.trim();
}

function sendUnauthorized(req: express.Request, res: express.Response, description: string): void {
  const resourceMetadataUrl = `${resolveBaseUrl(req)}/.well-known/oauth-protected-resource`;
  res.setHeader(
    "WWW-Authenticate",
    `Bearer resource_metadata="${resourceMetadataUrl}", error="invalid_token", error_description="${description.replace(/"/g, "'")}"`
  );
  res.status(401).json({
    jsonrpc: "2.0",
    error: { code: -32001, message: description },
    id: null,
  });
}

/**
 * Validates the Authorization header on /mcp requests. Returns true and
 * lets the caller proceed if valid; otherwise sends a 401 (with the
 * WWW-Authenticate resource_metadata pointer that drives OAuth+DCR
 * auto-discovery in MCP clients) and returns false.
 */
export async function requireBearerAuth(req: express.Request, res: express.Response): Promise<boolean> {
  const token = getBearerToken(req);

  if (!token) {
    sendUnauthorized(req, res, "Authentication required. Connect via OAuth or provide a Bearer token.");
    return false;
  }

  if (MCP_STATIC_TOKEN && token === MCP_STATIC_TOKEN) {
    return true;
  }

  if (!isJwtToken(token)) {
    sendUnauthorized(req, res, "Invalid bearer token.");
    return false;
  }

  try {
    await verifyAccessToken(token, resolveMcpUrl(req));
    return true;
  } catch (error) {
    sendUnauthorized(req, res, `Invalid or expired access token: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}
