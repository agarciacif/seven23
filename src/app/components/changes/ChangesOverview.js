import "../Dashboard.scss";
import "../dashboard/BalanceComponent.scss";
import "./ChangeList.scss";
import "./ChangesOverview.scss";

import moment from "moment";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";

import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";

import AppActions from "../../actions/AppActions";
import ChangeActions from "../../actions/ChangeActions";
import { changeRate, summarizeChanges } from "../../utils/change";
import ChangeBarsGraph from "../charts/ChangeBarsGraph";
import { Money } from "../dashboard/BalanceComponent";
import DashboardLayout from "../layout/DashboardLayout";
import ChangeForm from "./ChangeForm";

const PERIODS = {
  "1M": [1, "months"],
  "6M": [6, "months"],
  "1Y": [1, "years"],
};

const fmt = (v, c) =>
  `${c.after_amount ? "" : c.sign + " "}${v.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}${c.after_amount ? " " + c.sign : ""}`;

const initials = (t) =>
  t
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

export default function ChangesOverview() {
  const dispatch = useDispatch();
  const changes = useSelector((state) => state.changes);
  const confidential = useSelector((state) => state.app.isConfidential);
  const main = useSelector((state) =>
    state.currencies.find((c) => c.id === state.account.currency),
  );
  const [list, setList] = useState(null);
  const [period, setPeriod] = useState(null);

  useEffect(() => {
    if (changes) {
      dispatch(ChangeActions.process(null))
        .then((r) => setList(r.list))
        .catch(() => {});
    }
  }, [changes]);

  // Foreign currency with the most changes against the account currency
  const summary = useMemo(() => {
    if (!list || !main) {
      return null;
    }
    const count = {};
    list.forEach((c) => {
      const o =
        c.local_currency.id === main.id ? c.new_currency : c.local_currency;
      if (o.id !== main.id) {
        count[o.id] = (count[o.id] || 0) + 1;
      }
    });
    const best = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    if (!best) {
      return { items: [] };
    }
    const other = list
      .map((c) => [c.local_currency, c.new_currency])
      .flat()
      .find((c) => c.id == best);
    return summarizeChanges(list, other, main);
  }, [list, main]);

  const items = summary ? summary.items : null;
  const sorted = useMemo(
    () => (items ? [...items].sort((a, b) => b.date - a.date) : null),
    [items],
  );
  const month = useMemo(() => {
    const m = (items || []).filter((c) =>
      moment(c.date).isSame(moment(), "month"),
    );
    const gave = m.reduce((t, c) => t + +c.local_amount, 0);
    const received = m.reduce((t, c) => t + +c.new_amount, 0);
    return { gave, received, rate: gave ? received / gave : null };
  }, [items]);

  const active =
    period ||
    (items &&
    items.some((c) => moment(c.date).isAfter(moment().subtract(6, "months")))
      ? "6M"
      : "Max");
  const charted = useMemo(
    () =>
      items && PERIODS[active]
        ? items.filter((c) =>
            moment(c.date).isAfter(moment().subtract(...PERIODS[active])),
          )
        : items,
    [items, active],
  );

  const openAdd = () =>
    dispatch(
      AppActions.openModal(
        <ChangeForm
          currency={summary?.from}
          change={null}
          onSubmit={() => dispatch(AppActions.closeModal())}
          onClose={() => dispatch(AppActions.closeModal())}
        />,
      ),
    );

  const ready = !!summary && !!main;
  const from = summary?.from;
  const to = summary?.to;

  return (
    <DashboardLayout>
      <div className="layout_dashboard changesOverview">
        <div className="hero">
          <div className="balanceBlock hero">
            <div className="balanceLabel">
              {moment().format("MMMM")}
              {ready && from
                ? ` · ${from.code || from.sign} → ${to.code || to.sign}`
                : ""}
            </div>
            <div className="balanceValue">
              {ready && from ? (
                <Money
                  value={month.gave}
                  currency={from}
                  confidential={confidential}
                />
              ) : (
                <span className="loading w120" />
              )}
            </div>
            <div className="balanceDelta">
              {ready && from ? (
                <>
                  <span className="dot red" />
                  <Money
                    value={month.gave}
                    currency={from}
                    confidential={confidential}
                  />
                  <span className="dot green" />
                  <Money
                    value={month.received}
                    currency={to}
                    confidential={confidential}
                  />
                  {month.rate && (
                    <span className="period">
                      · avg {month.rate.toFixed(4)} {to.sign}/{from.sign}
                    </span>
                  )}
                  <span className="period">· This month</span>
                </>
              ) : (
                <span className="loading w30" />
              )}
            </div>
          </div>
        </div>

        <div className="quickActions">
          <button type="button" onClick={openAdd}>
            <span className="circle">
              <SwapHorizIcon />
            </span>
            <span className="label">Add change</span>
          </button>
        </div>

        <div className="card chart">
          <h2 className="sectionTitle">Exchanged over time</h2>
          {charted && charted.length > 0 ? (
            <div className="chartBody">
              <ChangeBarsGraph items={charted} from={from} to={to} />
            </div>
          ) : (
            ready && (
              <div className="emptyContainer" style={{ padding: "0 20px" }}>
                <p>No changes yet</p>
              </div>
            )
          )}
          <div className="periods">
            {["1M", "6M", "1Y", "Max"].map((p) => (
              <button
                key={p}
                className={active === p ? "active" : ""}
                onClick={() => setPeriod(p)}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="card latest">
          <div className="latestHeader">
            <h2 className="sectionTitle">Latest changes</h2>
            {from && (
              <Link to={"/changes/" + from.id} className="seeAll">
                See all <ChevronRightIcon fontSize="small" />
              </Link>
            )}
          </div>
          <div className="changes_list">
            {sorted?.slice(0, 5).map((obj) => {
              const title =
                [obj.location, obj.person].filter(Boolean).join(" · ") ||
                obj.name;
              const rate = changeRate(obj);
              return (
                <div key={obj.id} className="changeRow">
                  <div className="avatar">
                    {obj.location ? initials(obj.location) : <SwapHorizIcon />}
                  </div>
                  <div className="main">
                    <div className="title">{title}</div>
                    <div className="sub">
                      {moment(obj.date).format("DD MMM YY")}
                    </div>
                  </div>
                  <div className="amounts">
                    <div className="top">
                      {fmt(-obj.local_amount, obj.local_currency)}
                    </div>
                    <div className="sub">
                      +{fmt(+obj.new_amount, obj.new_currency)}
                    </div>
                    {rate && (
                      <div className="sub">
                        1 {obj.local_currency.sign} = {rate.toFixed(4)}{" "}
                        {obj.new_currency.sign}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {sorted && !sorted.length && (
              <div className="emptyContainer">
                <p>No changes yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
