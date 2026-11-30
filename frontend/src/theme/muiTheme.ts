import { createTheme } from "@mui/material/styles";

export const scamShieldTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#1565c0",
      dark: "#0d47a1",
      light: "#e8f1ff",
      contrastText: "#ffffff",
    },
    secondary: {
      main: "#0b4f6c",
    },
    error: {
      main: "#b91c1c",
      light: "#fee2e2",
      contrastText: "#ffffff",
    },
    warning: {
      main: "#b45309",
      light: "#fef3c7",
    },
    success: {
      main: "#15803d",
      light: "#dcfce7",
    },
    background: {
      default: "#f4f7fb",
      paper: "#ffffff",
    },
    text: {
      primary: "#0f172a",
      secondary: "#334155",
    },
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: 18,
    body1: {
      fontSize: "1.125rem",
      lineHeight: 1.55,
    },
    h1: {
      fontSize: "1.85rem",
      fontWeight: 800,
    },
    h2: {
      fontSize: "1.55rem",
      fontWeight: 800,
    },
    h3: {
      fontSize: "1.25rem",
      fontWeight: 700,
    },
    button: {
      fontSize: "1.1rem",
      fontWeight: 700,
      textTransform: "none",
    },
  },
  shape: {
    borderRadius: 16,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 52,
          borderRadius: 14,
          paddingLeft: 20,
          paddingRight: 20,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
      },
    },
  },
});
