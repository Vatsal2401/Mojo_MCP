import { generateSigningKeypair } from "../src/utils/keys.js";

const { publicJwk, privateJwk } = await generateSigningKeypair();

console.log("Generated ES256 signing keypair. Paste these into your .env (local) and Vercel project env vars:\n");
console.log("MCP_SIGNING_KEY_PRIVATE=" + JSON.stringify(privateJwk));
console.log("MCP_SIGNING_KEY_PUBLIC=" + JSON.stringify(publicJwk));
console.log("\nMCP_SIGNING_KEY_PRIVATE must stay secret. MCP_SIGNING_KEY_PUBLIC is safe to publish (it's served at /.well-known/jwks.json).");
