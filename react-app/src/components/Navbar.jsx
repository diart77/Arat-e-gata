import { useState } from "react";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Toolbar from "@mui/material/Toolbar";
import MenuIcon from "@mui/icons-material/Menu";
import { MAIN_SITE_URL } from "../config";

const links = [
  { label: "Home", href: `${MAIN_SITE_URL}/index.html` },
  { label: "Businesses", href: "/", isCurrent: true },
  { label: "Fields", href: `${MAIN_SITE_URL}/pages/fields.html` },
  { label: "Reservations", href: `${MAIN_SITE_URL}/pages/reservations.html` },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <AppBar position="sticky" sx={{ background: "#0E1A12" }}>
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ justifyContent: "space-between" }}>
          <img src="/assets/img/logo.svg" alt="Arat e Gata" width="173" height="40" />
          <Box component="nav" aria-label="Main" sx={{ display: { xs: "none", md: "block" } }}>
            {links.map((link) => (
              <Button
                key={link.label}
                href={link.href}
                aria-current={link.isCurrent ? "page" : undefined}
                sx={{ color: link.isCurrent ? "#C6F432" : "#FFFFFF" }}
              >
                {link.label}
              </Button>
            ))}
          </Box>
          <IconButton
            aria-label="Open menu"
            onClick={() => setIsMenuOpen(true)}
            sx={{ display: { md: "none" }, color: "#FFFFFF" }}
          >
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </Container>
      <Drawer anchor="right" open={isMenuOpen} onClose={() => setIsMenuOpen(false)}>
        <List component="nav" aria-label="Main" sx={{ width: 240 }}>
          {links.map((link) => (
            <ListItemButton key={link.label} component="a" href={link.href} selected={link.isCurrent}>
              <ListItemText primary={link.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
    </AppBar>
  );
}
