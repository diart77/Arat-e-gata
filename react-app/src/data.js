/* The same seed data as js/data.js in the main site, limited to what the Businesses page needs. */

/* Returns a date as "YYYY-MM-DD", using the visitor's own time zone. */
export function toISODate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/* dayFromToday(0) = today, dayFromToday(-3) = three days ago. */
function dayFromToday(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return toISODate(date);
}

/* Same as dayFromToday, but moves to Tuesday when the day is a Monday
   (Ura Football Center is closed on Mondays). */
function dayExceptMonday(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.getDay() === 1 ? dayFromToday(offset + 1) : toISODate(date);
}

export const WEEK_DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

/* Builds the hours object of a business: the same hours every day, except the closed days. */
function buildHours(open, close, closedDays = []) {
  const hours = {};
  WEEK_DAYS.forEach((day) => {
    hours[day] = { open, close, closed: closedDays.includes(day) };
  });
  return hours;
}

/* gallery("01", "03", "05") → cover photo of business 01 followed by two gallery photos. */
function buildGallery(coverNumber, ...photoNumbers) {
  const photos = photoNumbers.map((number) => `assets/img/gallery/gallery-${number}.jpg`);
  return [`assets/img/businesses/business-${coverNumber}.jpg`, ...photos];
}

export const businesses = [
  {
    id: 1, name: "Princi", city: "Prishtina", address: "Rr. Agim Ramadani 112, Prishtina",
    phone: "044 100 201", email: "info@princi.example",
    description: "Four well-kept pitches close to the city centre, with floodlights, changing rooms and a small café. Busy in the evenings, so book early.",
    logo: "assets/img/logos/logo-01.svg", gallery: buildGallery("01", "04", "02", "07"),
    hours: buildHours("08:00", "23:00"), closedDates: [dayFromToday(20)], eveningStart: "17:00", ownerId: 7
  },
  {
    id: 2, name: "Arena Ferizaj", city: "Ferizaj", address: "Rr. Dëshmorët e Kombit 45, Ferizaj",
    phone: "045 210 310", email: "info@arenaferizaj.example",
    description: "A modern venue between the city blocks, with one full-size pitch and two smaller ones. Free parking for every booking.",
    logo: "assets/img/logos/logo-02.svg", gallery: buildGallery("02", "06", "01", "11"),
    hours: buildHours("09:00", "23:00"), closedDates: [], eveningStart: "17:00", ownerId: 8
  },
  {
    id: 3, name: "Fusha e Gjelbër", city: "Prizren", address: "Rr. Tirana 8, Prizren",
    phone: "049 320 415", email: "kontakt@fushaegjelber.example",
    description: "Quiet pitches at the edge of Prizren. New artificial turf, strong floodlights and an indoor court for rainy days.",
    logo: "assets/img/logos/logo-03.svg", gallery: buildGallery("03", "05", "08", "10"),
    hours: buildHours("08:00", "22:00"), closedDates: [], eveningStart: "17:00", ownerId: 9
  },
  {
    id: 4, name: "Rugova Football Park", city: "Peja", address: "Rr. e Rugovës 27, Peja",
    phone: "043 430 520", email: "info@rugovapark.example",
    description: "Open-air pitches with a view of the mountains. A running track surrounds the main field and small goals are available for training.",
    logo: "assets/img/logos/logo-04.svg", gallery: buildGallery("04", "11", "09", "03"),
    hours: buildHours("08:00", "22:00"), closedDates: [], eveningStart: "17:00", ownerId: 10
  },
  {
    id: 5, name: "Kalaja Field", city: "Prizren", address: "Rr. Marin Barleti 60, Prizren",
    phone: "044 540 625", email: "info@kalajafield.example",
    description: "Fenced 5v5 and 7v7 pitches that are perfect for a quick game after work. Bibs and balls are free of charge.",
    logo: "assets/img/logos/logo-05.svg", gallery: buildGallery("05", "03", "09"),
    hours: buildHours("10:00", "23:00"), closedDates: [], eveningStart: "17:00", ownerId: 11
  },
  {
    id: 6, name: "Gol Arena", city: "Gjakova", address: "Rr. Skënderbeu 19, Gjakova",
    phone: "045 650 730", email: "info@golarena.example",
    description: "Night football is what we do best. Bright floodlights, soft turf and warm showers, open until eleven.",
    logo: "assets/img/logos/logo-06.svg", gallery: buildGallery("06", "10", "12", "02"),
    hours: buildHours("12:00", "23:00"), closedDates: [], eveningStart: "17:00", ownerId: 12
  },
  {
    id: 7, name: "Ura Football Center", city: "Mitrovica", address: "Rr. Mbretëresha Teutë 33, Mitrovica",
    phone: "049 760 840", email: "info@uracenter.example",
    description: "A green spot surrounded by trees with an outdoor 7v7 pitch and an indoor hall. Closed on Mondays for maintenance.",
    logo: "assets/img/logos/logo-07.svg", gallery: buildGallery("07", "08", "05"),
    hours: buildHours("09:00", "22:00", ["monday"]), closedDates: [], eveningStart: "17:00", ownerId: 13
  },
  {
    id: 8, name: "Bregu Arena", city: "Prishtina", address: "Rr. Enver Maloku 74, Prishtina",
    phone: "043 870 950", email: "info@breguarena.example",
    description: "Full-size grass pitch for real 11v11 matches, plus a covered 5v5 court. Popular with company tournaments.",
    logo: "assets/img/logos/logo-08.svg", gallery: buildGallery("08", "07", "01", "06"),
    hours: buildHours("08:00", "22:00"), closedDates: [], eveningStart: "17:00", ownerId: 14
  }
];

