import { incomeFromChanges, untilEndOfToday } from "./changeIncome";

const EUR = 1,
  USD = 2;
const changes = [
  {
    date: new Date(2026, 11, 3),
    local_currency: USD,
    local_amount: 100,
    new_currency: EUR,
    new_amount: 92,
  },
  {
    date: new Date(2026, 11, 5),
    local_currency: EUR,
    local_amount: 50,
    new_currency: USD,
    new_amount: 55,
  },
  {
    date: "2026-11-20",
    local_currency: USD,
    local_amount: 10,
    new_currency: EUR,
    new_amount: 9,
  },
];

describe("incomeFromChanges", () => {
  const dec = [new Date(2026, 11, 1), new Date(2026, 11, 31)];
  it("counts USD->EUR in its month only", () => {
    expect(incomeFromChanges(changes, EUR, ...dec)).toBe(92);
    expect(
      incomeFromChanges(
        changes,
        EUR,
        new Date(2026, 10, 1),
        new Date(2026, 10, 30),
      ),
    ).toBe(9);
  });
  it("ignores EUR->USD", () => {
    expect(incomeFromChanges([changes[1]], EUR, ...dec)).toBe(0);
  });
});

it("all-time sum covers every month", () => {
  expect(
    incomeFromChanges(changes, EUR, new Date(2000, 0, 1), new Date(2100, 0, 1)),
  ).toBe(101);
});

describe("untilEndOfToday", () => {
  it("excludes future-dated items, keeps later today", () => {
    const now = new Date(2026, 11, 8, 10, 0);
    const items = [
      { date: new Date(2026, 11, 7), amount: 1 },
      { date: new Date(2026, 11, 8, 22, 0), amount: 2 },
      { date: new Date(2026, 11, 9), amount: 4 },
    ];
    expect(untilEndOfToday(items, now).map((i) => i.amount)).toEqual([1, 2]);
  });
});
