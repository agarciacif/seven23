import { stringToDate } from "./date";

// Money exchanged INTO the account currency counts as income of its month.
// Returned as pseudo-transactions so statistics can aggregate them like incomes.
export function changeIncomes(changes, accountCurrencyId) {
  return (changes || [])
    .filter(
      (c) => c.new_currency === accountCurrencyId && Number(c.new_amount) > 0,
    )
    .map((c) => ({
      date: c.date instanceof Date ? c.date : stringToDate(c.date),
      amount: Number(c.new_amount), // stored as string
      category: null,
      isPending: false,
    }));
}

export function incomeFromChanges(changes, accountCurrencyId, start, end) {
  return changeIncomes(changes, accountCurrencyId)
    .filter((i) => i.date >= start && i.date <= end)
    .reduce((sum, i) => sum + i.amount, 0);
}

// Keep only items dated up to the end of today (future-dated ones are not yet realised).
export function untilEndOfToday(items, now = new Date()) {
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  return items.filter((i) => i.date <= end);
}