/* Short helper so each field fits on one line. */
function buildField(id, businessId, name, type, setting, day, evening, weekend, photoNumber) {
  return {
    id, businessId, name, type, setting,
    prices: { day, evening, weekend },
    photo: `assets/img/fields/field-${photoNumber}.jpg`,
    active: true
  };
}

export const fields = [
  buildField(1, 1, "Princi 1", "5v5", "outdoor", 20, 28, 30, "01"),
  buildField(2, 1, "Princi 2", "7v7", "outdoor", 30, 40, 45, "02"),
  buildField(3, 1, "Princi Hall", "5v5", "indoor", 25, 35, 38, "12"),
  buildField(4, 1, "Princi Grande", "11v11", "outdoor", 60, 80, 90, "10"),
  buildField(5, 2, "Main Pitch", "11v11", "outdoor", 55, 75, 85, "05"),
  buildField(6, 2, "City Pitch", "7v7", "outdoor", 28, 36, 40, "04"),
  buildField(7, 2, "Small Arena", "5v5", "outdoor", 18, 25, 28, "09"),
  buildField(8, 3, "Green One", "7v7", "outdoor", 26, 34, 38, "03"),
  buildField(9, 3, "Green Two", "5v5", "outdoor", 18, 24, 26, "07"),
  buildField(10, 3, "Rain Court", "5v5", "indoor", 22, 30, 32, "13"),
  buildField(11, 4, "Mountain View", "11v11", "outdoor", 50, 65, 75, "11"),
  buildField(12, 4, "Track Side", "7v7", "outdoor", 25, 32, 36, "08"),
  buildField(13, 5, "Castle 1", "5v5", "outdoor", 17, 23, 25, "09"),
  buildField(14, 5, "Castle 2", "5v5", "outdoor", 17, 23, 25, "01"),
  buildField(15, 5, "Castle Big", "7v7", "outdoor", 26, 33, 37, "06"),
  buildField(16, 6, "Night Pitch", "7v7", "outdoor", 27, 36, 40, "07"),
  buildField(17, 6, "Cage Court", "5v5", "indoor", 20, 28, 30, "15"),
  buildField(18, 7, "Forest Pitch", "7v7", "outdoor", 24, 30, 34, "02"),
  buildField(19, 7, "Ura Hall", "5v5", "indoor", 19, 26, 28, "14"),
  buildField(20, 8, "Bregu Main", "11v11", "outdoor", 58, 78, 88, "10"),
  buildField(21, 8, "Covered Court", "5v5", "indoor", 24, 33, 36, "14"),
  buildField(22, 8, "Bregu Seven", "7v7", "outdoor", 30, 39, 44, "04")
];

function buildUser(id, name, email, phone, role, businessId, createdAt) {
  return { id, name, email, phone, role, businessId, createdAt };
}

