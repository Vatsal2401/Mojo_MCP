import type express from "express";
import { resolveBaseUrl, resolveMcpUrl } from "../utils/urls.js";
import { getPublicJwk } from "../utils/keys.js";
import { verifyPkce } from "../utils/pkce.js";
import { MCP_SCOPE } from "../utils/config.js";
import {
  signClientRegistration,
  verifyClientRegistration,
  signAuthCode,
  verifyAuthCode,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt.js";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderConsentPage(params: {
  clientName: string;
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  scope: string;
}): string {
  const hidden = (name: string, value: string) =>
    `<input type="hidden" name="${name}" value="${escapeHtml(value)}">`;
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Authorize ${escapeHtml(params.clientName)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #0b0c0f; color: #e8e8ea; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
  .card { background: #17181c; border: 1px solid #2a2b31; border-radius: 12px; padding: 32px; max-width: 420px; width: 90%; }
  h1 { font-size: 18px; margin: 0 0 8px; }
  p { color: #a7a7ad; font-size: 14px; line-height: 1.5; }
  .actions { display: flex; gap: 12px; margin-top: 24px; }
  button { flex: 1; padding: 10px 16px; border-radius: 8px; border: none; font-size: 14px; cursor: pointer; }
  button[name="action"][value="allow"] { background: #5b8def; color: white; }
  button[name="action"][value="deny"] { background: #2a2b31; color: #e8e8ea; }
</style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtml(params.clientName)} wants to access Vatsal Patel's MCP profile server</h1>
    <p>This will let the app read profile, experience, project, and skill information via read-only MCP tools. Nothing is written or changed.</p>
    <form method="POST" action="/authorize">
      ${hidden("client_id", params.clientId)}
      ${hidden("redirect_uri", params.redirectUri)}
      ${hidden("state", params.state)}
      ${hidden("code_challenge", params.codeChallenge)}
      ${hidden("code_challenge_method", params.codeChallengeMethod)}
      ${hidden("scope", params.scope)}
      <div class="actions">
        <button type="submit" name="action" value="deny">Deny</button>
        <button type="submit" name="action" value="allow">Allow</button>
      </div>
    </form>
  </div>
</body>
</html>`;
}

export function registerOAuthRoutes(app: express.Application): void {
  // RFC 9728 — tells clients where the authorization server is and what this resource is.
  app.get("/.well-known/oauth-protected-resource", (req, res) => {
    const base = resolveBaseUrl(req);
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.status(200).json({
      resource: resolveMcpUrl(req),
      authorization_servers: [base],
      scopes_supported: [MCP_SCOPE],
      bearer_methods_supported: ["header"],
      resource_signing_alg_values_supported: ["ES256"],
    });
  });

  // RFC 8414 — this server IS the authorization server (no proxying to an external IdP).
  app.get("/.well-known/oauth-authorization-server", (req, res) => {
    const base = resolveBaseUrl(req);
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.status(200).json({
      issuer: base,
      authorization_endpoint: `${base}/authorize`,
      token_endpoint: `${base}/token`,
      registration_endpoint: `${base}/register`,
      jwks_uri: `${base}/.well-known/jwks.json`,
      scopes_supported: [MCP_SCOPE],
      response_types_supported: ["code"],
      response_modes_supported: ["query"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      token_endpoint_auth_methods_supported: ["none"],
      code_challenge_methods_supported: ["S256"],
      service_documentation: `${base}/`,
    });
  });

  // Publishes the public half of the signing key. Not required for local
  // verification (this server verifies its own tokens in-process) but keeps
  // the metadata spec-correct for any client that wants to check it.
  app.get("/.well-known/jwks.json", (_req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.status(200).json({ keys: [getPublicJwk()] });
  });

  // RFC 7591 — Dynamic Client Registration. Every "client" is a public,
  // PKCE-only client (no secret). The client_id itself is a signed JWT
  // embedding the registered redirect URIs, so no database row is needed.
  app.post("/register", async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const redirectUris = Array.isArray(body?.redirect_uris) ? body.redirect_uris.filter((u) => typeof u === "string") : [];

    if (redirectUris.length === 0) {
      res.status(400).json({
        error: "invalid_redirect_uri",
        error_description: "redirect_uris is required and must be a non-empty array of strings",
      });
      return;
    }

    const clientName = typeof body.client_name === "string" && body.client_name.trim() ? body.client_name.trim() : "MCP Client";

    try {
      const clientId = await signClientRegistration(clientName, redirectUris);
      res.status(201).json({
        client_id: clientId,
        client_id_issued_at: Math.floor(Date.now() / 1000),
        client_name: clientName,
        redirect_uris: redirectUris,
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
        scope: MCP_SCOPE,
      });
    } catch (error) {
      res.status(500).json({ error: "server_error", error_description: String(error) });
    }
  });

  async function handleAuthorizeGet(req: express.Request, res: express.Response): Promise<void> {
    const clientId = String(req.query.client_id || "");
    const redirectUri = String(req.query.redirect_uri || "");
    const state = String(req.query.state || "");
    const codeChallenge = String(req.query.code_challenge || "");
    const codeChallengeMethod = String(req.query.code_challenge_method || "");
    const scope = String(req.query.scope || MCP_SCOPE);
    const responseType = String(req.query.response_type || "");

    if (responseType !== "code") {
      res.status(400).send("Unsupported response_type. Only \"code\" is supported.");
      return;
    }

    let registration;
    try {
      registration = await verifyClientRegistration(clientId);
    } catch {
      res.status(400).send("Unknown or invalid client_id. Register first via POST /register.");
      return;
    }

    if (!registration.redirect_uris.includes(redirectUri)) {
      res.status(400).send("redirect_uri does not match any URI registered for this client.");
      return;
    }

    if (!codeChallenge || codeChallengeMethod !== "S256") {
      res.status(400).send("PKCE is required: code_challenge and code_challenge_method=S256 must be present.");
      return;
    }

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(200).send(
      renderConsentPage({
        clientName: registration.client_name,
        clientId,
        redirectUri,
        state,
        codeChallenge,
        codeChallengeMethod,
        scope,
      })
    );
  }

  async function handleAuthorizePost(req: express.Request, res: express.Response): Promise<void> {
    const body = req.body as Record<string, unknown>;
    const clientId = String(body.client_id || "");
    const redirectUri = String(body.redirect_uri || "");
    const state = String(body.state || "");
    const codeChallenge = String(body.code_challenge || "");
    const scope = String(body.scope || MCP_SCOPE);
    const action = String(body.action || "allow");

    let registration;
    try {
      registration = await verifyClientRegistration(clientId);
    } catch {
      res.status(400).send("Unknown or invalid client_id.");
      return;
    }

    if (!registration.redirect_uris.includes(redirectUri)) {
      res.status(400).send("redirect_uri does not match any URI registered for this client.");
      return;
    }

    const redirect = new URL(redirectUri);
    if (state) redirect.searchParams.set("state", state);

    if (action === "deny") {
      redirect.searchParams.set("error", "access_denied");
      redirect.searchParams.set("error_description", "The user denied the authorization request.");
      res.redirect(303, redirect.toString());
      return;
    }

    try {
      const code = await signAuthCode({ clientId, redirectUri, codeChallenge, scope });
      redirect.searchParams.set("code", code);
      res.redirect(303, redirect.toString());
    } catch (error) {
      redirect.searchParams.set("error", "server_error");
      redirect.searchParams.set("error_description", String(error));
      res.redirect(303, redirect.toString());
    }
  }

  app.get("/authorize", (req, res) => {
    handleAuthorizeGet(req, res).catch((error) => {
      res.status(500).send(`Internal error: ${String(error)}`);
    });
  });
  app.post("/authorize", (req, res) => {
    handleAuthorizePost(req, res).catch((error) => {
      res.status(500).send(`Internal error: ${String(error)}`);
    });
  });

  app.post("/token", async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const grantType = String(body.grant_type || "");
    const audience = resolveMcpUrl(req);

    if (grantType === "authorization_code") {
      const code = String(body.code || "");
      const redirectUri = String(body.redirect_uri || "");
      const codeVerifier = String(body.code_verifier || "");
      const clientId = String(body.client_id || "");

      let claims;
      try {
        claims = await verifyAuthCode(code);
      } catch {
        res.status(400).json({ error: "invalid_grant", error_description: "Authorization code is invalid or expired." });
        return;
      }

      if (clientId && clientId !== claims.client_id) {
        res.status(400).json({ error: "invalid_grant", error_description: "client_id does not match the authorization code." });
        return;
      }
      if (redirectUri !== claims.redirect_uri) {
        res.status(400).json({ error: "invalid_grant", error_description: "redirect_uri does not match the authorization code." });
        return;
      }
      if (!verifyPkce(codeVerifier, claims.code_challenge)) {
        res.status(400).json({ error: "invalid_grant", error_description: "code_verifier does not match code_challenge." });
        return;
      }

      const [accessToken, refreshToken] = await Promise.all([
        signAccessToken({ clientId: claims.client_id, scope: claims.scope, audience }),
        signRefreshToken({ clientId: claims.client_id, scope: claims.scope, audience }),
      ]);

      res.status(200).json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
        refresh_token: refreshToken,
        scope: claims.scope,
      });
      return;
    }

    if (grantType === "refresh_token") {
      const refreshToken = String(body.refresh_token || "");
      let claims;
      try {
        claims = await verifyRefreshToken(refreshToken, audience);
      } catch {
        res.status(400).json({ error: "invalid_grant", error_description: "Refresh token is invalid or expired." });
        return;
      }

      const [accessToken, newRefreshToken] = await Promise.all([
        signAccessToken({ clientId: claims.client_id, scope: claims.scope, audience }),
        signRefreshToken({ clientId: claims.client_id, scope: claims.scope, audience }),
      ]);

      res.status(200).json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
        refresh_token: newRefreshToken,
        scope: claims.scope,
      });
      return;
    }

    res.status(400).json({ error: "unsupported_grant_type", error_description: `Grant type "${grantType}" is not supported.` });
  });
}
