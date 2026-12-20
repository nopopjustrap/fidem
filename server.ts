import { createServer, type IncomingMessage } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join, extname } from "node:path";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { kinds, statuses, itemText, validItem } from "./app/catalog";
const schema = z
  .object({
    name: z.string().trim().min(2).max(100),
    phone: z
      .string()
      .trim()
      .max(28)
      .regex(/^[+\d\s()-]+$/)
      .refine((v) => /^\d{10,15}$/.test(v.replace(/\D/g, ""))),
    city: z.string().trim().max(120),
    note: z.string().trim().max(1200),
    consent: z.literal(true),
    kind: z.enum(kinds),
    items: z
      .array(
        z
          .object({
            sku: z.string().max(50),
            length: z.number(),
            qty: z.number(),
          })
          .refine(validItem),
      )
      .max(100),
  })
  .refine((v) =>
    v.kind === "Заказ" ? v.items.length > 0 : v.items.length === 0,
  );
const update = z.object({ id: z.string().uuid(), status: z.enum(statuses) });
const passwd = process.env.ADMIN_PASSWORD || "";
const enabled = passwd.trim().length >= 20;
if (!enabled && process.env.NODE_ENV === "production")
  throw new Error("Задайте ADMIN_PASSWORD длиной от 20 символов для доступа к заявкам.");
const directory = process.env.DATA_DIR || "data";
mkdirSync(directory, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(directory, "orders.sqlite"));
db.exec(`
CREATE TABLE IF NOT EXISTS orders (
	id text PRIMARY KEY NOT NULL,
	created integer NOT NULL,
	name text NOT NULL,
	phone text NOT NULL,
	city text NOT NULL,
	note text NOT NULL,
	kind text NOT NULL,
	items text NOT NULL,
	status text DEFAULT 'Новая' NOT NULL
);
`);
const insert = db.prepare(
  "INSERT INTO orders (id,created,name,phone,city,note,kind,items) VALUES (?,?,?,?,?,?,?,?)",
);
const list = db.prepare("SELECT * FROM orders ORDER BY created DESC");
const change = db.prepare("UPDATE orders SET status=? WHERE id=?");
if (!enabled)
  console.warn(
    "Панель /orders отключена. Задайте ADMIN_PASSWORD длиной от 20 символов.",
  );
function isManager(req: IncomingMessage) {
  const expected = Buffer.from(
    "Basic " + Buffer.from("admin:" + passwd).toString("base64"),
  );
  const given = Buffer.from(req.headers.authorization || "");
  return (
    enabled &&
    given.length === expected.length &&
    timingSafeEqual(given, expected)
  );
}
const pub = join(import.meta.dirname, "public");
const files = new Map(
  readdirSync(pub, { withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => ["/" + f.name, readFileSync(join(pub, f.name))]),
);
const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ttf": "font/ttf",
};
export const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  res.setHeader("Cache-Control", "no-store");
  function json(status: number, data: unknown = {}) {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
    });
    res.end(JSON.stringify(data));
  }
  try {
    const path = (req.url || "/").split("?")[0];
    const method = req.method;
    if (path === "/orders" || path === "/orders/" || path === "/orders/api") {
      if (!enabled) return json(403);
      if (!isManager(req)) {
        res.setHeader(
          "WWW-Authenticate",
          'Basic realm="Fidem", charset="UTF-8"',
        );
        return json(401);
      }
    }
    if (path === "/orders/api" && method === "GET")
      return json(200, list.all());
    if (
      (path === "/api/orders" && method === "POST") ||
      (path === "/orders/api" && method === "PATCH")
    ) {
      if (
        req.headers["sec-fetch-site"] === "cross-site" ||
        req.headers["content-type"]?.split(";")[0] !== "application/json"
      )
        return json(415);
      const parts: Buffer[] = [];
      let size = 0;
      for await (const part of req) {
        size += part.length;
        if (size > 32768) return json(413);
        parts.push(part);
      }
      let input: unknown;
      try {
        input = JSON.parse(Buffer.concat(parts).toString("utf8"));
      } catch {
        return json(400);
      }
      if (method === "PATCH") {
        const p = update.safeParse(input);
        if (!p.success) return json(400);
        const result = change.run(p.data.status, p.data.id);
        return json(result.changes ? 200 : 404, { ok: !!result.changes });
      }
      const p = schema.safeParse(input);
      if (!p.success) return json(400);
      const { name, phone, city, note, kind, items } = p.data;
      const id = randomUUID();
      insert.run(
        id,
        Date.now(),
        name,
        phone,
        city,
        note,
        kind,
        items.map(itemText).join("\n"),
      );
      return json(201, { id: id.slice(0, 8).toUpperCase() });
    }
    if (
      path === "/api/orders" ||
      path === "/orders/api" ||
      !["GET", "HEAD"].includes(method || "")
    )
      return json(405);
    const asset = ["/", "/orders", "/orders/"].includes(path)
      ? "/index.html"
      : path;
    const content = files.get(asset);
    if (!content) return json(404);
    res.writeHead(200, {
      "Content-Type": mime[extname(asset)] || "application/octet-stream",
      "Content-Length": content.length,
      "Cache-Control": asset === "/index.html" ? "no-store" : "no-cache",
    });
    res.end(content);
  } catch {
    json(500);
  }
});
server.on("close", () => db.close());
if (import.meta.main) {
  const host = process.env.HOST || "127.0.0.1",
    port = Number(process.env.PORT || 3000);
  server.listen(port, host, () =>
    console.log("Фидем · http://" + host + ":" + port),
  );
}
