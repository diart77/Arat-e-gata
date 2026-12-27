/* Businesses page (SPEC.md 1.2) */

const searchInput = document.getElementById("search");
const filterForm = document.getElementById("filters");
const cityFilter = document.getElementById("filter-city");
const ratingFilter = document.getElementById("filter-rating");
const sortSelect = document.getElementById("sort");
const grid = document.getElementById("business-grid");
const dialog = document.getElementById("details-dialog");
const detailsContent = document.getElementById("details-content");

let openBusinessId = null;
let galleryIndex = 0;
let visibleReviews = 5;

/* ---------- Search, filters and sorting ---------- */

function getCheckedValues(name) {
  return [...filterForm.querySelectorAll(`[name="${name}"]:checked`)].map((input) => input.value);
}

function getFilteredBusinesses() {
  const searchText = searchInput.value.trim().toLowerCase();
  const types = getCheckedValues("type");
  const settings = getCheckedValues("setting");

  return getData("businesses")
    .filter((business) => business.name.toLowerCase().includes(searchText))
    .filter((business) => cityFilter.value === "" || business.city === cityFilter.value)
    .filter((business) => getRating(business.id).average >= Number(ratingFilter.value))
    .filter((business) => {
      /* One and the same field must match both the type and the setting. */
      if (types.length === 0 && settings.length === 0) return true;
      return getActiveFields(business.id).some(
        (field) =>
          (types.length === 0 || types.includes(field.type)) &&
          (settings.length === 0 || settings.includes(field.setting))
      );
    });
}

function sortBusinesses(businesses) {
  const lowestPrice = (business) => getLowestPrice(business.id) ?? Infinity;
  const sorters = {
    rating: (a, b) => getRating(b.id).average - getRating(a.id).average,
    price: (a, b) => (lowestPrice(a) === lowestPrice(b) ? 0 : lowestPrice(a) - lowestPrice(b)),
    name: (a, b) => a.name.localeCompare(b.name)
  };
  return businesses.sort(sorters[sortSelect.value]);
}

function renderBusinesses() {
  const businesses = sortBusinesses(getFilteredBusinesses());
  grid.innerHTML = businesses
    .map((business) => {
      const buttons = `<div class="card-actions">
        <button type="button" class="btn btn-outline btn-small" data-details="${business.id}"
          aria-label="View details of ${escapeHTML(business.name)}">View details</button>
        <a class="btn btn-primary btn-small" href="reservations.html?business=${business.id}"
          aria-label="Book at ${escapeHTML(business.name)}">Book</a>
      </div>`;
      return getBusinessCardHTML(business, buttons);
    })
    .join("");
  document.getElementById("result-count").textContent =
    `${pluralize(businesses.length, "business", "businesses")} found`;
  document.getElementById("empty-state").hidden = businesses.length > 0;
}

function clearFilters() {
  filterForm.reset();
  searchInput.value = "";
  renderBusinesses();
}

/* ---------- Details: HTML of each part ---------- */

function getGalleryPhotos(business) {
  return business.gallery.length > 0 ? business.gallery : [DEFAULT_COVER];
}

function getGalleryHTML(business) {
  const photos = getGalleryPhotos(business);
  const name = escapeHTML(business.name);
  const thumbs = photos
    .map((photo, index) => `<button type="button" data-photo="${index}" aria-label="Show photo ${index + 1}">
      <img src="${getImageSrc(photo)}" alt="" width="88" height="55"></button>`)
    .join("");
  const arrows = photos.length < 2 ? "" : `
    <button type="button" class="icon-button gallery-previous" data-step="-1" aria-label="Previous photo">←</button>
    <button type="button" class="icon-button gallery-next" data-step="1" aria-label="Next photo">→</button>`;
  return `<div>
    <div class="gallery-main">
      <img id="gallery-image" src="${getImageSrc(photos[0])}" alt="${name}, photo 1 of ${photos.length}" width="1200" height="675">
      ${arrows}
    </div>
    <div class="gallery-thumbs">${thumbs}</div>
  </div>`;
}

function getHoursTableHTML(business) {
  const todayName = DAY_NAMES[new Date().getDay()];
  const rows = WEEK_DAYS.map((day) => {
    const hours = business.hours[day];
    const text = hours.closed ? "Closed" : `${hours.open} – ${hours.close}`;
    const isToday = day === todayName;
    return `<tr${isToday ? ' class="is-today"' : ""}>
      <th scope="row">${capitalize(day)}${isToday ? " (today)" : ""}</th><td>${text}</td></tr>`;
  });
  return `<table class="hours-list"><tbody>${rows.join("")}</tbody></table>`;
}

