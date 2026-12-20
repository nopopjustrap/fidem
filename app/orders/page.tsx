"use client";
import { useEffect, useState } from "react";
import { statuses } from "../catalog";
type Order = {
  id: string;
  name: string;
  created: number;
  phone: string;
  city: string;
  kind: string;
  note: string;
  items: string;
  status: string;
};
export default function Orders() {
  const [list, set] = useState<Order[]>([]),
    [message, msg] = useState("Загружаем заявки…"),
    [filter, choose] = useState(""),
    [busy, wait] = useState(false);
  async function load() {
    wait(true);
    try {
      const r = await fetch("/orders/api", { cache: "no-store" });
      if (r.status === 403) {
        msg("Этот раздел доступен только владельцу сайта.");
        set([]);
        return;
      }
      if (!r.ok) throw Error();
      set(await r.json());
      msg("");
    } catch {
      msg("Не удалось загрузить заявки. Попробуйте обновить список.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function update(id: string, status: string) {
    wait(true);
    try {
      if (
        !(
          await fetch("/orders/api", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, status }),
          })
        ).ok
      )
        throw Error();
      set(list.map((o) => (o.id === id ? { ...o, status } : o)));
      msg("");
    } catch {
      msg("Не удалось изменить статус. Обновите список.");
    } finally {
      wait(false);
    }
  }
  const shown = list.filter((o) => !filter || o.status === filter);
  return (
    <main className="wrap admin">
      <a href="/">В магазин «Фидем»</a>
      <h1>Заявки</h1>
      <div className="row">
        <select
          aria-label="Статус"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">Все статусы</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button className="dark btn" disabled={busy} onClick={load}>
          Обновить
        </button>
      </div>
      <p role="status">
        {message ||
          (!shown.length
            ? "Заявок пока нет"
            : "Заявок в списке — " + shown.length)}
      </p>
      {shown.map((o) => (
        <article key={o.id}>
          <div className="row">
            <h3>
              {o.kind} №{o.id.slice(0, 8).toUpperCase()}
            </h3>
            <select
              disabled={busy}
              aria-label="Изменить статус"
              value={o.status}
              onChange={(e) => update(o.id, e.target.value)}
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <small>
            {new Date(o.created).toLocaleString("ru-RU", {
              timeZone: "Europe/Moscow",
            })}{" "}
            МСК
          </small>
          <p>
            {o.name} · <a href={"tel:" + o.phone}>{o.phone}</a> {o.city}
          </p>
          <p>{o.items}</p>
          <p>{o.note}</p>
        </article>
      ))}
    </main>
  );
}
