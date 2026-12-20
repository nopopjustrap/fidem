"use client";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ShoppingCart,
  Phone,
  LayoutGrid,
  SlidersHorizontal,
  Search,
  Menu,
  X,
  Plus,
  Minus,
  Trash2,
  Check,
  Headphones,
  ClipboardList,
  Heart,
} from "lucide-react";
import {
  blades,
  lines,
  profiles,
  thick,
  spec,
  itemText,
  validItem,
  kinds,
  type Blade,
  type Item,
} from "../app/catalog";
const nav = [
  ["Каталог", "catalog"],
  ["Профили зуба", "guide"],
  ["О проекте", "about"],
];
const slides = [
  {
    img: "hero.webp",
    a: "Ленточные пилы",
    b: "Wood-Mizer",
    text: "Посмотрите, как работает подбор по модели пилорамы, размерам полотна и породе древесины.",
    hot: "Закалённый зуб",
    desc: "Угол заточки выбирают под породу и состояние древесины.",
  },
  {
    img: "img_5124_24.jpg",
    a: "Подбор пилы",
    b: "по древесине",
    text: "Сравните три профиля зуба для разных пород и условий распиловки.",
    hot: "Профиль зуба",
    desc: "Для твёрдых пород рассмотрите профиль 7/34.",
  },
  {
    img: "blades.jpg",
    a: "Размеры пил",
    b: "и маркировка",
    text: "Изучите типоразмеры в каталоге и сравните выбранные полотна в демо-корзине.",
    hot: "Длина полотна",
    desc: "В каталоге размеры указаны в миллиметрах.",
  },
];
const unique = <T,>(v: T[]) => Array.from(new Set(v));
const models = unique(blades.flatMap((v) => v.models)).sort((a, b) =>
  a.localeCompare(b, "ru", { numeric: true }),
);
const dimensions = (v: Blade) => v.w + " × " + thick(v.th);
const numeric = (ns: number[]) =>
  unique(ns)
    .sort((a, b) => a - b)
    .map(String);
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/х|×/g, "x")
    .replace(/[\s-]/g, "")
    .replace(/\./g, ",");
const init = { model: "", profile: "", width: "", length: "", series: "" };
type Filters = typeof init;
type Series = (typeof lines)[number];
type Panel =
  | "menu"
  | "filter"
  | "pick"
  | "blade"
  | "cart"
  | "form"
  | "sent"
  | "saved"
  | "";
const fits = (v: Blade, f: Filters) =>
  (!f.model || v.models.includes(f.model)) &&
  (!f.profile || v.pr === f.profile) &&
  (!f.width || v.w === +f.width) &&
  (!f.length || v.mm === +f.length) &&
  (!f.series || v.series === f.series);
