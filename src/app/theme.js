import { createTheme } from "@mui/material/styles";
import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";

import { darktheme } from "./themes/dark";
import { lighttheme } from "./themes/light";

const useTheme = () => {
  const theme = useSelector((state) =>
    state.user ? state.app.theme || "dark" : "dark",
  );
  const url = useSelector((state) =>
    state.app && state.app.url ? state.app.url : "/",
  );

  const [muiTheme, setMuiTheme] = useState(() => darktheme);
  // Update colors based on theme or url
  useEffect(() => {
    const themeObject = createTheme({
      ...(theme === "dark" ? darktheme : lighttheme),
      typography: {
        fontFamily: "'Inter Variable', system-ui, sans-serif",
      },
      shape: { borderRadius: 24 },
      components: {
        MuiButton: {
          defaultProps: { disableElevation: true },
          styleOverrides: {
            root: {
              borderRadius: 9999,
              textTransform: "none",
              fontWeight: 500,
              minHeight: 48,
            },
            containedPrimary: ({ theme }) => ({
              backgroundColor: theme.palette.cta.bg,
              color: theme.palette.cta.text,
              "&:hover": {
                backgroundColor: theme.palette.cta.bg,
                opacity: 0.9,
              },
            }),
          },
        },
        MuiPaper: {
          defaultProps: { elevation: 0 },
          styleOverrides: {
            root: ({ theme }) => ({
              backgroundImage: "none",
              boxShadow: "none",
              backgroundColor: theme.palette.background.paper,
            }),
          },
        },
        MuiCard: {
          defaultProps: { elevation: 0 },
          styleOverrides: {
            root: ({ theme }) => ({
              backgroundImage: "none",
              boxShadow: "none",
              backgroundColor: theme.palette.background.paper,
            }),
          },
        },
        MuiAppBar: {
          styleOverrides: {
            root: { backgroundColor: "transparent", boxShadow: "none" },
          },
        },
        MuiTabs: {
          styleOverrides: { indicator: { display: "none" } },
        },
        MuiTab: {
          styleOverrides: {
            root: ({ theme }) => ({
              borderRadius: 9999,
              textTransform: "none",
              minHeight: 40,
              border: "1px solid transparent",
              "&.Mui-selected": {
                backgroundColor: theme.palette.elevated,
                border: "1px solid rgba(255, 255, 255, 0.1)",
              },
            }),
          },
        },
        MuiChip: {
          styleOverrides: {
            root: ({ theme }) => ({
              borderRadius: 9999,
              backgroundColor: theme.palette.elevated,
            }),
          },
        },
        MuiDialog: {
          styleOverrides: { paper: { borderRadius: 24 } },
        },
        MuiListItemButton: {
          styleOverrides: { root: { borderRadius: 14 } },
        },
        // MUI 9 reduced ListItemIcon minWidth from 56px to spacing(4.5)/36px.
        // Restore the previous Material Design list icon column width.
        MuiListItemIcon: {
          styleOverrides: {
            root: {
              minWidth: 56,
            },
          },
        },
        // Safari/iOS WebKit bug: outlined label notch fails to expand (especially
        // in flex/Stack layouts), so the floating label overlaps the border.
        // Upstream: https://github.com/mui/material-ui/issues/46891
        // Pending fix: https://github.com/mui/material-ui/pull/48566
        MuiOutlinedInput: {
          styleOverrides: {
            notchedOutline: {
              "& > legend": {
                transition: "none",
              },
            },
            root: ({ theme }) => ({
              backgroundColor: theme.palette.elevated,
              "& .MuiOutlinedInput-notchedOutline": {
                borderColor: "transparent",
              },
              "&.Mui-focused > .MuiOutlinedInput-notchedOutline > legend": {
                maxWidth: "none",
              },
            }),
          },
        },
        MuiFormControl: {
          styleOverrides: {
            root: {
              "&:has(.MuiInputLabel-shrink) .MuiOutlinedInput-notchedOutline > legend":
                {
                  maxWidth: "none",
                },
            },
          },
        },
      },
    });

    setMuiTheme(themeObject);

    // Update meta theme-color for safari
    document
      .getElementsByName("theme-color")
      .forEach((tag) => (tag.content = themeObject.palette.background.default));

    // Tint of the gradient at the top of each screen
    let ambient = "transparent";
    if (url.startsWith("/categories") || url.startsWith("/report")) {
      ambient = "#1F5C46";
    } else if (url.startsWith("/dashboard")) {
      ambient = "#123A5C";
    }

    // Edit CSS variables to allow in CSS use
    const properties = {
      "--primary-color": themeObject.palette.primary.main,
      "--primary-color-background": themeObject.palette.background.default,
      "--loading-color": themeObject.palette.divider,
      "--background-color": themeObject.palette.background.default,
      "--background-transparent": themeObject.palette.transparent.default,
      "--divider-color": themeObject.palette.divider,
      "--text-color": themeObject.palette.text.primary,
      "--paper-color": themeObject.palette.background.paper,
      "--paper-transparent": themeObject.palette.transparent.paper,
      "--cardheader-color": themeObject.palette.cardheader,
      "--number-green-color": themeObject.palette.numbers.green,
      "--number-red-color": themeObject.palette.numbers.red,
      "--number-blue-color": themeObject.palette.numbers.blue,
      "--number-yellow-color": themeObject.palette.numbers.yellow,
      "--animation-color": themeObject.palette.animated.paper,
      "--elevated-color": themeObject.palette.elevated,
      "--glass-color": themeObject.palette.glass,
      "--text-secondary-color": themeObject.palette.text.secondary,
      "--text-tertiary-color": themeObject.palette.text.tertiary,
      "--accent-color": themeObject.palette.accent,
      "--cta-color": themeObject.palette.cta.bg,
      "--cta-text-color": themeObject.palette.cta.text,
      "--ambient-color": ambient,
      ...Object.fromEntries(
        themeObject.palette.categorical.map((c, i) => [`--cat-${i + 1}`, c]),
      ),
    };

    Object.keys(properties).forEach((key) =>
      document.documentElement.style.setProperty(key, properties[key]),
    );
  }, [theme, url]);

  return useMemo(() => createTheme(muiTheme), [muiTheme]);
};

export { useTheme };
