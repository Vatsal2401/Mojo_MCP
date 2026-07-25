import "dotenv/config";

export const PORT = Number(process.env.PORT) || 8080;

// Public MCP endpoint URL, e.g. https://mojo-mcp.vercel.app/mcp
export const MCP_SERVER_URL = process.env.MCP_SERVER_URL || "";

export const MCP_SIGNING_KEY_PRIVATE = process.env.MCP_SIGNING_KEY_PRIVATE || "";
export const MCP_SIGNING_KEY_PUBLIC = process.env.MCP_SIGNING_KEY_PUBLIC || "";

export const MCP_STATIC_TOKEN = process.env.MCP_STATIC_TOKEN || "";

export const OPENAI_APPS_CHALLENGE_TOKEN = process.env.OPENAI_APPS_CHALLENGE_TOKEN || "";

export const SERVER_NAME = "mojo-mcp";
export const SERVER_VERSION = "1.0.0";

// Scope granted to every issued access token. Single scope since the whole
// server is one read-only "about me" resource.
export const MCP_SCOPE = "profile:read";

export const AUTH_CODE_TTL_SECONDS = 120;
export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60; // 1 hour
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