function getFieldRowsHTML(business) {
  const fields = getActiveFields(business.id);
  if (fields.length === 0) return `<p class="text-muted">This business has not added any fields yet.</p>`;
  return fields
    .map((field) => `<li class="details-field">
      <div>
        <h4>${escapeHTML(field.name)}</h4>
        <span class="tag">${field.type}</span> <span class="tag">${capitalize(field.setting)}</span>
      </div>
      <p class="details-prices">Day ${formatShortPrice(field.prices.day)} · Evening ${formatShortPrice(field.prices.evening)} · Weekend ${formatShortPrice(field.prices.weekend)}</p>
      <a class="btn btn-primary btn-small" href="reservations.html?field=${field.id}" aria-label="Book ${escapeHTML(field.name)}">Book</a>
    </li>`)
    .join("");
}

function getBusinessReviews(businessId) {
  return getData("reviews")
    .filter((review) => review.businessId === businessId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

function getReviewsHTML(business) {
  const reviews = getBusinessReviews(business.id);
  if (reviews.length === 0) return `<p class="text-muted">No reviews yet. Be the first one.</p>`;

  const bars = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((review) => review.stars === stars).length;
    const percent = Math.round((count / reviews.length) * 100);
    return `<li><span>${stars}★</span>
      <progress value="${percent}" max="100" aria-label="${stars} star reviews"></progress>
      <span>${percent}%</span></li>`;
  });
  const items = reviews.slice(0, visibleReviews).map((review) => `<li class="review">
    <div class="review-head">
      <strong>${escapeHTML(review.name)}</strong> ${getStarsHTML(review.stars)}
      <span class="text-muted text-small">${formatDate(review.date)}</span>
    </div>
    <p>${escapeHTML(review.comment)}</p>
  </li>`);
  const showMore = reviews.length > visibleReviews
    ? `<button type="button" class="btn btn-outline btn-small" id="show-more">Show more</button>`
    : "";
  return `${getRatingHTML(business.id)}
    <ul class="breakdown">${bars.join("")}</ul>
    <ul>${items.join("")}</ul>
    ${showMore}`;
}

function getReviewFormHTML(business) {
  const user = getCurrentUser();
  if (!user) {
    const link = getLoginLink(`pages/businesses.html?id=${business.id}`);
    return `<p><a href="${link}">Log in to leave a review</a></p>`;
  }
  if (user.role !== "player") return `<p class="text-muted">Only players can leave reviews.</p>`;

  const ownReview = getBusinessReviews(business.id).find((review) => review.userId === user.id);
  const stars = [1, 2, 3, 4, 5]
    .map((number) => `<label><input class="visually-hidden" type="radio" name="stars" value="${number}"
      ${ownReview && ownReview.stars === number ? "checked" : ""}
      aria-label="${pluralize(number, "star")}">★</label>`)
    .join("");
  return `<form class="panel form-stack review-form" id="review-form" novalidate>
    <h3>${ownReview ? "Edit your review" : "Write a review"}</h3>
    <div class="field">
      <span class="field-label" id="stars-label">Your rating</span>
      <div class="star-picker" role="radiogroup" aria-labelledby="stars-label" id="star-picker" tabindex="-1">${stars}</div>
    </div>
    <div class="field">
      <label for="review-comment">Comment</label>
      <textarea id="review-comment" maxlength="400">${ownReview ? escapeHTML(ownReview.comment) : ""}</textarea>
    </div>
    <div><button type="submit" class="btn btn-primary">${ownReview ? "Update review" : "Send review"}</button></div>
  </form>`;
}

/* ---------- Details: behaviour ---------- */

function renderDetails() {
  const business = getById("businesses", openBusinessId);
  const phoneLink = "+383" + business.phone.replace(/\s/g, "").slice(1);
  detailsContent.innerHTML = `
    <div class="dialog-head details-title-row">
      <div>
        <h2 id="details-title">${escapeHTML(business.name)}</h2>
        <div id="details-rating">${getRatingHTML(business.id)}</div>
      </div>
      <button type="button" class="icon-button" id="details-close" aria-label="Close">✕</button>
    </div>
    ${getGalleryHTML(business)}
    <div class="details-columns details-content">
      <section>
        <h3>About</h3>
        <p>${escapeHTML(business.description || "No description yet.")}</p>
        <address class="contact-list">
          <span>${escapeHTML(business.address)}</span>
          <span><a href="tel:${escapeHTML(phoneLink)}">${escapeHTML(business.phone)}</a></span>
          <span><a href="mailto:${escapeHTML(business.email)}">${escapeHTML(business.email)}</a></span>
        </address>
      </section>
      <section>
        <h3>Opening hours</h3>
        ${getHoursTableHTML(business)}
      </section>
    </div>
    <section class="details-section details-content">
      <h3>Fields</h3>
      <ul>${getFieldRowsHTML(business)}</ul>
    </section>
    <section class="details-section details-content">
      <h3>Reviews</h3>
      <div id="details-reviews">${getReviewsHTML(business)}</div>
      ${getReviewFormHTML(business)}
    </section>`;
  markCurrentThumb();
  setupReviewForm();
}