const users = [
  buildUser(1, "Arben Krasniqi", "player@demo.com", "044 111 222", "player", null, dayFromToday(-300)),
  buildUser(2, "Blerim Hoxha", "player2@demo.com", "045 222 333", "player", null, dayFromToday(-250)),
  buildUser(3, "Driton Gashi", "driton@demo.com", "049 333 444", "player", null, dayFromToday(-210)),
  buildUser(4, "Erion Berisha", "erion@demo.com", "043 444 555", "player", null, dayFromToday(-160)),
  buildUser(5, "Faton Shala", "faton@demo.com", "044 555 666", "player", null, dayFromToday(-120)),
  buildUser(6, "Gent Morina", "gent@demo.com", "045 666 777", "player", null, dayFromToday(-60)),
  buildUser(7, "Agron Bytyqi", "business@demo.com", "044 100 200", "business", 1, dayFromToday(-400)),
  buildUser(8, "Besnik Rama", "ferizaj@demo.com", "045 210 300", "business", 2, dayFromToday(-390)),
  buildUser(9, "Ilir Kastrati", "gjelber@demo.com", "049 320 400", "business", 3, dayFromToday(-380)),
  buildUser(10, "Liridon Kelmendi", "rugova@demo.com", "043 430 500", "business", 4, dayFromToday(-370)),
  buildUser(11, "Mentor Thaçi", "kalaja@demo.com", "044 540 600", "business", 5, dayFromToday(-360)),
  buildUser(12, "Naim Zeka", "gol@demo.com", "045 650 700", "business", 6, dayFromToday(-350)),
  buildUser(13, "Orges Hasani", "ura@demo.com", "049 760 800", "business", 7, dayFromToday(-340)),
  buildUser(14, "Petrit Aliu", "bregu@demo.com", "043 870 900", "business", 8, dayFromToday(-330))
];

function buildReview(id, businessId, userId, stars, comment, dayOffset) {
  const user = users.find((item) => item.id === userId);
  return { id, businessId, userId, name: user.name, stars, comment, date: dayFromToday(dayOffset) };
}

export const reviews = [
  buildReview(1, 1, 1, 5, "Great turf and the floodlights are really strong. Our weekly game is always here.", -12),
  buildReview(2, 1, 2, 5, "Easy to find, clean changing rooms and friendly staff.", -10),
  buildReview(3, 1, 3, 4, "Very good pitch. Parking can be difficult after six.", -30),
  buildReview(4, 1, 4, 5, "The indoor hall saved our game on a rainy evening.", -45),
  buildReview(5, 1, 5, 4, "Good value, but the evening hours fill up quickly.", -52),
  buildReview(6, 1, 6, 4, "The big pitch is excellent for a proper match.", -4),
  buildReview(7, 2, 3, 5, "The best 11v11 pitch we have played on so far.", -11),
  buildReview(8, 2, 1, 4, "Nice place with free parking. Showers could be warmer.", -26),
  buildReview(9, 2, 6, 5, "Booked in one minute and everything was ready for us.", -40),
  buildReview(10, 3, 4, 5, "Quiet, green and well looked after.", -8),
  buildReview(11, 3, 2, 4, "New turf feels great. A bit far from the centre.", -33),
  buildReview(12, 4, 5, 4, "Beautiful view and a good surface.", -21),
  buildReview(13, 4, 3, 3, "Nice pitch, but the lights are a little weak.", -36),
  buildReview(14, 5, 6, 4, "Perfect for five-a-side after work.", -15),
  buildReview(15, 5, 1, 5, "Free bibs and balls, so you only need to show up.", -28),
  buildReview(16, 6, 5, 5, "Playing here at night feels like a real stadium.", -1),
  buildReview(17, 6, 2, 4, "Soft turf and warm showers. We will come back.", -19),
  buildReview(18, 7, 6, 3, "Decent hall, but the goals need new nets.", -24),
  buildReview(19, 7, 4, 4, "Lovely location between the trees.", -47),
  buildReview(20, 8, 3, 5, "A proper grass pitch and very helpful owners.", -17),
  buildReview(21, 8, 5, 4, "Covered court is great in winter.", -38)
];
