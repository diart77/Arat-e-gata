import TextField from "@mui/material/TextField";

export default function SearchBar({ value, onChange }) {
  return (
    <TextField
      type="search"
      id="search"
      label="Search by business name"
      variant="filled"
      fullWidth
      value={value}
      onChange={(event) => onChange(event.target.value)}
      sx={{ maxWidth: 460, background: "#FFFFFF", borderRadius: 2 }}
    />
  );
}
