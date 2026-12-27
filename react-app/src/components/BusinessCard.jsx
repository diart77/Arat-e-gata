import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import CardMedia from "@mui/material/CardMedia";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import { MAIN_SITE_URL } from "../config";
import { FIELD_TYPES, getTodayText } from "../helpers";
import RatingStars from "./RatingStars";

export default function BusinessCard({ business, onSelect }) {
  const types = FIELD_TYPES.filter((type) => business.fields.some((field) => field.type === type));
  const todayText = getTodayText(business);
  const isOpen = todayText !== "Closed today";

  return (
    <Card
      component="article"
      variant="outlined"
      sx={{
        display: "flex",
        flexDirection: "column",
        transition: "transform 0.25s, box-shadow 0.25s",
        "&:hover": { transform: "translateY(-6px)", boxShadow: 6 },
      }}
    >
      <Box sx={{ position: "relative" }}>
        <CardMedia
          component="img"
          image={`/${business.gallery[0]}`}
          alt={`Football venue ${business.name}`}
          sx={{ aspectRatio: "16 / 10" }}
        />
        <Chip
          label={business.city}
          size="small"
          sx={{ position: "absolute", top: 12, left: 12, background: "#0E1A12", color: "#FFFFFF" }}
        />
      </Box>
      <CardContent sx={{ display: "grid", gap: 1, flex: 1, alignContent: "start" }}>
        <Typography variant="h3" component="h2">{business.name}</Typography>
        <RatingStars rating={business.rating} count={business.reviews.length} />
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.75 }}>
          <Typography variant="body2">{business.fields.length} fields</Typography>
          {types.map((type) => <Chip key={type} label={type} size="small" variant="outlined" />)}
        </Box>
        <Typography variant="body2">from <strong>€{business.lowestPrice}</strong>/hour</Typography>
        <Typography variant="body2" sx={{ color: isOpen ? "#1B7A3D" : "text.secondary", fontWeight: 600 }}>
          {todayText}
        </Typography>
      </CardContent>
      <CardActions sx={{ p: 2, pt: 0 }}>
        <Button
          variant="outlined"
          fullWidth
          aria-label={`View details of ${business.name}`}
          onClick={() => onSelect(business)}
        >
          View details
        </Button>
        <Button
          variant="contained"
          color="secondary"
          disableElevation
          fullWidth
          href={`${MAIN_SITE_URL}/pages/reservations.html?business=${business.id}`}
          aria-label={`Book at ${business.name}`}
        >
          Book
        </Button>
      </CardActions>
    </Card>
  );
}
