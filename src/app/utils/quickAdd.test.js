import { findCategory, parseAmount, parseQuickAdd } from "./quickAdd";

const cats = [
  { id: 1, name: "Comida" },
  { id: 2, name: "Café" },
];

describe("quickAdd", () => {
  it("parses amounts with comma or dot", () => {
    expect(parseAmount("3,5")).toBe("3.5");
    expect(parseAmount("3.5")).toBe("3.5");
    expect(parseAmount("abc")).toBe("");
    expect(parseAmount("")).toBe("");
  });
  it("matches categories ignoring case and accents", () => {
    expect(findCategory(cats, "comida").id).toBe(1);
    expect(findCategory(cats, "CAFE").id).toBe(2);
    expect(findCategory(cats, "nope")).toBeNull();
  });
  it("parses params, defaults date and type", () => {
    const p = parseQuickAdd(
      new URLSearchParams(
        "name=Bus&amount=2,25&category=comida&date=2026-01-02&type=income&save=1",
      ),
      cats,
    );
    expect(p).toMatchObject({
      name: "Bus",
      amount: "2.25",
      date: "2026-01-02",
      type: "income",
      save: true,
    });
    expect(p.category.id).toBe(1);
    const d = parseQuickAdd(new URLSearchParams("date=bad"), cats);
    expect(d.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(d.type).toBe("expense");
    expect(d.save).toBe(false);
  });
});
