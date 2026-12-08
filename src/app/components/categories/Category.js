import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import { useTheme } from "@mui/material/styles";

import Box from "@mui/material/Box";

import ExpandMore from "@mui/icons-material/ExpandMore";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";

import CategoryForm from "./CategoryForm";

import StatisticsActions from "../../actions/StatisticsActions";
import TransactionForm from "../transactions/TransactionForm";
import TransactionList from "../transactions/TransactionList";

import AppActions from "../../actions/AppActions";
import CategoryActions from "../../actions/CategoryActions";

import { Amount } from "../currency/Amount";
import MonthLineWithControls from "../dashboard/MonthLineWithControls";

import "./Category.scss";

export function Category(props) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const params = useParams();
  const theme = useTheme();

  const [menu, setMenu] = useState(null);
  const [category, setCategory] = useState(null);
  const [transactions, setTransactions] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const selectedCurrency = useSelector((state) =>
    state.currencies.find((c) => c.id == state.account.currency),
  );
  const isConfidential = useSelector((state) => state.app.isConfidential);

  function performSearch(category) {
    dispatch(StatisticsActions.perCategory(category.id))
      .then((statistics) => {
        if (
          statistics &&
          statistics.transactions &&
          Array.isArray(statistics.transactions)
        ) {
          setTransactions(statistics.transactions);
        }

        statistics.graph[0].color = theme.palette.numbers.red;
        statistics.graph[1].color = theme.palette.numbers.green;
        setStatistics(statistics);
      })
      .catch((error) => {
        console.error(error);
      });
  }

  // When params id change, we get new Category object
  useEffect(() => {
    setCategory(null);
    setTransactions(null);
    setStatistics(null);
    dispatch(CategoryActions.get(params.id)).then(
      (category = { id: "null", name: "Without a category" }) => {
        setCategory(category);
        performSearch(category);
      },
    );
  }, [params.id]);

  const reduxTransaction = useSelector((state) => state.transactions);
  useEffect(() => {
    if (reduxTransaction && category) {
      performSearch(category);
    } else {
      setTransactions(null);
    }
  }, [reduxTransaction]);

  const onEditCategory = (category = {}) => {
    dispatch(
      AppActions.openModal(
        <CategoryForm
          category={category}
          onSubmit={() => dispatch(AppActions.closeModal())}
          onClose={() => dispatch(AppActions.closeModal())}
        />,
      ),
    );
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

  const handleDeleteCategory = (selectedCategory = {}) => {
    dispatch(CategoryActions.delete(selectedCategory.id));
    navigate("/categories/");
  };

  return (
    <div className="categoryList">
      {category && (
        <>
          <header className="category_summary">
            <div className="category_context">
              <span>
                Category · <span className="secondary">{category.name}</span>
              </span>
              {category.id != "null" && (
                <Button
                  color="inherit"
                  onClick={(event) => setMenu(event.currentTarget)}
                >
                  Edit
                  <ExpandMore />
                </Button>
              )}
            </div>
            <div className="category_display">
              {statistics && selectedCurrency ? (
                <Amount
                  tabularNums
                  value={statistics.stats.incomes + statistics.stats.expenses}
                  currency={selectedCurrency}
                />
              ) : (
                <span className="loading w150" />
              )}
            </div>
            {statistics && selectedCurrency && (
              <div className="category_delta">
                <span
                  className="dot"
                  style={{ background: "var(--number-green-color)" }}
                />
                <Amount
                  value={statistics.stats.incomes}
                  currency={selectedCurrency}
                />
                <span
                  className="dot"
                  style={{ background: "var(--number-red-color)" }}
                />
                <Amount
                  value={statistics.stats.expenses}
                  currency={selectedCurrency}
                />
                <span className="secondary">· Total</span>
              </div>
            )}
          </header>
        </>
      )}

      <Box className="paper">
        {transactions && transactions.length != 0 && (
          <>
            <Container style={{ position: "relative", height: 280 }}>
              <MonthLineWithControls
                disableRangeSelector
                statistics={statistics}
                isConfidential={isConfidential}
              />
            </Container>
          </>
        )}

        <div className="category_card">
          {transactions && transactions.length === 0 ? (
            <p className="emptyContainer">You have no transaction</p>
          ) : (
            <TransactionList
              transactions={transactions}
              isLoading={!transactions}
              onEdit={onEditTransaction}
              onDuplicate={onDuplicationTransaction}
              pagination="40"
              dateFormat="DD MMM YY"
            />
          )}
        </div>
      </Box>
      <Menu
        open={Boolean(menu)}
        anchorEl={menu}
        onClose={() => setMenu()}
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
            setMenu();
            onEditCategory(category);
          }}
        >
          Edit
        </MenuItem>
        <MenuItem
          onClick={() => {
            setMenu();
            onEditCategory({ parent: category.id });
          }}
        >
          Add sub category
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            setMenu();
            handleDeleteCategory(category);
          }}
        >
          Delete
        </MenuItem>
      </Menu>
    </div>
  );
}
