import moment from "moment";
import { useSelector } from "react-redux";

import InfoIcon from "@mui/icons-material/Info";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import ReplayIcon from "@mui/icons-material/Replay";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";

import { useTheme } from "../../theme";
import { Amount } from "../currency/Amount";
import CustomToolTip from "../tooltip/CustomToolTip";

// "Today" / "Yesterday" / date
function dateLabel(date) {
  const m = moment(date);
  if (m.isSame(moment(), "day")) {
    return "Today";
  }
  if (m.isSame(moment().subtract(1, "day"), "day")) {
    return "Yesterday";
  }
  return m.format("D MMM");
}

// One transaction row. Needs to be rendered inside a `.transactionList` wrapper.
// `onMenu(event, item)` shows the actions button, `showDate` prefixes the date.
export default function TransactionRow({ item, onMenu, showDate = false }) {
  const theme = useTheme();
  const categories = useSelector((state) =>
    state.categories ? state.categories.list : null,
  );
  const currencies = useSelector((state) => state.currencies);
  const selectedCurrency = useSelector((state) =>
    state.currencies && Array.isArray(state.currencies)
      ? state.currencies.find((c) => c.id === state.account.currency)
      : null,
  );

  const categoryBreadcrumb = (id) => {
    const result = [];
    const category = categories.find((category) => category.id == id);
    if (category) {
      if (category.parent) {
        result.push(categoryBreadcrumb(category.parent));
      }
      result.push(category.name);
    }
    return result;
  };

  const isRecurrentNew = item.frequency && item.duration;
  const foreign = selectedCurrency.id !== item.originalCurrency;
  const breadcrumb =
    item.category && categories
      ? categoryBreadcrumb(item.category).join(" \\ ")
      : "";
  const parts = [showDate && dateLabel(item.date), breadcrumb].filter(Boolean);

  return (
    <div className={`txRow transaction${item.isPending ? " isPending" : ""}`}>
      <span className="avatar">
        {(item.name || "?").trim().charAt(0).toUpperCase()}
      </span>
      <div className="main">
        <div className="name">
          {item.name}
          {isRecurrentNew && (
            <ReplayIcon
              sx={{
                opacity: 0.8,
                width: "1rem",
                height: "1rem",
                marginLeft: "4px",
                verticalAlign: "text-bottom",
              }}
            />
          )}
          {isRecurrentNew && item.isLastRecurrence && (
            <Box
              component="span"
              sx={{
                opacity: 0.8,
                fontSize: "0.8em",
                marginLeft: "4px",
                color: theme.palette.numbers.red,
              }}
            >
              Last recurrence
            </Box>
          )}
        </div>
        {(parts.length > 0 || foreign || item.isPending) && (
          <div className="sub">
            {item.isPending && <span className="pendingTag">Pending</span>}
            {item.isPending && (parts.length > 0 || foreign) && " · "}
            {parts.join(" · ")}
            {parts.length > 0 && foreign ? " · " : ""}
            {foreign && (
              <Amount
                value={item.originalAmount}
                currency={currencies.find(
                  (c) => c.id === item.originalCurrency,
                )}
              />
            )}
          </div>
        )}
      </div>
      {item.notes && (
        <CustomToolTip title={item.notes} placement="left" arrow>
          <IconButton size="small">
            <InfoIcon fontSize="small" color="action" />
          </IconButton>
        </CustomToolTip>
      )}
      <div className="amount">
        <Amount
          tabularNums
          forceSign
          value={item.amount}
          currency={selectedCurrency}
          accurate={item.isConversionAccurate}
        />
      </div>
      {onMenu && (
        <IconButton onClick={(event) => onMenu(event, item)} size="small">
          <MoreVertIcon fontSize="small" color="action" />
        </IconButton>
      )}
    </div>
  );
}
