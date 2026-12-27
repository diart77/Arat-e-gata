import { useState } from "react";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import BusinessDetailsDialog from "./components/BusinessDetailsDialog";
import BusinessGrid from "./components/BusinessGrid";
import Filters from "./components/Filters";
import Navbar from "./components/Navbar";
import SearchBar from "./components/SearchBar";
import { businesses } from "./data";
import { EMPTY_FILTERS, addDetails, filterBusinesses, sortBusinesses } from "./helpers";

const allBusinesses = businesses.map(addDetails);
const cities = [...new Set(businesses.map((business) => business.city))].sort();

export default function App() {
  const [searchText, setSearchText] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sortBy, setSortBy] = useState("rating");
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  /* The visible list is calculated from the state on every render, so it is never out of date. */
  const visibleBusinesses = sortBusinesses(filterBusinesses(allBusinesses, searchText, filters), sortBy);
  const count = visibleBusinesses.length;

  function clearAll() {
    setSearchText("");
    setFilters(EMPTY_FILTERS);
  }

  return (
    <>
      <Navbar />
      <Box
        component="section"
        sx={{ background: "linear-gradient(100deg, #0E1A12 40%, #174F2B)", color: "#FFFFFF", py: { xs: 6, md: 8 } }}
      >
        <Container maxWidth="lg">
          <Typography variant="h1">Businesses</Typography>
          <Typography sx={{ mt: 1, mb: 3 }}>Compare venues across Kosovo and find your next home pitch.</Typography>
          <SearchBar value={searchText} onChange={setSearchText} />
        </Container>
      </Box>

      <Container component="main" maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ display: "grid", gap: 4, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "240px minmax(0, 1fr)" } }}>
          <Filters cities={cities} filters={filters} onChange={setFilters} onClear={clearAll} />
          <Box component="section" aria-label="Results">
            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 2, mb: 3 }}>
              <Typography aria-live="polite">
                {count} {count === 1 ? "business" : "businesses"} found
              </Typography>
              <TextField
                select
                size="small"
                id="sort"
                label="Sort by"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value="rating">Rating</MenuItem>
                <MenuItem value="price">Lowest price</MenuItem>
                <MenuItem value="name">Name (A–Z)</MenuItem>
              </TextField>
            </Box>
            <BusinessGrid businesses={visibleBusinesses} onSelect={setSelectedBusiness} onClear={clearAll} />
          </Box>
        </Box>
      </Container>

      {selectedBusiness && (
        <BusinessDetailsDialog business={selectedBusiness} onClose={() => setSelectedBusiness(null)} />
      )}
    </>
  );
}
