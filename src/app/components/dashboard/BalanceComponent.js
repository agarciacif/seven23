import { useSelector } from "react-redux";

import Box from "@mui/material/Box";

import "./BalanceComponent.scss";

// Split an amount in main part and dimmed part (decimals + symbol)
function splitAmount(value, currency, confidential, forceSign) {
  let main = Math.abs(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (confidential) {
    main = main.replace(/[0-9]/g, "█");
  }
  const sign = value < 0 ? "-" : forceSign ? "+" : "";
  const idx = Math.max(main.lastIndexOf(","), main.lastIndexOf("."));
  const integer = main.slice(0, idx);
  const decimals = main.slice(idx);
  const symbol = currency?.sign || "";
  return {
    before: sign,
    symbolBefore: currency?.after_amount ? "" : symbol,
    integer,
    decimals,
    symbolAfter: currency?.after_amount ? " " + symbol : "",
  };
}

export function Money({ value, currency, confidential, forceSign }) {
  const p = splitAmount(value, currency, confidential, forceSign);
  return (
    <span className="money">
      {p.before}
      {p.symbolBefore && <span className="dim">{p.symbolBefore}</span>}
      {p.integer}
      <span className="dim">
        {p.decimals}
        {p.symbolAfter}
      </span>
    </span>
  );
}

export default function BalanceComponent({
  label,
  balance,
  expenses,
  incomes,
  isLoading,
  variant = "widget", // "hero" | "widget"
}) {
  const isConfidential = useSelector((state) => state.app.isConfidential);
  const accountName = useSelector((state) => state.account?.name);
  const currency = useSelector((state) =>
    Array.isArray(state.currencies) && state.account
      ? state.currencies.find((c) => c.id === state.account.currency)
      : null,
  );

  const loading = (v) => isLoading || v == null || v === false || !currency;
  const hero = variant === "hero";

  return (
    <Box className={`balanceBlock ${hero ? "hero" : "widget"}`}>
      <div className="balanceLabel">
        {label}
        {hero && accountName ? ` · ${accountName}` : ""}
      </div>
      <div className="balanceValue">
        {loading(balance) ? (
          <span className="loading w120" />
        ) : (
          <Money
            value={balance}
            currency={currency}
            confidential={isConfidential}
          />
        )}
      </div>
      <div className="balanceDelta">
        <span className="dot green" />
        {loading(incomes) ? (
          <span className="loading w30" />
        ) : (
          <Money
            value={incomes}
            currency={currency}
            confidential={isConfidential}
            forceSign
          />
        )}
        <span className="dot red" />
        {loading(expenses) ? (
          <span className="loading w30" />
        ) : (
          <Money
            value={expenses}
            currency={currency}
            confidential={isConfidential}
          />
        )}
        {hero && <span className="period">· This month</span>}
      </div>
    </Box>
  );
}
