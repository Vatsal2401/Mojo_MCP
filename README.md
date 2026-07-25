# Mojo MCP

**Live deployment:** `https://mojo-mcp.vercel.app/mcp`
**OAuth discovery:** `https://mojo-mcp.vercel.app/.well-known/oauth-authorization-server`

An MCP (Model Context Protocol) server about **Vatsal S. Patel** — built as a technical assessment for Mojo Web Technology. It exposes structured profile information (experience, projects, skills, education, contact) as MCP tools, a resource, and a prompt, and implements a full, self-contained **OAuth 2.1 authorization server with Dynamic Client Registration (RFC 7591)**, so any MCP client — Claude.ai, Claude Code, ChatGPT, Codex — can add it as a remote connector with no manual credential setup.

## Why a self-issued OAuth server, not a proxy

Most MCP servers with OAuth proxy to an existing identity provider. There isn't one here — this server *is* the data, so it also *is* the authorization server. Every "stored" OAuth object (a registered client, an authorization code, an access/refresh token) is a signed JWT (ES256, via `jose`) rather than a database row:

- `POST /register` issues a `client_id` that is itself a signed JWT embedding the client's registered redirect URIs.
- `/authorize` mints a short-lived signed authorization code JWT.
- `/token` mints access/refresh token JWTs.

Any instance of the server can verify what any other instance issued, as long as they share the same ES256 keypair (an env var) — no database, no shared cache, nothing extra to provision. This is what makes it deployable as-is on Vercel serverless functions.

The MCP endpoint itself (`/mcp`) is also **stateless**: each request gets a fresh `McpServer` + `StreamableHTTPServerTransport({ sessionIdGenerator: undefined })`, since every tool here is a pure read of static data — no multi-turn session state is needed.

## Tools, resource, and prompt

| Tool | Description |
|---|---|
| `get_profile_summary` | Name, title, location, short summary |
| `get_work_experience` | Work history, optional `company` filter |
| `get_projects` | Side projects, optional `name` filter |
| `get_skills` | Categorized technical skills, optional `category` filter |
| `get_education` | Degree, institution, coursework |
| `get_contact_info` | Email, phone, LinkedIn, GitHub |
| `search_profile` | Keyword search across the whole profile |
| `get_resume_markdown` | The entire resume as one Markdown document |

- **Resource**: `profile://full` — same full resume, exposed as an MCP resource.
- **Prompt**: `introduce_me` — generates an audience-tailored introduction, grounded in the tools above.

## Project layout

```
api/index.ts               # Vercel serverless entry (exports the Express app)
src/
  app.ts                   # Express app assembly
  server.local.ts          # local dev entry (app.listen)
  data/profile.ts          # structured "about me" data
  mcp/server.ts             # createMcpServer(): registers tools/resource/prompt
  tools/                    # tool handlers + markdown formatter
  http/
    mcp-routes.ts           # POST/GET/DELETE /mcp (stateless Streamable HTTP)
    auth.ts                 # Bearer token check + WWW-Authenticate challenge
    oauth-routes.ts          # /register, /authorize, /token, /.well-known/*
    info-routes.ts           # /, /ping, OpenAI Apps challenge
    middleware.ts             # JSON/urlencoded body parsing, CORS
  utils/
    keys.ts                  # loads the ES256 keypair from env
    jwt.ts                    # sign/verify client-reg, auth-code, access, refresh JWTs
    pkce.ts                    # PKCE S256 verification
    urls.ts                     # base-URL resolution behind proxies
scripts/generate-keys.ts       # prints a fresh ES256 keypair for env vars
vercel.json                    # rewrites everything to api/index.ts
```

## Setup

```bash
npm install
npm run generate-keys   # prints MCP_SIGNING_KEY_PRIVATE / MCP_SIGNING_KEY_PUBLIC
```

Copy `.env.example` to `.env` and paste in the generated keys:

```bash
cp .env.example .env
```

