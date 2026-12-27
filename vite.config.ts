import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { env } from "node:process";

// Local hardening: the Vite dev server would otherwise serve source files over HTTP,
// including the private key in src/keys. Only let the MCP and OAuth routes through.
const allowedPaths =
  /^\/(sse(\/message)?|authorize|callback|token|register|\.well-known\/oauth-[a-z-]+(\/sse)?)$/;
const onlyMcpRoutes = {
  name: "only-mcp-routes",
  enforce: "pre" as const,
  configureServer(server: any) {
    server.middlewares.use((req: any, res: any, next: () => void) => {
      if (allowedPaths.test((req.url ?? "").split("?")[0])) {
        return next();
      }
      res.statusCode = 404;
      res.end("Not found");
    });
  },
};

export default defineConfig({
  plugins: [onlyMcpRoutes, cloudflare()],
  server: {
    port: 8788,
  },
  envPrefix: "BUNQ_",
  define: {
    "process.env": {
      BUNQ_CLIENT_ID: env["BUNQ_CLIENT_ID"],
      BUNQ_CLIENT_SECRET: env["BUNQ_CLIENT_SECRET"],
      IS_DEVELOPMENT: env["IS_DEVELOPMENT"],
    },
  },
});
