import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
// From the root of the repository run node demo/build.mjs.
await build({
  entryPoints: ["demo/demo.tsx"],
  outfile: "demo/client.js",
  jsx: "automatic",
  platform: "browser",
  target: "es2020",
  minify: true,
  bundle: true,
});
const css = await readFile("app/globals.css", "utf8");
const badge = ".demo{background:#ffeadb;color:#9c3900;border-radius:6px;padding:4px 10px;text-transform:uppercase;font-size:.81rem;font-weight:800;letter-spacing:.04em}@media(max-width:390px){.demo{padding:3px 6px;font-size:.72rem}}";
await writeFile("demo/style.css", css.replaceAll("url(/", "url(../public/") + "\n" + badge + "\n");