const getLine = (v: Blade) => lines.find((l) => l.name === v.series)!;
function Logo() {
  return (
    <a className="logo" href="#top">
      <img src="./public/favicon.svg" width="43" height="38" alt="" />
      ФИДЕМ
    </a>
  );
}
function Select({
  label,
  options,
  value,
  change,
  placeholder,
  render,
}: {
  label: string;
  options: string[];
  value: string;
  change: (v: string) => void;
  placeholder?: string;
  render?: (s: string) => string;
}) {
  return (
    <label>
      {label}
      <span className="select">
        <select value={value} onChange={(e) => change(e.target.value)}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o} value={o}>
              {render ? render(o) : o}
            </option>
          ))}
        </select>
        <ChevronDown size={17} />
      </span>
    </label>
  );
}
function Qty({ n, set }: { n: number; set: (n: number) => void }) {
  return (
    <div className="qty">
      <button
        type="button"
        disabled={n <= 1}
        onClick={() => set(n - 1)}
        aria-label="Уменьшить"
      >
        <Minus size={16} />
      </button>
      <input
        aria-label="Количество"
        type="number"
        min={1}
        max={9999}
        value={n || ""}
        onBlur={() => {
          if (!n) set(1);
        }}
        onChange={(e) =>
          set(Math.min(9999, Math.max(0, Math.floor(+e.target.value))))
        }
      />
      <button
        type="button"
        aria-label="Увеличить"
        disabled={n >= 9999}
        onClick={() => set(n + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
function Drawer({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <div className="row drawerhead">
          <h2>{title}</h2>
          <button className="icon" aria-label="Закрыть" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Picker({
  options,
  add,
  all,
}: {
  options: Blade[];
  add: (i: Item) => void;
  all: () => void;
}) {
  const line = getLine(options[0]);
  const [len, L] = useState(options[0].mm),
    [sku, S] = useState(options[0].sku),
    [qty, Q] = useState(1),
    [custom, C] = useState(""),
    [img, I] = useState(false);
  const cur = options.find((v) => v.sku === sku)!,
    pool = options.filter((v) => v.mm === len),
    dims = unique(pool.map(dimensions)),
    pr = unique(
      pool.filter((v) => dimensions(v) === dimensions(cur)).map((v) => v.pr),
    );
  const i = { sku, length: len || Number(custom), qty };
  return (
    <div className="stack">
      <button
        className="preview"
        onClick={() => I(!img)}
        aria-label="Сменить изображение"
      >
        <img
          src={"./public/" + (img ? line.detail : line.pic)}
          alt={line.name}
        />
        <span>{img ? "Общий вид" : "Посмотреть зубья"}</span>
      </button>
      <p>{line.desc}</p>
      <small>
        Общий вид приведён для примера. Внешний вид и упаковка могут отличаться.
      </small>
      <Select
        label="Длина полотна"
        options={numeric(options.map((v) => v.mm))}
        value={String(len)}
        change={(s) => {
          L(+s);
          S(options.find((v) => v.mm === +s)!.sku);
        }}
        render={(s) => (+s ? s + " мм" : "Своя длина или подбор")}
      />
      {!len && (
        <label>
          Ваша длина, мм
          <input
            placeholder="Длина не указана"
            type="number"
            min={500}
            max={30000}
            value={custom}
            onChange={(e) => C(e.target.value)}
          />
        </label>
      )}
      <div className="pair">
        <Select
          label="Ширина × толщина, мм"
          options={dims}
          value={dimensions(cur)}
          change={(s) => S(pool.find((v) => dimensions(v) === s)!.sku)}
        />
        <Select
          label="Профиль зуба"
          options={pr}
          value={cur.pr}
          change={(s) =>
            S(
              pool.find((v) => dimensions(v) === dimensions(cur) && v.pr === s)!
                .sku,
            )
          }
        />
      </div>
      <div className="summary">
        <b>{cur.sku}</b>
        <br />
        {profiles[cur.pr]}
        {cur.models.length > 0 && (
          <>
            <br />
            Станки Wood-Mizer · {cur.models.join(", ")}
          </>
        )}
        <br />
        {cur.mm
          ? "Данные из каталога производителя."
          : "Артикул из каталога «Фидем»."}
      </div>
      {options.length !==
        blades.filter((v) => v.series === line.name).length && (
        <button className="textlink" onClick={all}>
          Показать все размеры серии
        </button>
      )}
      <div className="row">
        <strong>Количество</strong>
        <Qty n={qty} set={Q} />
      </div>
      {!validItem(i) && (
        <p role="alert">Проверьте длину в миллиметрах и количество.</p>
      )}
      <button
        className="btn orange"
        disabled={!validItem(i)}
        onClick={() => add(i)}
      >
        <ShoppingCart size={20} />
        Добавить в корзину
      </button>
    </div>
  );
}
const guide = [
  [
    "10/30",
    "Универсальный профиль",
    "Подходит для хвойных и лиственных пород. Начните с него, если часто меняете древесину.",
  ],
  [
    "7/34",
    "Твёрдые породы",
    "Для плотной древесины, например дуба и ясеня, рассмотрите меньший передний угол.",
  ],
  [
    "9/29",
    "Мёрзлая древесина",
    "Зимний профиль для распиловки промёрзших брёвен. Также применяется для твёрдых пород.",
  ],
];
function Guide({ apply }: { apply: (pr: string) => void }) {
  const [active, A] = useState(0),
    root = useRef<HTMLElement>(null);
  useEffect(() => {
    const els = root.current!.querySelectorAll("article");
    const observer = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) A(Number(e.target.getAttribute("data-n")));
        }),
      { rootMargin: "-38% 0px -38% 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  const [front, back] = guide[active][0]
    .split("/")
    .map((angle) => Math.tan((+angle * Math.PI) / 180));
  const strip =
    "M-60 39 " +
    Array.from(
      { length: 5 },
      (_, i) =>
        " l" +
        -42 * front +
        " 42 c" +
        (-10 + 42 * front) +
        " 49 " +
        (8 + 42 * front) +
        " 54 " +
        (39 + 42 * front) +
        " " +
        (141 * back - 42) +
        " l141 " +
        -141 * back,
    ).join(" ") +
    " V181 H-60Z";
  return (
    <section id="guide" ref={root}>
      <div className="wrap story">
        <div className="sticky">
          <span className="eyebrow">Профили зуба</span>
          <div className="degrees" key={active}>
            {guide[active][0]}
            <sup>°</sup>
          </div>
          <svg viewBox="0 0 620 180" className="teeth" aria-hidden="true">
            <defs>
              <linearGradient id="steel" x2="90%" y2="35%">
                <stop stopColor="#777" />
                <stop offset=".35" stopColor="#eaeaea" />
                <stop offset=".64" stopColor="#8e8f91" />
                <stop offset="1" stopColor="#dadada" />
              </linearGradient>
            </defs>
            <g key={active}>
              <path
                d={strip}
                fill="url(#steel)"
                stroke="#eee"
                strokeWidth="1.5"
              />
            </g>
            <g
              transform="translate(300 39)"
              fill="none"
              stroke="#ff701d"
              strokeWidth="2"
            >
              <path
                d="M0 -34V125M-166 0H107"
                strokeDasharray="5 6"
                opacity=".8"
              />
              <path d={"M" + -155 * front + " 155L0 0 L-151 " + 151 * back} />
              <circle r="5" fill="#ff701d" />
            </g>
          </svg>
          <p>Первое число обозначает передний угол зуба, второе — задний.</p>
        </div>
        <div>
          {guide.map(([pr, title, copy], j) => (
            <article data-n={j} key={pr}>
              <span>{pr}°</span>
              <h3>{title}</h3>
              <p>{copy}</p>
              <button className="linebtn" onClick={() => apply(pr)}>
                Показать пилы {pr}
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
export default function Shop() {
  const [slide, show] = useState(0),
    [tip, T] = useState(false),
    [panel, P] = useState<Panel>(""),
    [options, O] = useState<Blade[]>([]),
    [version, V] = useState(0);
  const [query, search] = useState(""),
    [filter, F] = useState(init),
    [draft, D] = useState(init),
    [cart, B] = useState<Item[]>([]),
    [saved, H] = useState<string[]>([]),
    [ready, R] = useState(false);
  const hero = useRef<HTMLElement>(null),
    start = useRef(0);
  useEffect(() => {
    try {
      const items = JSON.parse(
        localStorage.getItem("fidem-demo-items") || "[]",
      );
      if (Array.isArray(items)) B(items.filter(validItem));
      const fav = JSON.parse(localStorage.getItem("fidem-demo-fav") || "[]");
      if (Array.isArray(fav))
        H(fav.filter((n) => lines.some((l) => l.name === n)));
    } catch {}
    R(true);
    function scroll() {
      hero.current?.style.setProperty(
        "--shift",
        Math.min(700, Math.max(0, window.scrollY)) * 0.2 + "px",
      );
    }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      window.addEventListener("scroll", scroll, { passive: true });
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            observer.unobserve(e.target);
          }
        }),
      { threshold: 0.04 },
    );
    document.querySelectorAll(".reveal").forEach((e) => observer.observe(e));
    return () => {
      window.removeEventListener("scroll", scroll);
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("fidem-demo-items", JSON.stringify(cart));
        localStorage.setItem("fidem-demo-fav", JSON.stringify(saved));
      } catch {}
  }, [cart, ready, saved]);
  const cur = slides[slide],
    qty = cart.reduce((a, i) => a + i.qty, 0);
  const results = blades.filter(
    (v) =>
      fits(v, filter) &&
      (norm(
        [v.series, v.sku, v.mm || "", dimensions(v), v.pr, ...v.models].join(
          " ",
        ),
      ).includes(norm(query)) ||
        query
          .trim()
          .split(/\s+/)
          .every((term) =>
            norm(
              [
                v.series,
                v.sku,
                v.mm || "",
                dimensions(v),
                v.pr,
                ...v.models,
              ].join(" "),
            ).includes(norm(term)),
          )),
  );
  const found = lines.filter((l) => results.some((v) => v.series === l.name)),
    matches = blades.filter((v) => fits(v, draft));
  function go(id = "catalog") {
    P("");
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
  }
  function apply(f: Filters) {
    F(f);
    search("");
    go();
  }
  function changeSlide(n: number) {
    T(false);
    show((n + slides.length) % slides.length);
  }
  function pick() {
    D(init);
    P("pick");
  }
  function open(line: Series, arr = blades) {
    O(arr.filter((b) => b.series === line.name));
    V((x) => x + 1);
    P("blade");
  }
  function add(i: Item) {
    const found = cart.find((j) => j.sku === i.sku && j.length === i.length);
    B(
      found
        ? cart.map((j) =>
            j === found ? { ...j, qty: Math.min(9999, j.qty + i.qty) } : j,
          )
        : [...cart, i],
    );
    P("cart");
  }
  const titles = {
    menu: "Меню",
    pick: "Подбор пилы",
    filter: "Фильтры",
    blade: options[0]?.series || "",
    cart: "Корзина",
    form: "Демо",
    sent: "Демо",
    saved: "Избранное",
  };
  const chosen = Object.values(filter).filter(Boolean).length;
  const menu = nav.map(([title, id]) => (
    <a key={id} href={"#" + id} onClick={() => P("")}>
      {title}
    </a>
  ));
  const favorite = (line: Series) => (
    <button
      className={"favorite icon " + (saved.includes(line.name) ? "on" : "")}
      aria-label={"Избранное · " + line.name}
      aria-pressed={saved.includes(line.name)}
      onClick={() =>
        H(
          saved.includes(line.name)
            ? saved.filter((x) => x !== line.name)
            : [...saved, line.name],
        )
      }
    >
      <Heart size={21} />
    </button>
  );
  return (
    <div id="top">
      <header>
        <div className="wrap bar">
          <Logo />
          <nav>{menu}</nav>
          <span className="demo">Демо</span>
          <div className="actions">
            <button
              className="icon"
              aria-label="Избранное"
              onClick={() => P("saved")}
            >
              <Heart />
              {saved.length > 0 && <sup>{saved.length}</sup>}
            </button>
            <button
              className="icon cartIcon"
              aria-label="Корзина"
              onClick={() => P("cart")}
            >
              <ShoppingCart />
              <sup>{qty}</sup>
            </button>
            <button
              className="icon mobile"
              aria-label="Меню"
              onClick={() => P("menu")}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <main>
        <section
          className={"hero slide" + slide}
          ref={hero}
          onTouchStart={(e) => (start.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const delta = start.current - e.changedTouches[0].clientX;
            if (Math.abs(delta) > 75) changeSlide(slide + Math.sign(delta));
          }}
        >
          <div className="scene">
            <img
              key={cur.img}
              src={"./public/" + cur.img}
              alt=""
              fetchPriority="high"
            />
          </div>
          <div className="wrap heroContent">
            <div className="copy" key={slide} aria-live="polite">
              <h1>
                {cur.a}
                <br />
                <em>{cur.b}</em>
              </h1>
              <p>{cur.text}</p>
              <div className="ctas">
                <button
                  className="btn orange"
                  onClick={() => (slide === 1 ? go("guide") : go())}
                >
                  <LayoutGrid size={19} />
                  {slide === 1 ? "Сравнить профили" : "Смотреть каталог"}
                </button>
                <button className="btn outline" onClick={pick}>
                  {slide === 2 ? (
                    <ClipboardList size={20} />
                  ) : (
                    <SlidersHorizontal size={19} />
                  )}
                  Подобрать пилу
                </button>
              </div>
            </div>
            <div className="spot">
              <button
                aria-label={cur.hot}
                aria-expanded={tip}
                onClick={() => T(!tip)}
              >
                {tip ? <X size={20} /> : <Plus size={21} />}
              </button>
              {tip && (
                <div>
                  <b>{cur.hot}</b>
                  <p>{cur.desc}</p>
                </div>
              )}
            </div>
            <div className="slideControls row">
              <div className="dashes">
                {slides.map((s, i) => (
                  <button
                    key={i}
                    className={i === slide ? "current" : ""}
                    aria-label={"Слайд " + (i + 1)}
                    onClick={() => changeSlide(i)}
                  />
                ))}
              </div>
              <div className="rounds">
                <button
                  aria-label="Предыдущий слайд"
                  onClick={() => changeSlide(slide - 1)}
                >
                  <ChevronLeft />
                </button>
                <button
                  aria-label="Следующий слайд"
                  onClick={() => changeSlide(slide + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            </div>
          </div>
        </section>
        <section className="wrap catalog" id="catalog">
          <div className="row heading">
            <h2>Каталог пил</h2>
            <div className="tools">
              <label className="search">
                <Search size={20} />
                <input
                  aria-label="Поиск по каталогу"
                  type="search"
                  value={query}
                  placeholder="Серия, артикул или станок"
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <button
                className="btn light"
                onClick={() => {
                  D(filter);
                  P("filter");
                }}
              >
                <SlidersHorizontal size={18} />
                Фильтры {chosen || ""}
              </button>
            </div>
          </div>
          {(chosen > 0 || query) && (
            <div className="chips">
              <span>Вариантов — {results.length}</span>
              {Object.entries(filter)
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <button key={k} onClick={() => F({ ...filter, [k]: "" })}>
                    {v}
                    {["length", "width"].includes(k) ? " мм" : ""}
                    <X size={15} />
                  </button>
                ))}
              <button
                onClick={() => {
                  search("");
                  F(init);
                }}
              >
                Сбросить всё
              </button>
            </div>
          )}
          <div className="grid">
            {found.map((line, i) => {
              const items = results.filter((v) => v.series === line.name);
              return (
                <article
                  className="card"
                  key={line.name}
                  style={{ animationDelay: i * 55 + "ms" }}
                >
                  <div className="photo">
                    <button
                      className="openpic"
                      aria-label={"Открыть " + line.name}
                      onClick={() => open(line, items)}
                    >
                      <img alt={line.name} src={"./public/" + line.pic} />
                    </button>
                    <span className="tag">{line.label}</span>
                    {favorite(line)}
                  </div>
                  <div className="info">
                    <h3>
                      <button onClick={() => open(line, items)}>
                        {line.name}
                      </button>
                    </h3>
                    <p>{line.desc}</p>
                    <div className="details">
                      <div>
                        Ширина{" "}
                        <b>{numeric(items.map((v) => v.w)).join(", ")} мм</b>
                      </div>
                      <div>
                        Профиль зуба{" "}
                        <b>{unique(items.map((v) => v.pr)).join(" · ")}</b>
                      </div>
                    </div>
                    <button
                      className="btn dark"
                      onClick={() => open(line, items)}
                    >
                      Выбрать размер
                    </button>
                  </div>
                </article>
              );
            })}
            {!found.length && (
              <div className="empty">
                <h3>Совпадений нет</h3>
                <p>Попробуйте другую серию или сбросьте параметры.</p>
                <button className="btn dark" onClick={() => apply(init)}>
                  Все пилы
                </button>
              </div>
            )}
            <article className="consult">
              <SlidersHorizontal size={36} />
              <h3>Как выбрать профиль?</h3>
              <p>
                Сравните геометрию зубьев для мягкой, твёрдой и мёрзлой
                древесины.
              </p>
              <button className="btn orange" onClick={() => go("guide")}>
                Сравнить профили
              </button>
            </article>
          </div>
        </section>
        <Guide apply={(profile) => apply({ ...init, profile })} />
        <section id="about" className="wrap split reveal">
          <div className="aboutImg">
            <img
              loading="lazy"
              src="./public/30258560055359869_e9.jpg"
              alt="Ленточные пилы у производства Wood-Mizer"
            />
          </div>
          <div>
            <span className="eyebrow">О проекте</span>
            <h2>Демо каталога</h2>
            <p>
              Интерактивный прототип интерфейса «Фидем». В каталоге 129
              вариантов полотен и подбор по 12 моделям пилорам.
            </p>
            <p>
              Избранное и тестовая корзина сохраняются в этом браузере. Приём
              заказов и оплата отключены.
            </p>
            <a
              className="btn dark"
              href="https://github.com/nopopjustrap/fidem"
            >
              Проект на GitHub
            </a>
          </div>
        </section>
      </main>
      {panel && (
        <Drawer
          key={panel}
          title={titles[panel]}
          close={() => {
            P("");
          }}
        >
          {panel === "menu" && <div className="stack mobilemenu">{menu}</div>}
          {(panel === "filter" || panel === "pick") && (
            <div className="stack">
              {panel === "pick" && (
                <p>
                  Выберите модель Wood-Mizer и тип древесины. Если модель
                  неизвестна, подберите полотно по размерам.
                </p>
              )}
              <Select
                label="Модель пилорамы"
                options={models}
                placeholder="Все модели"
                value={draft.model}
                change={(model) => D({ ...draft, model })}
              />
              <Select
                label={
                  panel === "pick" ? "Древесина и профиль зуба" : "Профиль зуба"
                }
                options={Object.keys(profiles)}
                placeholder="Все профили"
                render={(v) => profiles[v] + " · " + v}
                value={draft.profile}
                change={(profile) => D({ ...draft, profile })}
              />
              <div className="pair">
                <Select
                  label="Ширина, мм"
                  options={numeric(blades.map((v) => v.w))}
                  value={draft.width}
                  placeholder="Любая"
                  change={(width) => D({ ...draft, width })}
                />
                <Select
                  label="Длина, мм"
                  options={numeric(blades.map((v) => v.mm).filter(Boolean))}
                  placeholder="Любая"
                  value={draft.length}
                  change={(length) => D({ ...draft, length })}
                />
              </div>
              <Select
                label="Серия"
                placeholder="Все серии"
                options={lines.map((l) => l.name)}
                value={draft.series}
                change={(series) => D({ ...draft, series })}
              />
              <div className="summary" aria-live="polite">
                {matches.length ? (
                  <>
                    <b>Вариантов — {matches.length}</b>
                    <br />
                    {unique(matches.map((v) => v.series)).join(", ")}
                  </>
                ) : (
                  <>Нет точного совпадения. Измените параметры.</>
                )}
              </div>
              <button
                className="btn orange"
                disabled={!matches.length}
                onClick={() => apply(draft)}
              >
                Показать пилы
              </button>
              <button className="textlink" onClick={() => D(init)}>
                Сбросить параметры
              </button>
            </div>
          )}
          {panel === "blade" && (
            <Picker
              key={version}
              options={options}
              add={add}
              all={() => open(getLine(options[0]))}
            />
          )}
          {panel === "saved" && (
            <div className="stack">
              {!saved.length ? (
                <p>Сохраняйте серии по значку сердца в каталоге.</p>
              ) : (
                lines
                  .filter((l) => saved.includes(l.name))
                  .map((l) => (
                    <div key={l.name} className="row saved">
                      <button onClick={() => open(l)}>
                        <img alt="" src={"./public/" + l.pic} />
                        {l.name}
                      </button>
                      {favorite(l)}
                    </div>
                  ))
              )}
              <button className="btn dark" onClick={() => go()}>
                В каталог
              </button>
            </div>
          )}
          {panel === "cart" && (
            <div className="stack">
              {!cart.length ? (
                <div className="empty">
                  <ShoppingCart size={44} />
                  <h3>В корзине пока пусто</h3>
                  <p>Выберите полотно и добавьте нужное количество.</p>
                </div>
              ) : (
                <>
                  {cart.map((i, idx) => {
                    const v = blades.find((x) => x.sku === i.sku)!,
                      l = getLine(v);
                    return (
                      <div className="cartrow" key={i.sku + "_" + i.length}>
                        <img src={"./public/" + l.pic} alt="" />
                        <div>
                          <h3>{l.name}</h3>
                          <small>{i.sku}</small>
                          <p>
                            {spec(v)}
                            <br />
                            {i.length
                              ? "Длина " + i.length + " мм"
                              : "Длина не указана"}
                          </p>
                          <Qty
                            n={i.qty}
                            set={(qty) =>
                              B(
                                cart.map((t, j) =>
                                  idx === j ? { ...t, qty } : t,
                                ),
                              )
                            }
                          />
                        </div>
                        <button
                          className="icon"
                          aria-label="Удалить из корзины"
                          onClick={() => B(cart.filter((_, j) => j !== idx))}
                        >
                          <Trash2 size={19} />
                        </button>
                      </div>
                    );
                  })}
                  <div className="row">
                    <strong>Всего {qty} шт.</strong>
                  </div>
                  <p>Демонстрационная корзина. Данные не отправляются.</p>
                  <button className="btn dark" onClick={() => B([])}>
                    Очистить корзину
                  </button>
                </>
              )}
              <button className="btn light" onClick={() => go()}>
                {cart.length ? "Продолжить выбор" : "Смотреть каталог"}
              </button>
            </div>
          )}
        </Drawer>
      )}
    </div>
  );
}
import { createRoot } from "react-dom/client";
createRoot(document.getElementById("root")!).render(<Shop />);
