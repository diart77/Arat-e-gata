import { createTheme } from "@mui/material/styles";

/* The colors and fonts of the main site (SPEC.md 0.1). */
const heading = {
  fontFamily: '"Barlow Condensed", "Arial Narrow", sans-serif',
  fontWeight: 800,
  lineHeight: 1.1,
  textTransform: "uppercase",
};

const theme = createTheme({
  palette: {
    primary: { main: "#1F6B3A", dark: "#174F2B" },
    secondary: { main: "#C6F432", dark: "#B2DE22", contrastText: "#0E1A12" },
    background: { default: "#F6F7F2", paper: "#FFFFFF" },
    text: { primary: "#0E1A12", secondary: "#5B6B5F" },
  },
  typography: {
    fontFamily: '"Inter", system-ui, sans-serif',
    h1: { ...heading, fontSize: "clamp(2.5rem, 6vw, 4rem)" },
    h2: { ...heading, fontSize: "2.25rem" },
    h3: { ...heading, fontSize: "1.5rem" },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: { borderRadius: 8 },
});

export default theme;
