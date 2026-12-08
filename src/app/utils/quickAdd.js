import { dateIsValid, dateToString } from "./date";

const norm = (s) =>
  (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

/** Accept "3.5" and "3,5"; returns a string usable by parseFloat, or "". */
export function parseAmount(raw) {
  const s = (raw || "").trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(s) ? s : "";
}

/** Case/accent-insensitive match on category name. */
export function findCategory(categories, name) {
  const n = norm(name);
  return n ? (categories || []).find((c) => norm(c.name) === n) || null : null;
}

/** Parse /quick-add query params (URLSearchParams) into initial form values. */
export function parseQuickAdd(params, categories) {
  const date = params.get("date") || "";
  return {
    name: (params.get("name") || "").trim(),
    amount: parseAmount(params.get("amount")),
    category: findCategory(categories, params.get("category")),
    categoryName: params.get("category") || "",
    date:
      /^\d{4}-\d{2}-\d{2}$/.test(date) && dateIsValid(date)
        ? date
        : dateToString(new Date()),
    type: params.get("type") === "income" ? "income" : "expense",
    save: params.get("save") === "1",
  };
}
