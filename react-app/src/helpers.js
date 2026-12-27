import { fields, reviews, toISODate } from "./data";

export const FIELD_TYPES = ["5v5", "7v7", "11v11"];
export const EMPTY_FILTERS = { city: "", minRating: 0, types: [], settings: [] };
const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export const todayName = DAY_NAMES[new Date().getDay()];

export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getRating(businessReviews) {
  if (businessReviews.length === 0) return 0;
  const total = businessReviews.reduce((sum, review) => sum + review.stars, 0);
  return Math.round((total / businessReviews.length) * 10) / 10;
}

/* Adds the fields, reviews, rating and lowest price to a business,
   so components receive everything they need as one prop. */
export function addDetails(business) {
  const ownFields = fields.filter((field) => field.businessId === business.id && field.active);
  const ownReviews = reviews
    .filter((review) => review.businessId === business.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  return {
    ...business,
    fields: ownFields,
    reviews: ownReviews,
    rating: getRating(ownReviews),
    lowestPrice: Math.min(...ownFields.map((field) => field.prices.day)),
  };
}

export function getTodayText(business) {
  const hours = business.hours[todayName];
  const isClosed = hours.closed || business.closedDates.includes(toISODate(new Date()));
  return isClosed ? "Closed today" : `Open today ${hours.open}–${hours.close}`;
}

export function filterBusinesses(businesses, searchText, filters) {
  const wantedName = searchText.trim().toLowerCase();
  return businesses
    .filter((business) => business.name.toLowerCase().includes(wantedName))
    .filter((business) => filters.city === "" || business.city === filters.city)
    .filter((business) => business.rating >= filters.minRating)
    .filter((business) =>
      business.fields.some(
        (field) =>
          (filters.types.length === 0 || filters.types.includes(field.type)) &&
          (filters.settings.length === 0 || filters.settings.includes(field.setting))
      )
    );
}

export function sortBusinesses(businesses, sortBy) {
  const sorters = {
    rating: (a, b) => b.rating - a.rating,
    price: (a, b) => a.lowestPrice - b.lowestPrice,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return [...businesses].sort(sorters[sortBy]);
}
