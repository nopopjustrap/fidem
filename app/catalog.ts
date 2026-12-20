import variants from "./variants.json";
export const blades = variants;
export type Blade = (typeof variants)[number];
export const lines = [
  {
    name: "DoubleHard",
    pic: "dh.webp",
    detail: "double_web.png",
    label: "Универсальная",
    desc: "Для мягкой, твёрдой и мёрзлой древесины. Зубья с индукционной закалкой выдерживают повторные заточки.",
  },
  {
    name: "MaxFLEX",
    pic: "mf.webp",
    detail: "max_web.png",
    label: "Повышенный ресурс",
    desc: "Пружинная сталь хорошо переносит многократные изгибы на шкивах. Подходит для длительных рабочих смен.",
  },
  {
    name: "Timbery",
    pic: "tu.webp",
    detail: "photo.png",
    label: "Базовая серия",
    desc: "Для повседневной распиловки. Зубья уже закалены, заточены и разведены, полотно готово к установке.",
  },
  {
    name: "BiMETAL",
    pic: "blade_24.jpg",
    detail: "bimetal_1_11.jpg",
    label: "По запросу",
    desc: "Биметаллическое полотно для интенсивной работы с твёрдыми и абразивными породами древесины.",
  },
  {
    name: "ExtraCut",
    pic: "sawmill-blades_1_2.jpg",
    detail: "extracut_4_2.jpg",
    label: "По запросу",
    desc: "На каждом третьем зубе наплавка Stellite®. Она помогает удалять опилки и получать более гладкую поверхность.",
  },
];
export const profiles: Record<string, string> = {
  "10/30": "Универсальный",
  "9/29": "Мёрзлая древесина",
  "7/34": "Твёрдая древесина",
};
export const thick = (n: number) => (n / 100).toFixed(2).replace(".", ",");
export const spec = (v: Blade) => v.w + " × " + thick(v.th) + " мм · " + v.pr;
export type Item = { sku: string; length: number; qty: number };
export const itemText = (i: Item) => {
  const b = blades.find((v) => v.sku === i.sku)!;
  return (
    b.series +
    " · " +
    b.sku +
    " · " +
    spec(b) +
    " · " +
    (i.length ? i.length + " мм" : "Длину уточнить") +
    " · " +
    i.qty +
    " шт."
  );
};
export const statuses = [
  "Новая",
  "В работе",
  "Согласована",
  "Завершена",
  "Отменена",
] as const;
export const kinds = [
  "Заказ",
  "Обратный звонок",
  "Подбор пилы",
  "Прайс-лист",
] as const;
export function validItem(i: Item) {
  const b = blades.find((v) => v.sku === i?.sku);
  return (
    !!b &&
    Number.isInteger(i.qty) &&
    i.qty > 0 &&
    i.qty <= 9999 &&
    Number.isInteger(i.length) &&
    (b.mm
      ? b.mm === i.length
      : i.length === 0 || (i.length >= 500 && i.length <= 30000))
  );
}
