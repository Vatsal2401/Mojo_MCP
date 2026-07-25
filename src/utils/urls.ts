import type express from "express";
import { MCP_SERVER_URL } from "./config.js";

/**
 * Resolve the externally-visible base URL (no trailing slash, no /mcp suffix)
 * for building absolute URLs in OAuth discovery documents and redirects.
 * Prefers the configured MCP_SERVER_URL (needed for correctness behind
 * proxies/serverless), falling back to the request's own host.
 */
export function resolveBaseUrl(req: express.Request): string {
  if (MCP_SERVER_URL) {
    return MCP_SERVER_URL.replace(/\/mcp\/?$/, "").replace(/\/$/, "");
  }
  const proto = (req.headers["x-forwarded-proto"] as string) || req.protocol || "https";
  const host = (req.headers["x-forwarded-host"] as string) || req.headers["host"];
  return `${proto}://${host}`;
}

export function resolveMcpUrl(req: express.Request): string {
  if (MCP_SERVER_URL) return MCP_SERVER_URL;
  return `${resolveBaseUrl(req)}/mcp`;
}
