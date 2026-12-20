import { build } from "esbuild";
import { mkdir, cp, copyFile } from "node:fs/promises";
await mkdir("dist/public", { recursive: true });
await cp("public", "dist/public", { recursive: true });
await copyFile("app/globals.css", "dist/public/style.css");
await build({
  entryPoints: ["app/client.tsx"],
  bundle: true,
  minify: true,
  jsx: "automatic",
  platform: "browser",
  target: "es2020",
  outfile: "dist/public/client.js",
  define: { "process.env.NODE_ENV": '"production"' },
});
await build({
  entryPoints: ["server.ts"],
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node24",
  outfile: "dist/server.mjs",
});
