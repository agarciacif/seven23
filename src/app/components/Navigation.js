/**
 * In this file, we create a React component
 * which incorporates components provided by Material-UI.
 */
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";

import ContentAdd from "@mui/icons-material/Add";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import InsertChartRoundedIcon from "@mui/icons-material/InsertChartRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Fab from "@mui/material/Fab";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import UserButton from "./settings/UserButton";

import AppActions from "../actions/AppActions";

import "./Navigation.scss";

export default function Navigation(props) {
  const location = useLocation();
  const dispatch = useDispatch();
  const isHidden = useSelector((state) => !!state.state.navbarIsHidden);

  //
  // Keep current selected item
  //
  const [currentItem, setCurrentItem] = useState("dashboard");

  useEffect(() => {
    if (
      location.pathname == "/" ||
      location.pathname.startsWith("/dashboard")
    ) {
      setCurrentItem("dashboard");
    } else if (location.pathname.startsWith("/changes")) {
      setCurrentItem("changes");
    } else if (location.pathname.startsWith("/report")) {
      setCurrentItem("viewer");
    } else {
      setCurrentItem(null);
    }
  }, [location.pathname]);

  //
  //  Handle FAB status, avoiding repaint on multiple location event
  //
  const isFabVisible = useSelector((state) => !!state.state.fab);
  const isFabEnable = useSelector((state) => state.state.fab?.enabled == true);
  const fabAction = useSelector((state) => state.state.fab?.action);

  // On navigation, we remove FAB. New view will handle event to display it again.
  useEffect(() => {
    if (isFabVisible) {
      dispatch(AppActions.closeFloatingAddButton());
    }
  }, [location.pathname]);

  const items = [
    {
      key: "dashboard",
      to: "/dashboard",
      label: "Home",
      Icon: DashboardRoundedIcon,
    },
    {
      key: "viewer",
      to: "/report",
      label: "Spending",
      Icon: InsertChartRoundedIcon,
    },
    {
      key: "changes",
      to: "/changes",
      label: "Changes",
      Icon: SwapHorizRoundedIcon,
    },
  ];

  const renderButton = ({ key, to, label, Icon }) => (
    <Link to={to} key={key} aria-label={label}>
      <Button
        disableRipple
        className={currentItem == key ? "selectedButton button" : "button"}
      >
        <Box className="icon">
          <Icon />
        </Box>
        <Typography className="text">{label}</Typography>
      </Button>
    </Link>
  );

  return (
    <aside className="navigation">
      <nav>
        <Stack spacing={0.5}>{items.map(renderButton)}</Stack>
        <div className="userButton">
          <UserButton direction="left" />
        </div>
      </nav>

      <div
        className={`navigation_mobile_wrapper ${isHidden ? "hideOpacity" : ""}`}
      >
        <Fab
          color="primary"
          className={
            (isFabVisible ? "show " : "") +
            "layout_fab_button" +
            (isHidden ? " hideOpacity" : "")
          }
          disabled={!isFabEnable}
          aria-label="Add"
          onClick={() => fabAction && fabAction()}
        >
          <ContentAdd />
        </Fab>

        <div
          className={`navigation_mobile showMobile ${isHidden ? "hide" : ""}`}
        >
          <Box className="navigation_mobile_stack">
            {items.map(renderButton)}
          </Box>
        </div>
      </div>
    </aside>
  );
}
