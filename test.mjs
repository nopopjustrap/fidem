import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { DatabaseSync } from "node:sqlite";
test("Storefront, catalog, orders and manager access", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "fidem-test-"));
  process.env.DATA_DIR = dir;
  process.env.ADMIN_PASSWORD = randomUUID();
  const { server } = await import("./dist/server.mjs");
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((r) => server.close(r));
    rmSync(dir, { recursive: true, force: true });
  });
  const base = "http://127.0.0.1:" + server.address().port;
  const auth = {
    authorization:
      "Basic " +
      Buffer.from("admin:" + process.env.ADMIN_PASSWORD).toString("base64"),
  };
  const get = (url, headers = {}) => fetch(base + url, { headers });
  const send = (obj, patch = false, headers = {}) =>
    fetch(base + (patch ? "/orders/api" : "/api/orders"), {
      method: patch ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(obj),
    });
  for (const path of [
    "/",
    "/client.js",
    "/style.css",
    "/hero.webp",
    "/dh.webp",
    "/manrope800.ttf",
  ])
    assert.equal((await get(path)).status, 200, path);
  for (const path of [
    "/.env",
    "/data/orders.sqlite",
    "/server.mjs",
    "/package.json",
  ])
    assert.equal((await get(path)).status, 404, path);
  assert.equal((await get("/orders")).status, 401);
  assert.equal((await get("/orders/api")).status, 401);
  assert.equal((await get("/orders", auth)).status, 200);
  assert.equal((await get("/api/orders")).status, 405);
  const items = JSON.parse(readFileSync("app/variants.json", "utf8"));
  assert.equal(new Set(items.map((i) => i.sku)).size, 129);
  assert.equal(new Set(items.flatMap((i) => i.models)).size, 12);
  const v = items.find((i) => i.models.includes("LT40") && i.pr === "9/29");
  const order = {
    name: "Тест",
    phone: "+7 (000) 000-00-00",
    city: "Пенза",
    note: "",
    consent: true,
    kind: "Заказ",
    items: [{ sku: v.sku, length: v.mm, qty: 2 }],
  };
  for (const invalid of [
    { consent: false },
    { items: [] },
    { phone: "0" },
    { items: [{ sku: "invalid", qty: 1, length: 0 }] },
    { items: [{ sku: v.sku, qty: -10, length: v.mm }] },
  ])
    assert.equal((await send({ ...order, ...invalid })).status, 400);
  const r = await send(order);
  assert.equal(r.status, 201);
  const { id } = await r.json();
  const [stored] = await (await get("/orders/api", auth)).json();
  assert.equal(id, stored.id.slice(0, 8).toUpperCase());
  assert.ok(stored.items.includes(v.sku) && stored.items.includes("2 шт."));
  const patch = { id: stored.id, status: "В работе" };
  assert.equal((await send(patch, true)).status, 401);
  assert.equal((await send(patch, true, auth)).status, 200);
  const db = new DatabaseSync(join(dir, "orders.sqlite"), { readOnly: true });
  assert.equal(
    db.prepare("SELECT status FROM orders").get().status,
    patch.status,
  );
  db.close();
  for (const kind of ["Обратный звонок", "Подбор пилы", "Прайс-лист"]) {
    const response = await send({ ...order, kind, items: [] });
    assert.equal(response.status, 201);
    const { id } = await response.json();
    const records = await (await get("/orders/api", auth)).json();
    assert.ok(records.some(row => row.kind === kind && row.id.toUpperCase().startsWith(id)));
  }
});

test("Production requires manager access", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "fidem-config-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const password of ["", "short", " ".repeat(24)]) {
    const result = spawnSync(process.execPath, ["dist/server.mjs"], {
      env: { ...process.env, DATA_DIR: dir, PORT: "0", NODE_ENV: "production", ADMIN_PASSWORD: password },
      encoding: "utf8", timeout: 3000,
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /ADMIN_PASSWORD/);
  }
});
