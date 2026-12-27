import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormGroup from "@mui/material/FormGroup";
import FormLabel from "@mui/material/FormLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import { FIELD_TYPES, capitalize } from "../helpers";

/* A titled group of checkboxes. "selected" is the array of checked values. */
function CheckboxGroup({ title, options, selected, onChange }) {
  function toggle(option) {
    const isSelected = selected.includes(option);
    onChange(isSelected ? selected.filter((item) => item !== option) : [...selected, option]);
  }

  return (
    <Box component="fieldset" sx={{ border: 0, m: 0, p: 0 }}>
      <FormLabel component="legend">{title}</FormLabel>
      <FormGroup>
        {options.map((option) => (
          <FormControlLabel
            key={option}
            label={capitalize(option)}
            control={<Checkbox checked={selected.includes(option)} onChange={() => toggle(option)} />}
          />
        ))}
      </FormGroup>
    </Box>
  );
}

export default function Filters({ cities, filters, onChange, onClear }) {
  const [isOpen, setIsOpen] = useState(false);

  /* Copies the filters and replaces one of them. */
  function update(name, value) {
    onChange({ ...filters, [name]: value });
  }

  return (
    <Box component="aside" aria-label="Filters">
      <Button
        variant="outlined"
        fullWidth
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        sx={{ display: { md: "none" }, mb: 2 }}
      >
        Filters
      </Button>
      <Paper
        variant="outlined"
        sx={{ display: { xs: isOpen ? "grid" : "none", md: "grid" }, gap: 2.5, p: 2.5, position: { md: "sticky" }, top: 88 }}
      >
        <TextField
          select
          size="small"
          id="filter-city"
          label="City"
          value={filters.city}
          onChange={(event) => update("city", event.target.value)}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
        >
          <MenuItem value="">All cities</MenuItem>
          {cities.map((city) => (
            <MenuItem key={city} value={city}>{city}</MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          id="filter-rating"
          label="Minimum rating"
          value={filters.minRating}
          onChange={(event) => update("minRating", Number(event.target.value))}
        >
          <MenuItem value={0}>Any</MenuItem>
          <MenuItem value={3}>3+</MenuItem>
          <MenuItem value={4}>4+</MenuItem>
          <MenuItem value={4.5}>4.5+</MenuItem>
        </TextField>
        <CheckboxGroup
          title="Field types"
          options={FIELD_TYPES}
          selected={filters.types}
          onChange={(types) => update("types", types)}
        />
        <CheckboxGroup
          title="Setting"
          options={["indoor", "outdoor"]}
          selected={filters.settings}
          onChange={(settings) => update("settings", settings)}
        />
        <Button variant="outlined" onClick={onClear}>Clear filters</Button>
      </Paper>
    </Box>
  );
}
