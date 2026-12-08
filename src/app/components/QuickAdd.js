import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useSearchParams } from "react-router-dom";

import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import TransactionActions from "../actions/TransactionActions";
import { Amount } from "./currency/Amount";
import AutoCompleteSelectField from "./forms/AutoCompleteSelectField";
import LayoutFullWidth from "./layout/LayoutFullWidth";
import { findCategory, parseQuickAdd } from "../utils/quickAdd";

const pill = {
  borderRadius: 9999,
  height: 56,
  textTransform: "none",
  fontWeight: 500,
  fontSize: 17,
};

export default function QuickAdd() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const account = useSelector((state) => state.account);
  const categories = useSelector((state) => state.categories?.list);
  // TransactionActions share one worker.onmessage: saving while the startup
  // refresh is in flight loses the reply, so auto-save waits for transactions.
  const ready = useSelector((state) => Boolean(state.transactions));
  const currency = useSelector(
    (state) =>
      state.currencies.find((c) => c.id === state.user.lastCurrencyUsed) ||
      state.currencies.find((c) => c.id === state.account.currency),
  );

  const initial = useRef(parseQuickAdd(params, categories)).current;
  const [name, setName] = useState(initial.name);
  const [amount, setAmount] = useState(initial.amount);
  // Categories load asynchronously after a reload: resolve the name reactively
  // until the user picks one.
  const matched = findCategory(categories, initial.categoryName);
  const [picked, setCategory] = useState(undefined);
  const category = picked !== undefined ? picked : matched;
  const [date, setDate] = useState(initial.date);
  const [error, setError] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [saved, setSaved] = useState(null);
  const autoSaved = useRef(false);

  const save = (values) => {
    const err = {
      name: !values.name ? "This field is required" : undefined,
      amount: !values.amount ? "Enter a valid amount" : undefined,
      date: !/^\d{4}-\d{2}-\d{2}$/.test(values.date)
        ? "Invalid date format"
        : undefined,
    };
    if (err.name || err.amount || err.date || !currency) {
      setError(err);
      return;
    }
    setError({});
    setIsLoading(true);
    // Same object shape as TransactionForm
    const transaction = {
      id: null,
      account: account.id,
      name: values.name,
      date: values.date,
      local_amount:
        initial.type == "income"
          ? parseFloat(values.amount)
          : -parseFloat(values.amount),
      local_currency: currency.id,
      isPending: false,
      category: values.category ? values.category.id : null,
      notes: null,
    };
    dispatch(TransactionActions.create(transaction, false))
      .then(() => setSaved(transaction))
      .catch((e) => setError(e && typeof e === "object" ? e : {}))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    if (!initial.save || autoSaved.current || !matched || !ready) {
      return;
    }
    autoSaved.current = true;
    // Drop save=1 from the URL so a reload doesn't save twice.
    const next = new URLSearchParams(params);
    next.delete("save");
    navigate({ search: next.toString() }, { replace: true });
    if (initial.name && initial.amount) {
      save({ ...initial, category: matched });
    }
  }, [matched, ready]);

  const addAnother = () => {
    setSaved(null);
    setName("");
    setAmount("");
    navigate({ search: "" }, { replace: true });
  };

  return (
    <LayoutFullWidth>
      <Stack
        spacing={2}
        sx={{ maxWidth: 480, margin: "0 auto", padding: "40px 20px" }}
      >
        <Typography variant="h4" sx={{ fontWeight: 700 }}>
          {saved ? "Saved ✓" : "Quick add"}
        </Typography>
        {saved ? (
          <>
            <Typography variant="h6" id="cy_quick_saved">
              {saved.name}{" "}
              <Amount
                value={saved.local_amount}
                currency={currency}
                style="balance"
              />
            </Typography>
            <Button variant="contained" sx={pill} onClick={addAnother}>
              Add another
            </Button>
            <Button sx={pill} onClick={() => navigate("/dashboard")}>
              Open app
            </Button>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({ name, amount, category, date });
            }}
          >
            <Stack spacing={2}>
              <TextField
                label="Name"
                value={name}
                disabled={isLoading}
                onChange={(e) => setName(e.target.value)}
                error={Boolean(error.name)}
                helperText={error.name}
              />
              <TextField
                label="Amount"
                value={amount}
                disabled={isLoading}
                slotProps={{ htmlInput: { lang: "en", inputMode: "decimal" } }}
                onChange={(e) => setAmount(e.target.value.replace(",", "."))}
                error={Boolean(error.amount)}
                helperText={error.amount}
              />
              <AutoCompleteSelectField
                label="Category"
                disabled={isLoading}
                value={category}
                values={categories || []}
                onChange={setCategory}
                helperText={
                  !category && initial.categoryName
                    ? `Category "${initial.categoryName}" not found`
                    : undefined
                }
              />
              <TextField
                label="Date"
                type="date"
                value={date}
                disabled={isLoading}
                onChange={(e) => setDate(e.target.value)}
                error={Boolean(error.date)}
                helperText={error.date}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={isLoading || !ready}
                sx={pill}
              >
                {initial.type == "income" ? "Save income" : "Save expense"}
              </Button>
            </Stack>
          </form>
        )}
      </Stack>
    </LayoutFullWidth>
  );
}
