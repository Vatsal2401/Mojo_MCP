import type express from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from "../mcp/server.js";
import { requireBearerAuth } from "./auth.js";

const METHOD_NOT_ALLOWED = {
  jsonrpc: "2.0" as const,
  error: { code: -32000, message: "Method not allowed. This server is stateless — only POST /mcp is supported." },
  id: null,
};

export function registerMcpRoutes(app: express.Application): void {
  // Stateless Streamable HTTP: every request gets its own McpServer +
  // transport (sessionIdGenerator: undefined). No session state is kept
  // across requests, which is what lets this run on serverless instances
  // that may not survive between calls — fine here since every tool is a
  // stateless read of static profile data.
  app.post("/mcp", async (req, res) => {
    const authorized = await requireBearerAuth(req, res);
    if (!authorized) return;

    const server = createMcpServer();
    try {
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      res.on("close", () => {
        transport.close();
        server.close();
      });
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32603, message: error instanceof Error ? error.message : "Internal server error" },
          id: null,
        });
      }
    }
  });

  app.get("/mcp", async (req, res) => {
    const authorized = await requireBearerAuth(req, res);
    if (!authorized) return;
    res.status(405).json(METHOD_NOT_ALLOWED);
  });

  app.delete("/mcp", async (req, res) => {
    const authorized = await requireBearerAuth(req, res);
    if (!authorized) return;
    res.status(405).json(METHOD_NOT_ALLOWED);
  });
}
