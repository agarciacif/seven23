import "./ChangeList.scss";

import moment from "moment";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";

import Box from "@mui/material/Box";

import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

import IconButton from "@mui/material/IconButton";

import Divider from "@mui/material/Divider";

import MoreVertIcon from "@mui/icons-material/MoreVert";

import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";

import AppActions from "../../actions/AppActions";
import ChangeActions from "../../actions/ChangeActions";
import CurrenciesActions from "../../actions/CurrenciesActions";
import useRouteTitle from "../../hooks/useRouteTitle";

import SwapHorizIcon from "@mui/icons-material/SwapHoriz";

import { changeRate, summarizeChanges } from "../../utils/change";
import { stringToDate } from "../../utils/date";
import ChangeBarsGraph from "../charts/ChangeBarsGraph";
import LineGraph from "../charts/LineGraph";

import ChangeForm from "./ChangeForm";

const GROUP_FIELDS = { place: "location", person: "person" };
const NO_VALUE = { place: "No place", person: "No person" };

const fmt = (value, currency) =>
  `${currency.after_amount ? "" : currency.sign + " "}${value.toLocaleString(
    undefined,
    { minimumFractionDigits: 2, maximumFractionDigits: 2 },
  )}${currency.after_amount ? " " + currency.sign : ""}`;

const fmtRate = (from, to, rate) =>
  `1 ${from.sign} = ${rate.toFixed(4)} ${to.sign}`;

const summarize = summarizeChanges;

const initials = (text) =>
  text
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

function sortChanges(a, b) {
  if (a.date > b.date) {
    return -1;
  } else if (a.date < b.date) {
    return 1;
  } else if (a.name > b.name) {
    return -1;
  } else if (a.id < b.id) {
    return 1;
  } else if (a.id > b.id) {
    return -1;
  }
  return 1;
}

const ELEMENT_PER_PAGE = 20;

