import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import BusinessCard from "./BusinessCard";

export default function BusinessGrid({ businesses, onSelect, onClear }) {
  if (businesses.length === 0) {
    return (
      <Box sx={{ border: "1px dashed #8A978D", borderRadius: 2, p: 6, textAlign: "center" }}>
        <Typography sx={{ mb: 2 }}>No businesses match your filters</Typography>
        <Button variant="contained" color="secondary" disableElevation onClick={onClear}>Clear filters</Button>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        display: "grid",
        gap: 3,
        gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" },
      }}
    >
      {businesses.map((business) => (
        <BusinessCard key={business.id} business={business} onSelect={onSelect} />
      ))}
    </Box>
  );
}
