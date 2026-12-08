import "./Report.scss";

import moment from "moment";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import ChevronRight from "@mui/icons-material/ChevronRight";
import EditIcon from "@mui/icons-material/Edit";

import BarChartIcon from "@mui/icons-material/BarChart";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import DonutLargeIcon from "@mui/icons-material/DonutLarge";

import Chip from "@mui/material/Chip";

import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";

import { useNavigate } from "react-router-dom";
import CumulativeLineGraph from "./charts/CumulativeLineGraph";
import CalendarGraph from "./charts/CalendarGraph";
import PieGraph from "./charts/PieGraph";
import MonthLineWithControls from "./dashboard/MonthLineWithControls";

import ReportActions from "../actions/ReportActions";
import StatisticsActions from "../actions/StatisticsActions";

import { Amount } from "./currency/Amount";
import { amountWithCurrencyToString } from "../utils/currency";

import ChangeRateUnknownAlert from "./alerts/ChangeRateUnknownAlert";

import DateFieldWithButtons from "./forms/DateFieldWithButtons";

import Grid from "@mui/material/Grid";

import LayoutFullWidth from "./layout/LayoutFullWidth";
import ScrollListenner from "./layout/ScrollListenner";

const styles = {
  chips: {
    margin: "0px 8px 4px 0px",
  },
};

const PERIODS = ["1W", "1M", "6M", "1Y", "Max"];

// Running total of daily expenses (calendar amounts are negative)
function cumulate(calendar) {
  let sum = 0;
  return (calendar || []).map((d) => ({
    date: d.date,
    value: (sum += -d.amount),
  }));
}

