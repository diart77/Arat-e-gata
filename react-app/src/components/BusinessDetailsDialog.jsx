import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import LinearProgress from "@mui/material/LinearProgress";
import Link from "@mui/material/Link";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import { MAIN_SITE_URL } from "../config";
import { WEEK_DAYS } from "../data";
import { capitalize, formatDate, todayName } from "../helpers";
import RatingStars from "./RatingStars";

function Gallery({ business }) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = business.gallery;

  return (
    <Box>
      <Box
        component="img"
        src={`/${photos[photoIndex]}`}
        alt={`${business.name}, photo ${photoIndex + 1} of ${photos.length}`}
        sx={{ display: "block", width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 2 }}
      />
      <Box sx={{ display: "flex", gap: 1, mt: 1, overflowX: "auto" }}>
        {photos.map((photo, index) => (
          <Box
            key={photo}
            component="button"
            type="button"
            aria-label={`Show photo ${index + 1}`}
            aria-current={index === photoIndex}
            onClick={() => setPhotoIndex(index)}
            sx={{
              flex: "0 0 88px",
              p: 0,
              cursor: "pointer",
              background: "none",
              borderRadius: 2,
              overflow: "hidden",
              border: "3px solid",
              borderColor: index === photoIndex ? "primary.main" : "transparent",
            }}
          >
            <Box component="img" src={`/${photo}`} alt="" sx={{ display: "block", width: "100%", aspectRatio: "16 / 10", objectFit: "cover" }} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function OpeningHours({ hours }) {
  return (
    <Table size="small" aria-label="Opening hours">
      <TableBody>
        {WEEK_DAYS.map((day) => (
          <TableRow key={day} selected={day === todayName} sx={{ "&:nth-of-type(even)": { background: "#EDF1EA" } }}>
            <TableCell component="th" scope="row">{capitalize(day)}{day === todayName && " (today)"}</TableCell>
            <TableCell>{hours[day].closed ? "Closed" : `${hours[day].open} – ${hours[day].close}`}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function FieldRow({ field }) {
  const { day, evening, weekend } = field.prices;
  return (
    <Box
      component="li"
      sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1.5, py: 1.5, borderTop: "1px solid #DDE2DA" }}
    >
      <Box sx={{ flex: "1 1 200px" }}>
        <Typography sx={{ fontWeight: 600 }}>{field.name}</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Day €{day} · Evening €{evening} · Weekend €{weekend}
        </Typography>
      </Box>
      <Chip label={field.type} size="small" />
      <Chip label={capitalize(field.setting)} size="small" />
      <Button
        variant="contained"
        color="secondary"
        size="small"
        disableElevation
        href={`${MAIN_SITE_URL}/pages/reservations.html?field=${field.id}`}
        aria-label={`Book ${field.name}`}
      >
        Book
      </Button>
    </Box>
  );
}

function Reviews({ reviews }) {
  const [visibleCount, setVisibleCount] = useState(5);

  return (
    <>
      <Box sx={{ maxWidth: 420, my: 2 }}>
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = reviews.filter((review) => review.stars === stars).length;
          const percent = Math.round((count / reviews.length) * 100);
          return (
            <Box key={stars} sx={{ display: "grid", gridTemplateColumns: "32px 1fr 48px", alignItems: "center", gap: 1 }}>
              <span>{stars}★</span>
              <LinearProgress variant="determinate" value={percent} aria-label={`${stars} star reviews`} sx={{ height: 8, borderRadius: 1 }} />
              <span>{percent}%</span>
            </Box>
          );
        })}
      </Box>
      {reviews.slice(0, visibleCount).map((review) => (
        <Box key={review.id} sx={{ py: 1.5, borderTop: "1px solid #DDE2DA" }}>
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
            <strong>{review.name}</strong>
            <RatingStars rating={review.stars} />
            <Typography variant="body2" sx={{ color: "text.secondary" }}>{formatDate(review.date)}</Typography>
          </Box>
          <Typography>{review.comment}</Typography>
        </Box>
      ))}
      {reviews.length > visibleCount && (
        <Button variant="outlined" onClick={() => setVisibleCount(visibleCount + 5)}>Show more</Button>
      )}
    </>
  );
}

export default function BusinessDetailsDialog({ business, onClose }) {
  const phoneLink = `tel:+383${business.phone.replace(/\s/g, "").slice(1)}`;

  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth aria-labelledby="details-title">
      <DialogTitle component="div" sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
        <Box>
          <Typography variant="h2" id="details-title">{business.name}</Typography>
          <RatingStars rating={business.rating} count={business.reviews.length} />
        </Box>
        <IconButton aria-label="Close" onClick={onClose} sx={{ alignSelf: "start" }}><CloseIcon /></IconButton>
      </DialogTitle>
      <DialogContent sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 3 }}>
        <Gallery business={business} />
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "1.2fr 1fr" } }}>
          <section>
            <Typography variant="h3" gutterBottom>About</Typography>
            <Typography sx={{ mb: 2 }}>{business.description}</Typography>
            <Typography>{business.address}</Typography>
            <Typography><Link href={phoneLink}>{business.phone}</Link></Typography>
            <Typography><Link href={`mailto:${business.email}`}>{business.email}</Link></Typography>
          </section>
          <section>
            <Typography variant="h3" gutterBottom>Opening hours</Typography>
            <OpeningHours hours={business.hours} />
          </section>
        </Box>
        <section>
          <Typography variant="h3" gutterBottom>Fields</Typography>
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {business.fields.map((field) => <FieldRow key={field.id} field={field} />)}
          </Box>
        </section>
        <section>
          <Typography variant="h3">Reviews</Typography>
          <Reviews reviews={business.reviews} />
        </section>
      </DialogContent>
    </Dialog>
  );
}
