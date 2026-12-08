import { summarizeChanges } from "./change";

const USD = { id: 1, sign: "$" };
const EUR = { id: 2, sign: "€" };
const ch = (l, la, n, na) => ({
  local_currency: l,
  local_amount: la,
  new_currency: n,
  new_amount: na,
});

test("single USD -> EUR change", () => {
  const s = summarizeChanges([ch(USD, 100, EUR, 92)], USD, EUR);
  expect(s).toMatchObject({
    from: USD,
    to: EUR,
    gave: 100,
    received: 92,
    rate: 0.92,
  });
});

test("opposite direction is excluded", () => {
  const s = summarizeChanges(
    [ch(USD, 100, EUR, 92), ch(USD, 100, EUR, 94), ch(EUR, 50, USD, 60)],
    USD,
    EUR,
  );
  expect(s).toMatchObject({ from: USD, to: EUR, gave: 200, received: 186 });
  expect(s.items).toHaveLength(2);
});

test("no changes", () => {
  expect(summarizeChanges([], USD, EUR)).toMatchObject({
    gave: 0,
    received: 0,
    rate: null,
  });
});

describe("bucketChanges", () => {
  const { bucketChanges } = require("./change");
  const c = (y, m, d, g, r) => ({
    date: new Date(y, m, d),
    local_amount: g,
    new_amount: r,
  });
  test("empty", () => expect(bucketChanges([])).toEqual([]));
  test("per day, same day summed", () => {
    const b = bucketChanges([
      c(2025, 0, 2, 10, 9),
      c(2025, 0, 1, 5, 4),
      c(2025, 0, 2, 20, 18),
    ]);
    expect(b.map((x) => [x.gave, x.received, x.count])).toEqual([
      [5, 4, 1],
      [30, 27, 2],
    ]);
  });
  test("per week when > 90 days", () => {
    // Mon 6 Jan and Wed 8 Jan 2025 share a week; 20 Apr is > 90 days later
    const b = bucketChanges([
      c(2025, 0, 6, 1, 1),
      c(2025, 0, 8, 2, 2),
      c(2025, 3, 20, 3, 3),
    ]);
    expect(b.map((x) => x.gave)).toEqual([3, 3]);
    expect(b[0].date).toEqual(new Date(2025, 0, 6));
  });
  test("per month when > 1 year", () => {
    const b = bucketChanges([
      c(2024, 0, 3, 1, 1),
      c(2024, 0, 28, 2, 2),
      c(2025, 5, 1, 4, 4),
    ]);
    expect(b.map((x) => x.gave)).toEqual([3, 4]);
    expect(b[0].date).toEqual(new Date(2024, 0, 1));
  });
});
