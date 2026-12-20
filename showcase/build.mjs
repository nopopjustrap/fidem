import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
// From the root of the repository run node showcase/build.mjs.
await build({
  entryPoints: ["showcase/catalog.tsx"],
  outfile: "showcase/client.js",
  jsx: "automatic",
  platform: "browser",
  target: "es2020",
  minify: true,
  bundle: true,
});
const css = await readFile("app/globals.css", "utf8");
const link = `
.siteLink{display:inline-block;margin-top:18px;color:white;font-weight:700;text-decoration:underline;text-underline-offset:5px}
.siteLink:after{content:" ↗"}
.siteLink:hover{color:#ff904e}
`;
await writeFile("showcase/style.css", css.replaceAll("url(/", "url(../public/") + link);
