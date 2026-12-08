import moment from "moment";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useTheme } from "../../theme";

import DashboardActions from "../../actions/DashboardActions";

import Box from "@mui/material/Box";

import MonthLineGraph from "../charts/MonthLineGraph";

const RANGE = ["7D", "1M", "3M", "6M", "1Y", "YTD", "ALL"];

function generateData(account, statistics, theme, range = "ALL") {
  if (!statistics || !statistics.graph) {
    return [];
  }

  let begin = moment(statistics.stats.beginDate),
    end = moment(statistics.stats.endDate),
    step = "months";

  if (["7D", "1M"].indexOf(range) != -1) {
    step = "days";
  }

  if (["7D", "1M", "3M", "6M", "1Y", "YTD"].indexOf(range) != -1) {
    end = moment(); // .add(1, step)
  }

  if (range == "7D") {
    begin = moment(end).subtract(6 /*+1*/, step);
  }
  if (range == "1M") {
    begin = moment(end).subtract(1, "months");
  } // .subtract(2, 'days')
  if (range == "3M") {
    begin = moment(end).subtract(2 /*+1*/, step);
  }
  if (range == "6M") {
    begin = moment(end).subtract(5 /*+1*/, step);
  }
  if (range == "1Y") {
    begin = moment(end).subtract(11 /*+1*/, step);
  }
  if (range == "YTD") {
    end = moment().endOf("year");
  } // .add(1, 'month')
  if (range == "YTD") {
    begin = moment(end).subtract(11 /*+1*/, step);
  }
  if (range == "ALL") {
    begin = moment(account.youngest);
  }
  if (range == "ALL") {
    end = moment(account.oldest);
  }

  // Generate Graph data
  let lineExpenses = {
    label: "Expenses",
    values: [],
    color: theme.palette.numbers.red,
  };

  let lineIncomes = {
    label: "Incomes",
    values: [],
    color: theme.palette.numbers.green,
  };

  while (begin.isBefore(end.endOf("day"))) {
    let stat = statistics.stats.perDates[begin.year()]?.months[begin.month()];
    let date = new Date(begin.year(), begin.month());
    if (step == "days") {
      date = new Date(begin.year(), begin.month(), begin.date());
      stat =
        statistics.stats.perDates[begin.year()]?.months[begin.month()]?.days[
          begin.date()
        ];
    }
    if (stat) {
      lineExpenses.values.push({
        date: date,
        value: +stat.expenses * -1,
      });
      lineIncomes.values.push({
        date: date,
        value: stat.incomes,
      });
    } else {
      lineExpenses.values.push({
        date: date,
        value: 0,
      });
      lineIncomes.values.push({
        date: date,
        value: 0,
      });
    }
    begin.add(1, step);
  }

  return [lineExpenses, lineIncomes];
}

// Display a full width component with d3.js MonthLineGraph and some
// maerial UI component to enhanced controls
export default function MonthLineWithControls({
  statistics,
  maxHeight,
  isConfidential,
  dynamicRange,
  disableRangeSelector,
}) {
  const dispatch = useDispatch();
  const theme = useTheme();

  const savedRange = useSelector((state) =>
    disableRangeSelector ? RANGE.length - 1 : state.dashboard.range,
  );
  const savedHiddenLines = useSelector((state) => state.dashboard.hiddenLines);
  const account = useSelector((state) => state.account);

  const [selectedRange, setSelectedRange] = useState(savedRange || 0);
  const [hiddenLines, setHiddenLines] = useState(savedHiddenLines);
  const [data, setData] = useState(() =>
    generateData(account, statistics, theme, dynamicRange ? "?" : null),
  );

  // We toggle line index from hiidenLines array to enable/disable it
  const handleLegendFilter = (event, r) => {
    if (hiddenLines.indexOf(r) === -1) {
      setHiddenLines([...hiddenLines, r]);
    } else {
      setHiddenLines(hiddenLines.filter((v) => v != r));
    }
  };

  useEffect(() => {
    if (!disableRangeSelector) {
      dispatch(DashboardActions.setConfig(selectedRange, hiddenLines));
    }
    if (statistics) {
      setData(
        generateData(
          account,
          statistics,
          theme,
          dynamicRange ? "?" : RANGE[selectedRange],
        ).filter((_, i) => hiddenLines.indexOf(i) === -1),
      );
    }
  }, [hiddenLines, statistics, selectedRange]);

  return (
    <Box
      className="graphContainer"
      sx={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 1,
      }}
    >
      {!disableRangeSelector && (
        <Box
          role="tablist"
          sx={{ display: "flex", justifyContent: "space-between", gap: 0.5 }}
        >
          {RANGE.map((r, i) => (
            <Box
              key={r}
              component="button"
              type="button"
              role="tab"
              aria-selected={selectedRange === i}
              disabled={isConfidential}
              onClick={() => setSelectedRange(i)}
              sx={{
                flex: 1,
                border: 0,
                cursor: "pointer",
                font: "inherit",
                fontSize: 15,
                fontWeight: 500,
                height: 36,
                borderRadius: 9999,
                background:
                  selectedRange === i ? "var(--paper-color)" : "transparent",
                color:
                  selectedRange === i
                    ? "var(--text-color)"
                    : "var(--text-secondary-color)",
                "&:disabled": { opacity: 0.5, cursor: "default" },
              }}
            >
              {r}
            </Box>
          ))}
        </Box>
      )}

      <Box sx={{ position: "relative", flexGrow: 1, overflow: "hidden" }}>
        <MonthLineGraph
          values={data}
          isLoading={!statistics || isConfidential || false}
          color={theme.palette.text.secondary}
        />
      </Box>
      {statistics?.graph && (
        <Box sx={{ display: "flex", justifyContent: "center", gap: 3, pb: 1 }}>
          {statistics.graph.map((line, i) => {
            const hidden = hiddenLines.indexOf(i) != -1;
            return (
              <Box
                key={i}
                component="button"
                type="button"
                disabled={isConfidential}
                onClick={(event) => handleLegendFilter(event, i)}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  border: 0,
                  background: "none",
                  cursor: "pointer",
                  font: "inherit",
                  fontSize: 15,
                  fontWeight: 500,
                  p: 0.5,
                  color: hidden
                    ? "var(--text-tertiary-color)"
                    : "var(--text-secondary-color)",
                }}
              >
                <Box
                  component="span"
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: hidden
                      ? "var(--text-tertiary-color)"
                      : line.color,
                  }}
                />
                {line.label}
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
