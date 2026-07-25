import express from "express";
import { registerMiddleware } from "./http/middleware.js";
import { registerMcpRoutes } from "./http/mcp-routes.js";
import { registerInfoRoutes } from "./http/info-routes.js";
import { registerOAuthRoutes } from "./http/oauth-routes.js";

export function createApp(): express.Express {
  const app = express();
  registerMiddleware(app);
  registerMcpRoutes(app);
  registerOAuthRoutes(app);
  registerInfoRoutes(app);
  return app;
}
