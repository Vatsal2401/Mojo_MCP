import { createApp } from "./app.js";
import { PORT } from "./utils/config.js";

const app = createApp();

app.listen(PORT, () => {
  console.log(`Mojo MCP server running on http://localhost:${PORT}/mcp`);
  console.log(`OAuth discovery: http://localhost:${PORT}/.well-known/oauth-authorization-server`);
});
