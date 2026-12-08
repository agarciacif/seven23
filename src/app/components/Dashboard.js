import "./Dashboard.scss";

import moment from "moment";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";

import { useTheme } from "@mui/material/styles";

import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import AddIcon from "@mui/icons-material/Add";

import AppActions from "../actions/AppActions";
import ChangeForm from "./changes/ChangeForm";
import CumulativeLineGraph from "./charts/CumulativeLineGraph";
import { Amount } from "./currency/Amount";
import StatisticsActions from "../actions/StatisticsActions";

import ChangeRateUnknownAlert from "./alerts/ChangeRateUnknownAlert";
import KeyVerified from "./alerts/KeyVerified";
import MigrateToCloud from "./alerts/MigrateToCloud";
import NewVersionAvailable from "./alerts/NewVersionAvailable";
import SubscriptionExpireSoon from "./alerts/SubscriptionExpireSoon";
import SubscriptionExpired from "./alerts/SubscriptionExpired";

import BalanceComponent, { Money } from "./dashboard/BalanceComponent";
import DashboardLayout from "./layout/DashboardLayout";
import TransactionForm from "./transactions/TransactionForm";
import TransactionRow from "./transactions/TransactionRow";

import { Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import pagination from "./swiper/Pagination";

export default function Dashboard(props) {
  const theme = useTheme();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const server = useSelector((state) => state.server);
  const transactions = useSelector((state) => state.transactions);
  const changes = useSelector((state) => state.changes);
  const isConfidential = useSelector((state) => state.app.isConfidential);
  const selectedCurrency = useSelector((state) =>
    Array.isArray(state.currencies) && state.account
      ? state.currencies.find((c) => c.id === state.account.currency)
      : null,
  );

  // generate stats for calendar graph based on statistics data
  const [statistics, setStatistics] = useState(null);
  const [calendar, setCalendar] = useState(null);
  // If transactions change, we refresh statistics
  useEffect(() => {
    if (!transactions) {
      setStatistics(null);
    } else {
      const now = moment().utc().endOf("month").toDate();
      const from = moment(now).subtract(4, "months").startOf("month").toDate();

      dispatch(StatisticsActions.dashboard(from, now))
        .then((result) => {
          const calendar = result.stats.calendar.filter((day) => {
            return day.date <= now && day.date >= from;
          });

          result.graph[0].color = theme.palette.numbers.red;
          result.graph[1].color = theme.palette.numbers.green;
          setCalendar(calendar);
          setStatistics(result);
        })
        .catch((error) => {
          console.error(error);
        });
    }
  }, [transactions, changes]);

  const valid_until = useSelector((state) => state.user?.profile?.valid_until);
  // Alert states
  const [messages, setMessages] = useState([]); // List of component to display

  const show_update_alert = useSelector((state) => state.state.cacheDidUpdate);
  const show_migration_alert = useSelector(
    (state) => state.server.isLogged && state.accounts.remote.length === 0,
  );
  const show_save_key_alert = useSelector(
    (state) =>
      state?.user?.profile?.profile?.key_verified == false &&
      !show_migration_alert,
  );
  const show_has_unknown_amount = useSelector(
    (state) => statistics?.stats?.hasUnknownAmount,
  );

  // When valid until change we check if user needs to be alerted about his subscription
  useEffect(() => {
    const newMessages = [];

    if (valid_until && server.saas == true) {
      if (new Date(valid_until) < new Date()) {
        newMessages.push(<SubscriptionExpired />);
      } else if (
        moment(valid_until).diff(new Date(), "days") < 7 &&
        !server?.subscription?.is_active
      ) {
        newMessages.push(
          <SubscriptionExpireSoon
            valid_until_moment={valid_until ? moment(valid_until) : null}
          />,
        );
      }
    }
    show_update_alert && newMessages.push(<NewVersionAvailable />);
    show_migration_alert && newMessages.push(<MigrateToCloud />);
    show_save_key_alert && newMessages.push(<KeyVerified />);
    show_has_unknown_amount && newMessages.push(<ChangeRateUnknownAlert />);

    setMessages(newMessages);
  }, [
    valid_until,
    show_update_alert,
    show_migration_alert,
    show_save_key_alert,
    show_has_unknown_amount,
    transactions,
  ]);

  // Cumulative expenses (positive) day by day for the current month, up to today
  const monthSpending = useMemo(() => {
    if (!calendar) {
      return null;
    }
    let sum = 0;
    return calendar
      .filter(
        (day) =>
          moment.utc(day.date).isSame(moment(), "month") &&
          moment.utc(day.date).isSameOrBefore(moment(), "day"),
      )
      .map((day) => {
        sum -= day.amount;
        return { date: day.date, value: sum };
      });
  }, [calendar]);

  // 5 most recent transactions
  const latest = useMemo(
    () =>
      transactions
        ? [...transactions]
            .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
            .slice(0, 5)
        : null,
    [transactions],
  );

  const openAddTransaction = () =>
    dispatch(
      AppActions.openModal(
        <TransactionForm
          transaction={{}}
          onSubmit={() => dispatch(AppActions.closeModal())}
          onClose={() => dispatch(AppActions.closeModal())}
        />,
      ),
    );

  const openAddChange = () =>
    dispatch(
      AppActions.openModal(
        <ChangeForm
          currency={selectedCurrency}
          change={null}
          onSubmit={() => dispatch(AppActions.closeModal())}
          onClose={() => dispatch(AppActions.closeModal())}
        />,
      ),
    );

  const quickActions = [
    {
      label: "Add transaction",
      icon: <AddIcon />,
      onClick: openAddTransaction,
    },
    { label: "Add change", icon: <SwapHorizIcon />, onClick: openAddChange },
  ];

  return (
    <DashboardLayout>
      {/*{ transactions && transactions.length == 0 && <Welcome className={`${openTrend ? "hide" : ""}`} /> }*/}

      <div
        className={`layout_dashboard ${messages.length ? "hasMessages" : ""}`}
      >
        {/* HERO BALANCE */}
        <div className="hero">
          <BalanceComponent
            variant="hero"
            label={moment().format("MMMM")}
            isLoading={!statistics}
            balance={
              !!statistics &&
              statistics?.currentYear?.currentMonth?.expenses +
                statistics?.currentYear?.currentMonth?.incomes
            }
            incomes={statistics?.currentYear?.currentMonth?.incomes}
            expenses={statistics?.currentYear?.currentMonth?.expenses}
          />
        </div>

        {/* QUICK ACTIONS */}
        <div className="quickActions">
          {quickActions.map(({ label, icon, onClick }) => (
            <button key={label} type="button" onClick={onClick}>
              <span className="circle">{icon}</span>
              <span className="label">{label}</span>
            </button>
          ))}
        </div>

        {!!messages.length && (
          <>
            <div className="messages">
              <Swiper
                pagination={messages.length > 1 && pagination}
                modules={[Pagination]}
                className="dashboardSwiperStyle"
                slidesPerView={"auto"}
              >
                {messages.map((message, index) => {
                  return <SwiperSlide key={index}>{message}</SwiperSlide>;
                })}
              </Swiper>
            </div>
          </>
        )}

        {/* SPENT THIS MONTH */}
        <div
          className="card spent"
          role="link"
          tabIndex={0}
          onClick={() => navigate("/report")}
          onKeyDown={(e) => e.key === "Enter" && navigate("/report")}
        >
          <div className="spark">
            {!!monthSpending?.length && (
              <CumulativeLineGraph
                values={monthSpending}
                compact
                color={theme.palette.numbers.red}
                height={120}
              />
            )}
          </div>
          <div className="spentLabel">Spent this month</div>
          <div className="spentValue">
            {statistics && selectedCurrency ? (
              <Amount
                value={statistics.currentYear.currentMonth.expenses}
                currency={selectedCurrency}
              />
            ) : (
              <span className="loading w120" />
            )}
          </div>
        </div>

        {/* NET BALANCE ALL TIME */}
        <div className="card net">
          <div className="spentLabel">Net balance · All time</div>
          <div className="netValue">
            {statistics && selectedCurrency ? (
              <Money
                value={statistics.stats.incomes + statistics.stats.expenses}
                currency={selectedCurrency}
                confidential={isConfidential}
              />
            ) : (
              <span className="loading w120" />
            )}
          </div>
          {statistics && selectedCurrency && (
            <div className="netDelta">
              <span
                className="dot"
                style={{ background: theme.palette.numbers.green }}
              />
              <Money
                value={statistics.stats.incomes}
                currency={selectedCurrency}
                confidential={isConfidential}
                forceSign
              />
              <span
                className="dot"
                style={{ background: theme.palette.numbers.red }}
              />
              <Money
                value={statistics.stats.expenses}
                currency={selectedCurrency}
                confidential={isConfidential}
              />
              {statistics.stats.beginDate && (
                <span className="since">
                  · Since{" "}
                  {moment(statistics.stats.beginDate).format("MMMM YYYY")}
                </span>
              )}
            </div>
          )}
        </div>

        {/* LATEST TRANSACTIONS */}
        <div className="card latest">
          <div className="latestHeader">
            <h2 className="sectionTitle">Latest transactions</h2>
            <Link to="/transactions" className="seeAll">
              See all <ChevronRightIcon fontSize="small" />
            </Link>
          </div>
          <div className="transactionList">
            <div className="dayCard">
              {latest?.map((item, index) => (
                <TransactionRow key={item.id || index} item={item} showDate />
              ))}
              {latest && !latest.length && (
                <div className="emptyContainer">
                  <p>No transactions yet</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
