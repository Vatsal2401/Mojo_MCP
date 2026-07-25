import type express from "express";
import { OPENAI_APPS_CHALLENGE_TOKEN, SERVER_NAME, SERVER_VERSION } from "../utils/config.js";
import { identity } from "../data/profile.js";

export function registerInfoRoutes(app: express.Application): void {
  app.get("/", (_req, res) => {
    res.status(200).json({
      name: SERVER_NAME,
      version: SERVER_VERSION,
      status: "ok",
      description: `MCP server exposing information about ${identity.name}`,
      mcp_endpoint: "/mcp",
      auth: "OAuth 2.1 with Dynamic Client Registration (RFC 7591)",
    });
  });

  app.get("/ping", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.get("/.well-known/openai-apps-challenge", (_req, res) => {
    if (!OPENAI_APPS_CHALLENGE_TOKEN) {
      res.status(404).send("Not Found");
      return;
    }
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.status(200).send(OPENAI_APPS_CHALLENGE_TOKEN);
  });
}