export default function Report(props) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [view, setView] = useState("pie");
  const [statistics, setStatistics] = useState(null);
  const [stats, setStats] = useState(null);
  const isConfidential = useSelector((state) => state.app.isConfidential);

  // Manage transactions
  const transactions = useSelector((state) => state.transactions);
  const changes = useSelector((state) => state.changes);
  const youngest = useSelector((state) => state.account.youngest);
  const oldest = useSelector((state) => state.account.oldest);
  const [list_of_years, setListOfYear] = useState([]);

  // Date range
  // Spending opens on the current month (stored report range is ignored)
  const [dateBegin, setDateBegin] = useState(() =>
    moment.utc().startOf("month"),
  );
  const [dateEnd, setDateEnd] = useState(() => moment.utc().endOf("month"));
  const [calendar, setCalendar] = useState(null);
  const [period, setPeriod] = useState("1M");
  const [prevCalendar, setPrevCalendar] = useState(null);
  const [prevTotal, setPrevTotal] = useState(null);
  const cumulative = useMemo(() => cumulate(calendar), [calendar]);
  // Previous period shifted forward so both lines share the x axis
  const prevCumulative = useMemo(() => {
    if (!prevCalendar || !prevCalendar.length || !calendar?.length) {
      return null;
    }
    const shift = calendar[0].date - prevCalendar[0].date;
    return cumulate(prevCalendar).map((d) => ({
      date: new Date(+d.date + shift),
      value: d.value,
    }));
  }, [prevCalendar, calendar]);

  function selectPeriod(p) {
    const end = moment.utc().endOf("day");
    const map = {
      "1W": [moment.utc().subtract(6, "day").startOf("day"), end],
      "1M": [moment.utc().startOf("month"), moment.utc().endOf("month")],
      "6M": [moment.utc().subtract(5, "month").startOf("month"), end],
      "1Y": [moment.utc().subtract(11, "month").startOf("month"), end],
      Max: [moment(youngest).utc(), moment(oldest).utc()],
    };
    handleDateChange(map[p][0], map[p][1], p === "1M" ? "This month" : p);
    setPeriod(p);
  }

  // Title displayed on top of report
  const [title, setTitle] = useState("This month");
  const [open, setOpen] = useState(false);
  const selectedCurrency = useSelector((state) =>
    state.currencies.find((c) => c.id == state.account.currency),
  );

  const categories = useSelector((state) =>
    state.categories ? state.categories.list : null,
  );

  useEffect(() => {
    if (!transactions) {
      setStats(null);
    } else {
      const list_of_years = [];
      for (var i = moment(youngest).year(); i <= moment(oldest).year(); i++) {
        list_of_years.push(i);
      }
      setListOfYear(list_of_years);
      processData();
    }
  }, [
    transactions,
    changes,
    dateBegin.format("Y M D"),
    dateEnd.format("Y M D"),
  ]);

  // Expense slices, colored like their donut segment
  const pieValues = (stats ? stats.perCategories : [])
    .filter((c) => c.expenses !== 0)
    .map((c, i) => ({ ...c, color: `var(--cat-${(i % 6) + 1})` }));

  function handleDateChange(begin, end, title = null) {
    if (!dateBegin.isSame(begin) || !dateEnd.isSame(end)) {
      setDateBegin(begin);
      setDateEnd(end);
      setTitle(title);
      setStats(null);
      setPeriod("custom");

      dispatch(ReportActions.setDates(begin, end, title));
    }
    setOpen(false);
  }

  function processData() {
    dispatch(StatisticsActions.report(dateBegin.toDate(), dateEnd.toDate()))
      .then((result) => {
        // Generate Graph data
        let lineExpenses = {
          label: "Expenses",
          color: "red",
          values: [],
        };

        let lineIncomes = {
          label: "Incomes",
          values: [],
        };

        Object.keys(result.stats.perDates).forEach((year) => {
          // For each month of year
          Object.keys(result.stats.perDates[year].months).forEach((month) => {
            if (result.stats.perDates[year].months[month]) {
              lineExpenses.values.push({
                date: new Date(year, month),
                value: +result.stats.perDates[year].months[month].expenses * -1,
              });
              lineIncomes.values.push({
                date: new Date(year, month),
                value: result.stats.perDates[year].months[month].incomes,
              });
            } else {
              lineExpenses.values.push({
                date: new Date(year, month),
                value: 0,
              });
              lineIncomes.values.push({
                date: new Date(year, month),
                value: 0,
              });
            }
          });
        });

        // Calculate per month spending only with full and valid months
        const perPastMonth = {
          duration: 0,
          income: 0,
          expense: 0,
        };

        if (
          lineIncomes &&
          Array.isArray(lineIncomes.values) &&
          lineIncomes.values[0]
        ) {
          perPastMonth.duration = dateEnd.diff(
            lineIncomes.values[0].date,
            "month",
          );
          if (moment() < dateEnd) {
            perPastMonth.duration =
              moment().diff(lineIncomes.values[0].date, "month") || 1;
            perPastMonth.isPartial = true;
          } else {
            perPastMonth.duration =
              dateEnd.diff(lineIncomes.values[0].date, "month") || 1;
            perPastMonth.isPartial = false;
          }

          lineIncomes.values.forEach((value) => {
            if (value.date < moment()) {
              perPastMonth.income += value.value;
            }
          });
          perPastMonth.income = perPastMonth.income / perPastMonth.duration;
          lineExpenses.values.forEach((value) => {
            if (value.date < moment()) {
              perPastMonth.expense += value.value;
            }
          });
          perPastMonth.expense =
            (perPastMonth.expense / perPastMonth.duration) * -1;
        }
        result.stats.perPastMonth = perPastMonth;

        // Calculate per categories
        result.stats.perCategories = Object.keys(result.stats.perCategories)
          .map((id) => {
            const category = categories
              ? categories.find((category) => {
                  return category.id == id;
                })
              : null;
            return {
              id: id,
              name: category ? category.name : "Without a category",
              incomes: result.stats.perCategories[id].incomes,
              expenses: result.stats.perCategories[id].expenses,
            };
          })
          .sort((a, b) => {
            return a.expenses > b.expenses ? 1 : -1;
          });

        // Set graph
        setCalendar(result.stats.calendar);
        setStats(result.stats);
        setStatistics(
          Object.assign({}, result, { graph: [lineExpenses, lineIncomes] }),
        );

        // Previous period of same length (sequential: the worker handler is shared)
        const days = dateEnd.diff(dateBegin, "day") + 1;
        const pEnd = dateBegin.clone().subtract(1, "day").endOf("day");
        const pBegin = pEnd
          .clone()
          .subtract(days - 1, "day")
          .startOf("day");
        if (moment(youngest).isAfter(pEnd)) {
          setPrevCalendar(null);
          setPrevTotal(null);
          return;
        }
        return dispatch(
          StatisticsActions.report(pBegin.toDate(), pEnd.toDate()),
        ).then((prev) => {
          setPrevCalendar(prev.stats.calendar);
          setPrevTotal(prev.stats.expenses);
        });
      })
      .catch((error) => {
        console.error(error);
      });
  }

  return (
    <LayoutFullWidth className="report">
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogContent className="report_dialog">
          <Grid container spacing={2}>
            <Grid size={6}>
              <DateFieldWithButtons
                label="From"
                disabled={!stats}
                value={dateBegin}
                onChange={(date) => handleDateChange(date, dateEnd)}
                disableYestedayButton="true"
                format="MMM Do, YY"
                fullWidth
                autoOk={true}
              />
            </Grid>
            <Grid size={6}>
              <DateFieldWithButtons
                label="To"
                disabled={!stats}
                value={dateEnd}
                onChange={(date) => handleDateChange(dateBegin, date)}
                disableYestedayButton="true"
                format="MMM Do, YY"
                fullWidth
                autoOk={true}
              />
            </Grid>
          </Grid>
          <h4>Past months</h4>
          <Chip
            clickable
            style={styles.chips}
            label="Past 3 months"
            onClick={() => {
              const dateBegin = moment
                .utc()
                .subtract(3, "month")
                .startOf("month");
              const dateEnd = moment.utc().subtract(1, "month").endOf("month");
              handleDateChange(dateBegin, dateEnd, "Past 3 months");
            }}
          />
          <Chip
            clickable
            style={styles.chips}
            label="Past 6 months"
            onClick={() => {
              const dateBegin = moment
                .utc()
                .subtract(6, "month")
                .startOf("month");
              const dateEnd = moment.utc().subtract(1, "month").endOf("month");
              handleDateChange(dateBegin, dateEnd, "Past 6 months");
            }}
          />
          <Chip
            clickable
            style={styles.chips}
            label="Past 12 months"
            onClick={() => {
              const dateBegin = moment
                .utc()
                .subtract(12, "month")
                .startOf("month");
              const dateEnd = moment.utc().subtract(1, "month").endOf("month");
              handleDateChange(dateBegin, dateEnd, "Past 12 months");
            }}
          />
          <Chip
            clickable
            style={styles.chips}
            label="Past 24 months"
            onClick={() => {
              const dateBegin = moment
                .utc()
                .subtract(24, "month")
                .startOf("month");
              const dateEnd = moment.utc().subtract(1, "month").endOf("month");
              handleDateChange(dateBegin, dateEnd, "Past 24 months");
            }}
          />
          <h4>Per year</h4>
          {list_of_years.map((year) => {
            return (
              <Chip
                clickable
                style={styles.chips}
                key={year}
                label={year}
                onClick={() => {
                  const dateBegin = moment([year, 1, 1]).utc().startOf("year");
                  const dateEnd = moment([year, 11, 31]).utc().endOf("year");
                  handleDateChange(dateBegin, dateEnd, `${year}`);
                }}
              />
            );
          })}

          <h4>Others</h4>
          <Chip
            clickable
            style={styles.chips}
            label="All transactions"
            onClick={() => {
              handleDateChange(
                moment(youngest).utc(),
                moment(oldest).utc(),
                "All transactions",
              );
            }}
          />
          <Chip
            clickable
            style={styles.chips}
            label="Before today"
            onClick={() => {
              handleDateChange(
                moment(youngest).utc(),
                moment().utc().subtract(1, "day").endOf("day"),
                "Before today",
              );
            }}
          />
          <Chip
            clickable
            style={styles.chips}
            label="After today"
            onClick={() => {
              handleDateChange(
                moment().utc().add(1, "day").startOf("day"),
                moment(oldest).utc(),
                "After today",
              );
            }}
          />
        </DialogContent>
      </Dialog>
      <div>
        <ScrollListenner className="layout_report layout_content wrapperMobile">
          <div className="column">
            {stats && stats.hasUnknownAmount && <ChangeRateUnknownAlert />}
            <div className="report_summary">
              <div className="report_context">Spending</div>
              <div className="report_display">
                {!stats ? (
                  <span className="loading w150" />
                ) : (
                  <Amount
                    tabularNums
                    value={stats.expenses}
                    currency={selectedCurrency}
                  />
                )}
              </div>
              <div className="report_delta">
                {stats && prevTotal !== null && prevTotal !== 0 && (
                  <span
                    style={{
                      color:
                        stats.expenses >= prevTotal
                          ? "var(--number-green-color)"
                          : "var(--number-red-color)",
                    }}
                  >
                    {stats.expenses >= prevTotal ? "\u25BC" : "\u25B2"}{" "}
                    <Amount
                      value={Math.abs(stats.expenses - prevTotal)}
                      currency={selectedCurrency}
                    />
                  </span>
                )}
                <span className="secondary">
                  {(title || "Period") +
                    (prevTotal !== null ? " \u00B7 vs previous period" : "")}
                </span>
              </div>
            </div>

            <div className="report_chart">
              <CumulativeLineGraph
                values={cumulative}
                previous={prevCumulative}
              />
            </div>
            <div className="report_periods">
              {PERIODS.map((p) => (
                <button
                  key={p}
                  className={period === p ? "active" : ""}
                  onClick={() => selectPeriod(p)}
                >
                  {p}
                </button>
              ))}
              <button
                aria-label="Custom dates"
                className={period === "custom" ? "active" : ""}
                onClick={() => setOpen(true)}
              >
                <CalendarMonthIcon fontSize="small" />
              </button>
            </div>

            <div className="report_segmented" role="tablist">
              {[
                ["pie", "Donut", <DonutLargeIcon key="p" />],
                ["calendar", "Calendario", <CalendarMonthIcon key="c" />],
                ["bars", "Barras", <BarChartIcon key="b" />],
              ].map(([key, label, icon]) => (
                <button
                  key={key}
                  role="tab"
                  aria-label={label}
                  aria-selected={view === key}
                  className={view === key ? "active" : ""}
                  onClick={() => setView(key)}
                >
                  {icon}
                </button>
              ))}
            </div>

            {view === "pie" && (
              <div className="report_pie">
                <PieGraph
                  values={pieValues}
                  isLoading={!stats || isConfidential}
                  centerLabel="Expenses"
                  centerValue={
                    stats
                      ? amountWithCurrencyToString(
                          stats.expenses * -1,
                          selectedCurrency,
                        )
                      : ""
                  }
                />
              </div>
            )}
            {view === "calendar" && (
              <div style={{ position: "relative" }}>
                <CalendarGraph
                  values={calendar || []}
                  isLoading={!stats || isConfidential}
                  quantile={0.9}
                  onClick={(year, month, day) => {
                    navigate(`/transactions/${year}/${+month + 1}/${day}`);
                  }}
                />
              </div>
            )}
            {view === "bars" && (
              <div style={{ position: "relative", height: 320 }}>
                <MonthLineWithControls
                  disableRangeSelector
                  dynamicRange
                  statistics={statistics}
                  isConfidential={isConfidential}
                />
              </div>
            )}

            {(!stats || stats.perPastMonth.duration > 0) && (
              <div className="report_metrics">
                <div>
                  <div className="secondary">Average monthly income</div>
                  <div className="report_display_sm">
                    {!stats ? (
                      <span className="loading w80" />
                    ) : (
                      <Amount
                        tabularNums
                        value={stats.perPastMonth.income}
                        currency={selectedCurrency}
                      />
                    )}
                  </div>
                </div>
                <div>
                  <div className="secondary">Average monthly expense</div>
                  <div className="report_display_sm">
                    {!stats ? (
                      <span className="loading w80" />
                    ) : (
                      <Amount
                        tabularNums
                        value={stats.perPastMonth.expense}
                        currency={selectedCurrency}
                      />
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="column">
            <div className="report_section_header">
              <span className="report_title">Spending by category</span>
              <span className="secondary">
                {stats && (
                  <Amount value={stats.expenses} currency={selectedCurrency} />
                )}
              </span>
            </div>
            <div className="report_card">
              {stats
                ? pieValues.map((item) => (
                    <div
                      className="report_row clickable"
                      key={item.id}
                      onClick={() => navigate("/categories/" + item.id)}
                    >
                      <span
                        className="report_avatar"
                        style={{ background: item.color }}
                      >
                        {item.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="report_row_name">{item.name}</span>
                      <span className="report_row_right">
                        <Amount
                          tabularNums
                          value={item.expenses}
                          currency={selectedCurrency}
                        />
                        <span className="secondary report_row_sub">
                          {stats.expenses
                            ? ((item.expenses / stats.expenses) * 100).toFixed(
                                1,
                              )
                            : 0}{" "}
                          %
                        </span>
                      </span>
                    </div>
                  ))
                : [1, 2, 3, 4, 5].map((i) => (
                    <div className="report_row" key={i}>
                      <span className="report_avatar" />
                      <span className="report_row_name">
                        <span className="loading w120" />
                      </span>
                    </div>
                  ))}
            </div>
            <div
              className="report_card report_manage"
              onClick={() => navigate("/categories")}
            >
              <div className="report_row clickable">
                <EditIcon color="action" />
                <span className="report_row_name">Manage / add categories</span>
                <ChevronRight color="action" />
              </div>
            </div>
          </div>
        </ScrollListenner>
      </div>
    </LayoutFullWidth>
  );
}