function openDetails(businessId) {
  if (!getById("businesses", businessId)) return;
  openBusinessId = Number(businessId);
  galleryIndex = 0;
  visibleReviews = 5;
  renderDetails();
  dialog.showModal();
  dialog.scrollTop = 0;
  document.getElementById("details-close").focus();
  history.replaceState(null, "", `?id=${openBusinessId}`);
}

function markCurrentThumb() {
  detailsContent.querySelectorAll("[data-photo]").forEach((thumb, index) => {
    thumb.setAttribute("aria-current", index === galleryIndex);
  });
}

/* Switches the large photo with the jQuery fadeOut / fadeIn effects. */
function showPhoto(index) {
  const business = getById("businesses", openBusinessId);
  const photos = getGalleryPhotos(business);
  galleryIndex = (index + photos.length) % photos.length;
  markCurrentThumb();

  $("#gallery-image").stop(true, true).fadeOut(150, function () {
    const image = this;
    delete image.dataset.fallback;
    const thumb = detailsContent.querySelector(`[data-photo="${galleryIndex}"] img`);
    image.src = thumb.src;
    image.alt = `${business.name}, photo ${galleryIndex + 1} of ${photos.length}`;
    $(image).fadeIn(250);
  });
}

function setupReviewForm() {
  const form = document.getElementById("review-form");
  if (!form) return;
  const picker = document.getElementById("star-picker");
  const comment = document.getElementById("review-comment");
  const getStars = () => Number((form.querySelector('[name="stars"]:checked') || {}).value || 0);

  const validate = setupValidation([
    { input: picker, check: () => (getStars() === 0 ? "Choose 1 to 5 stars" : "") },
    { input: comment, check: () => (comment.value.trim().length < 10 ? "Write at least 10 characters" : "") }
  ]);
  picker.addEventListener("change", () => showFieldError(picker, ""));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (validate()) saveReview(getStars(), comment.value.trim());
  });
}

/* A player has one review per business. Sending the form again replaces it. */
function saveReview(stars, comment) {
  const user = getCurrentUser();
  const reviews = getData("reviews");
  const ownReview = reviews.find((review) => review.userId === user.id && review.businessId === openBusinessId);
  const today = toISODate(new Date());

  if (ownReview) {
    Object.assign(ownReview, { stars, comment, date: today });
  } else {
    reviews.push({
      id: getNextId(reviews), businessId: openBusinessId, userId: user.id,
      name: user.name, stars, comment, date: today
    });
  }
  if (!saveData("reviews", reviews)) return;
  renderDetails();
  renderBusinesses();
  document.getElementById("details-close").focus();
  showToast("Thank you, your review is saved");
}

/* ---------- Events ---------- */

searchInput.addEventListener("input", renderBusinesses);
filterForm.addEventListener("change", renderBusinesses);
filterForm.addEventListener("submit", (event) => event.preventDefault());
sortSelect.addEventListener("change", renderBusinesses);
document.querySelectorAll("[data-clear]").forEach((button) => button.addEventListener("click", clearFilters));

grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-details]");
  if (button) openDetails(button.dataset.details);
});

detailsContent.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.id === "details-close") dialog.close();
  if (button.dataset.photo) showPhoto(Number(button.dataset.photo));
  if (button.dataset.step) showPhoto(galleryIndex + Number(button.dataset.step));
  if (button.id === "show-more") {
    visibleReviews += 5;
    document.getElementById("details-reviews").innerHTML = getReviewsHTML(getById("businesses", openBusinessId));
  }
});

dialog.addEventListener("close", () => {
  history.replaceState(null, "", window.location.pathname);
  const cardButton = grid.querySelector(`[data-details="${openBusinessId}"]`);
  if (cardButton) cardButton.focus();
});

fillCitySelect(cityFilter, "All cities");
setupDialog(dialog);
renderBusinesses();

const idFromUrl = new URLSearchParams(window.location.search).get("id");
if (idFromUrl) openDetails(idFromUrl);