```env
PORT=8080
MCP_SERVER_URL=                      # optional locally; falls back to request host
MCP_SIGNING_KEY_PRIVATE={"kty":"EC",...}
MCP_SIGNING_KEY_PUBLIC={"kty":"EC",...}
MCP_STATIC_TOKEN=some-local-testing-secret   # optional, for curl testing without OAuth
OPENAI_APPS_CHALLENGE_TOKEN=          # optional
```

Run it:

```bash
npm run dev
# Mojo MCP server running on http://localhost:8080/mcp
```

## Testing locally

**With MCP Inspector** (recommended — has a full OAuth+DCR client built in):

```bash
npx @modelcontextprotocol/inspector
```

Point it at `http://localhost:8080/mcp`; it will register a client, run the authorize+consent flow, exchange the code for a token, and let you call every tool interactively.

**With curl**, using the `MCP_STATIC_TOKEN` escape hatch instead of the full browser flow:

```bash
curl http://localhost:8080/mcp \
  -X POST -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \
  -H "Authorization: Bearer $MCP_STATIC_TOKEN" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"search_profile","arguments":{"query":"Kafka"}}}'
```

Discovery endpoints, useful for sanity-checking the OAuth metadata directly:

```bash
curl http://localhost:8080/.well-known/oauth-protected-resource
curl http://localhost:8080/.well-known/oauth-authorization-server
curl http://localhost:8080/.well-known/jwks.json
```

## Deploying to Vercel

Already deployed at `https://mojo-mcp.vercel.app`, connected to this GitHub repo (pushes to `main` auto-deploy). To redeploy elsewhere or from scratch:

1. Push this repo to GitHub.
2. Import it into Vercel (New Project → your repo), or `vercel link` from the CLI. `vercel.json` sets `"framework": null` and rewrites every path to `api/index.ts` — this matters because Vercel's zero-config Express detection otherwise mistakes `src/app.ts` (which exports a factory function, not an app instance) for the entry point and fails with `Invalid export found in module`.
3. In Project Settings → Environment Variables, set:
   - `MCP_SIGNING_KEY_PRIVATE`, `MCP_SIGNING_KEY_PUBLIC` — from `npm run generate-keys` (generate a fresh pair for production; don't reuse a dev keypair)
   - `MCP_SERVER_URL` — `https://<your-deployment>.vercel.app/mcp` (the server derives the base URL from the request host if unset, but pinning it avoids ambiguity behind proxies — set it after the first deploy once the domain is known, then redeploy)
   - `MCP_STATIC_TOKEN` / `OPENAI_APPS_CHALLENGE_TOKEN` — optional
4. Deploy (`vercel deploy --prod`).

## Connecting from MCP clients

All of these discover OAuth automatically from the `WWW-Authenticate` header returned by an unauthenticated request to `/mcp`, then register themselves via DCR (`POST /register`) — no manual client setup required.

**Claude.ai** — Settings → Connectors → Add custom connector → paste `https://mojo-mcp.vercel.app/mcp` → follow the browser consent prompt.

**Claude Code**:
```bash
claude mcp add --transport http mojo-profile https://mojo-mcp.vercel.app/mcp
```
Claude Code will open a browser for the OAuth consent step the first time you use it.

**ChatGPT** (Developer mode connectors) — Settings → Connectors → Advanced → Developer mode → Create connector → paste `https://mojo-mcp.vercel.app/mcp`.

**Codex CLI** — add the server under its MCP configuration (remote HTTP transport) pointing at `https://mojo-mcp.vercel.app/mcp`; Codex will run the same OAuth discovery + DCR flow on first connect.

## Notes

- The consent screen at `/authorize` auto-renders and auto-approves on "Allow" — there's no real user login because the data being served is public information about Vatsal, not anything sensitive. OAuth+DCR is implemented in full regardless, since that's the actual point of the assessment and what real MCP clients require to add a remote connector safely.
