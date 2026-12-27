import Box from "@mui/material/Box";
import Rating from "@mui/material/Rating";
import Typography from "@mui/material/Typography";

export default function RatingStars({ rating, count }) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.75 }}>
      <Rating value={rating} precision={0.5} size="small" readOnly />
      {count !== undefined && (
        <>
          <Typography component="span" sx={{ fontWeight: 700, fontSize: "0.9375rem" }}>
            {rating.toFixed(1)}
          </Typography>
          <Typography component="span" sx={{ color: "text.secondary", fontSize: "0.9375rem" }}>
            ({count} {count === 1 ? "review" : "reviews"})
          </Typography>
        </>
      )}
    </Box>
  );
}