export default function ChangeList(props) {
  const dispatch = useDispatch();
  const params = useParams();
  const titleObject = useRouteTitle();
  const [list, setList] = useState(null);
  const [groupBy, setGroupBy] = useState("date");
  const [chartMode, setChartMode] = useState("amount");
  const [selectedCurrency, setSelectedCurrency] = useState(null);

  const changes = useSelector((state) => state.changes);
  const currentCurrency = useSelector((state) => {
    return state.currencies.find((c) => c.id == state.account.currency);
  });

  const [change, setChange] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [pagination, setPagination] = useState(ELEMENT_PER_PAGE);

  const _closeActionMenu = () => {
    setAnchorEl(null);
  };

  useEffect(() => {
    setList(null);
    setSelectedCurrency(null);
    dispatch(CurrenciesActions.get(params.id)).then((selectedCurrency) => {
      setSelectedCurrency(selectedCurrency);
      dispatch(
        AppActions.setNavBar(`${selectedCurrency.name}`, titleObject.back),
      );
      dispatch(
        ChangeActions.process(selectedCurrency ? selectedCurrency.id : null),
      )
        .then((result) => {
          setList(result.list);
        })
        .catch(() => {});
    });
  }, [params.id, changes]);

  const onEditChange = (change = null) => {
    dispatch(
      AppActions.openModal(
        <ChangeForm
          currency={currentCurrency}
          change={change}
          onSubmit={() => dispatch(AppActions.closeModal())}
          onClose={() => dispatch(AppActions.closeModal())}
        />,
      ),
    );
  };

  const onDuplicateChange = (change) => {
    const newChange = Object.assign({}, change);
    delete newChange.id;
    delete newChange.date;
    onEditChange(newChange);
  };

  const summary =
    list && selectedCurrency && currentCurrency
      ? summarize(list, selectedCurrency, currentCurrency)
      : null;

  // Rate chart: same per-change rate (received per given), primary direction only
  const graph = summary
    ? summary.items
        .map((c) => ({ date: c.date, value: changeRate(c) }))
        .sort((a, b) => a.date - b.date)
    : null;

  const renderRow = (obj) => {
    const title = [obj.location, obj.person].filter(Boolean).join(" · ");
    const rate = changeRate(obj);
    return (
      <div key={obj.id} className="changeRow">
        <div className="avatar">
          {obj.location ? initials(obj.location) : <SwapHorizIcon />}
        </div>
        <div className="main">
          <div className="title">{title || obj.name}</div>
          <div className="sub">
            {moment(stringToDate(obj.date)).format("DD MMM YY")}
          </div>
        </div>
        <div className="amounts">
          <div className="top">
            {fmt(-obj.local_amount, obj.local_currency)}
          </div>
          <div className="sub">+{fmt(+obj.new_amount, obj.new_currency)}</div>
          {rate && (
            <div className="sub">
              {fmtRate(obj.local_currency, obj.new_currency, rate)}
            </div>
          )}
        </div>
        <IconButton
          onClick={(event) => {
            setChange(obj);
            setAnchorEl(event.currentTarget);
          }}
        >
          <MoreVertIcon />
        </IconButton>
      </div>
    );
  };

  // Groups sorted by total changed, undefined values last
  const groups = () => {
    const field = GROUP_FIELDS[groupBy];
    const map = {};
    list.forEach((c) => {
      const key = (c[field] || "").trim();
      (map[key] = map[key] || []).push(c);
    });
    const total = (items) => items.reduce((t, c) => t + +c.local_amount, 0);
    return Object.keys(map)
      .sort((a, b) => !a - !b || total(map[b]) - total(map[a]))
      .map((key) => ({ key, items: map[key] }));
  };

  return (
    <div className="changes_list">
      <header className="changesHeader">
        <div className="subtitle">
          Changes ·{" "}
          <span>
            {summary ? summary.from.sign : selectedCurrency?.sign} →{" "}
            {summary ? summary.to.sign : currentCurrency?.sign}
          </span>
        </div>
        {summary && summary.rate ? (
          <>
            <div className="display">
              {summary.rate.toFixed(4)} {summary.to.sign}
              <small>/{summary.from.sign}</small>
            </div>
            <div className="sub">
              You gave {fmt(summary.gave, summary.from)} · You received{" "}
              {fmt(summary.received, summary.to)}
            </div>
          </>
        ) : (
          <div className="display">
            <span className="loading w120" />
          </div>
        )}
      </header>

      {summary && summary.items.length > 0 && (
        <>
          <div className="changesChips">
            {[
              ["amount", "Amount"],
              ["rate", "Rate"],
            ].map(([key, label]) => (
              <Chip
                key={key}
                label={label}
                className={chartMode === key ? "active" : ""}
                onClick={() => setChartMode(key)}
              />
            ))}
          </div>
          <div className="changesGraph">
            {chartMode === "amount" ? (
              <ChangeBarsGraph
                items={summary.items.map((c) => ({
                  ...c,
                  date: stringToDate(c.date),
                }))}
                from={summary.from}
                to={summary.to}
              />
            ) : (
              graph &&
              new Set(graph.map((g) => +g.date)).size > 1 && (
                <LineGraph values={[{ values: graph }]} detailed />
              )
            )}
          </div>
        </>
      )}

      <div className="changesChips">
        {[
          ["date", "Date"],
          ["place", "Place"],
          ["person", "Person"],
        ].map(([key, label]) => (
          <Chip
            key={key}
            label={label}
            className={groupBy === key ? "active" : ""}
            onClick={() => setGroupBy(key)}
          />
        ))}
      </div>

      {list && groupBy === "date" && (
        <Box className="paper">
          {[...list]
            .sort(sortChanges)
            .filter((item, index) => !pagination || index < pagination)
            .map(renderRow)}
          {pagination < list.length && (
            <Button
              onClick={() => setPagination(pagination + ELEMENT_PER_PAGE)}
              className="more"
            >
              More
            </Button>
          )}
        </Box>
      )}

      {list &&
        groupBy !== "date" &&
        groups().map(({ key, items }) => {
          const g = summarize(items, selectedCurrency, currentCurrency);
          return (
            <section key={key || "none"}>
              <div className="groupHeader">
                <strong>{key || NO_VALUE[groupBy]}</strong>
                <span>
                  {items.length} change{items.length > 1 ? "s" : ""}
                  {g.rate ? ` · avg ${g.rate.toFixed(4)}` : ""}
                </span>
              </div>
              <Box className="paper">
                {[...items].sort(sortChanges).map(renderRow)}
              </Box>
            </section>
          );
        })}

      {!list && (
        <Box className="paper">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="changeRow">
              <div className="avatar" />
              <div className="main">
                <span className="loading w120" />
                <br />
                <span className="loading w50" />
              </div>
            </div>
          ))}
        </Box>
      )}

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={_closeActionMenu}
      >
        <MenuItem
          onClick={() => {
            setAnchorEl();
            onEditChange(change);
          }}
        >
          Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchorEl();
            onDuplicateChange(change);
          }}
        >
          Duplicate
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            setAnchorEl();
            dispatch(ChangeActions.delete(change));
          }}
        >
          Delete
        </MenuItem>
      </Menu>
    </div>
  );
}
