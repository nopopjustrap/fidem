import { createRoot } from "react-dom/client";
import Shop from "./page";
import Orders from "./orders/page";
const admin = /^\/orders\/?$/.test(location.pathname);
if (admin) document.title = "Заявки | Фидем";
createRoot(document.getElementById("root")!).render(
  admin ? <Orders /> : <Shop />,
);
