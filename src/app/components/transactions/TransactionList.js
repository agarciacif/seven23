import moment from "moment";
import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

import AppActions from "../../actions/AppActions";
import TransactionActions from "../../actions/TransactionActions";

import { Amount } from "../currency/Amount";
import CustomToolTip from "../tooltip/CustomToolTip";
import TransactionForm from "../transactions/TransactionForm";
import TransactionRow from "./TransactionRow";

import "./TransactionList.scss";

function sortingFunction(a, b) {
  if (a.date < b.date) {
    return 1;
  } else if (a.date > b.date) {
    return -1;
  } else if (a.category_name < b.category_name) {
    return -1;
  } else if (a.category_name > b.category_name) {
    return 1;
  } else if (a.amount < b.amount) {
    return 1;
  } else if (a.amount > b.amount) {
    return -1;
  } else if (a.name < b.name) {
    return 1;
  } else {
    return -1;
  }
}

export default function TransactionList(props) {
  const dispatch = useDispatch();

  const categories = useSelector((state) =>
    state.categories ? state.categories.list : null,
  );
  const selectedCurrency = useSelector((state) =>
    state.currencies && Array.isArray(state.currencies)
      ? state.currencies.find((c) => c.id === state.account.currency)
      : null,
  );

  const dateFormat = props.dateFormat || "ddd D";

  // Pagination
  const [pagination, setPagination] = useState(
    props.pagination ? parseInt(props.pagination) : null,
  );
  const more = () => {
    setPagination(pagination + parseInt(props.pagination));
  };
  //
  // Handle transactions
  //

  const { perDate } = useMemo(() => {
    let result = props.transactions || [];
    let resultDate = [];
    result.forEach((transaction) => {
      if (transaction.category) {
        const c = categories?.find((c) => c.id == transaction.category);
        transaction.category_name = c && c.name ? c.name.toLowerCase() : "";
      } else {
        transaction.category_name = "";
      }
    });
    result = result.sort(sortingFunction);
    result = result.filter((item, index) => {
      return !pagination || index < pagination;
    });

    result.forEach((transaction) => {
      resultDate[transaction.date] = resultDate[transaction.date]
        ? resultDate[transaction.date].concat([transaction])
        : [transaction];
    });

    return {
      transactions: result,
      perDate: resultDate,
    };
  }, [props.transactions, pagination, categories]);

  //
  // Transaction menu to edit, delete, duplicate a transaction
  //
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedTransaction, setSelectedTransaction] = useState(null);

  const _openActionMenu = (event, item) => {
    setAnchorEl(event.currentTarget);
    setSelectedTransaction(item);
  };

  const _closeActionMenu = () => {
    setAnchorEl(null);
  };

  const handleDeleteTransaction = (transaction) => {
    dispatch(TransactionActions.delete(transaction));
  };

  const onEditTransaction = (transaction = {}) => {
    dispatch(
      AppActions.openModal(
        <TransactionForm
          transaction={transaction}
          onSubmit={() => dispatch(AppActions.closeModal())}
          onClose={() => dispatch(AppActions.closeModal())}
        />,
      ),
    );
  };

  const onDuplicationTransaction = (transaction = {}) => {
    const newTransaction = Object.assign({}, transaction);
    delete newTransaction.id;
    delete newTransaction.date;
    onEditTransaction(newTransaction);
  };

  if (props.isLoading) {
    return (
      <div className="transactionList">
        <div className="dayCard">
          {["w220", "w250", "w120", "w220", "w150", "w250", "w220", "w120"].map(
            (value, index) => (
              <div className="txRow" key={index}>
                <span className="avatar loading" />
                <div className="main">
                  <span className={"loading " + value} />
                  <br />
                  <span className="loading w80" />
                </div>
                <div className="amount">
                  <span className="loading w80" />
                </div>
              </div>
            ),
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="transactionList">
      {Object.keys(perDate).map((key) => {
        // Sum of negative amounts for this date (shown in the date tooltip)
        const totalAmount = perDate[key].reduce(
          (sum, transaction) =>
            transaction.amount < 0 ? sum + transaction.amount : sum,
          0,
        );
        return (
          <section key={`date-${key}`}>
            <CustomToolTip
              title={<Amount value={totalAmount} currency={selectedCurrency} />}
              placement="right"
              arrow
            >
              <h3 className="dayHeader">{moment(key).format(dateFormat)}</h3>
            </CustomToolTip>
            <div className="dayCard">
              {perDate[key].map((item, index) => (
                <TransactionRow
                  key={item.id || `${key}-${index}`}
                  item={item}
                  onMenu={_openActionMenu}
                />
              ))}
            </div>
          </section>
        );
      })}

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={_closeActionMenu}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <MenuItem
          onClick={() => {
            _closeActionMenu();
            if (props.onEdit) {
              props.onEdit(selectedTransaction);
            } else {
              onEditTransaction(selectedTransaction);
            }
          }}
        >
          Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            _closeActionMenu();
            if (props.onDuplicate) {
              props.onDuplicate(selectedTransaction);
            } else {
              onDuplicationTransaction(selectedTransaction);
            }
          }}
        >
          Duplicate
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            _closeActionMenu();
            handleDeleteTransaction(selectedTransaction);
          }}
        >
          Delete
        </MenuItem>
      </Menu>
      {!props.isLoading &&
        pagination &&
        pagination < props.transactions.length && (
          <Button fullWidth onClick={() => more()} className="moreButton">
            More
          </Button>
        )}
    </div>
  );
}
