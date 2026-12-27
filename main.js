/* Shared helpers used by every page (SPEC.md 0.3 and 0.4). */

/* Path from the current page to the site root: "" on Home, "../" inside pages/ and admin/. */
const ROOT = document.body.dataset.root || "";

const PLAYER_LIMITS = {
  "5v5": { min: 6, max: 14 },
  "7v7": { min: 10, max: 18 },
  "11v11": { min: 18, max: 30 }
};
const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const CITIES = ["Prishtina", "Prizren", "Ferizaj", "Peja", "Gjakova", "Mitrovica", "Gjilan"];
const RULE_LABELS = { day: "Day rate", evening: "Evening rate", weekend: "Weekend rate" };
const DEFAULT_COVER = "assets/img/default-pitch.svg";
const DEFAULT_LOGO = "assets/img/logos/default-logo.svg";

/* ---------- Data in localStorage ---------- */

function getData(key) {
  return JSON.parse(localStorage.getItem(key)) || [];
}

/* Returns false when the browser storage is full, so the page can skip its success message. */
function saveData(key, array) {
  try {
    localStorage.setItem(key, JSON.stringify(array));
    return true;
  } catch (error) {
    showToast("Browser storage is full. Remove some uploaded photos and try again.", "error");
    return false;
  }
}

function initData() {
  const seeds = {
    businesses: SEED_BUSINESSES,
    fields: SEED_FIELDS,
    users: SEED_USERS,
    joinRequests: SEED_JOIN_REQUESTS,
    reviews: SEED_REVIEWS
  };
  Object.keys(seeds).forEach((key) => {
    if (localStorage.getItem(key) === null) saveData(key, seeds[key]);
  });

  if (localStorage.getItem("reservations") === null) {
    const reservations = SEED_RESERVATIONS.map((reservation) => {
      const field = getById("fields", reservation.fieldId);
      const rate = getPriceForSlot(field, reservation.date, timeToHours(reservation.time));
      return { ...reservation, totalPrice: rate * reservation.duration };
    });
    saveData("reservations", reservations);
  }
  completePastReservations();
}

/* Confirmed reservations become "completed" once their end time has passed. */
function completePastReservations() {
  const reservations = getData("reservations");
  let changed = false;
  reservations.forEach((reservation) => {
    if (reservation.status === "confirmed" && getReservationEnd(reservation) < new Date()) {
      reservation.status = "completed";
      changed = true;
    }
  });
  if (changed) saveData("reservations", reservations);
}

function getById(key, id) {
  return getData(key).find((item) => item.id === Number(id));
}

function getNextId(array) {
  return array.reduce((highest, item) => Math.max(highest, item.id), 0) + 1;
}

/* Changes some properties of one saved item. updateItem("fields", 3, { active: false }) */
function updateItem(key, id, changes) {
  const items = getData(key).map((item) => (item.id === Number(id) ? { ...item, ...changes } : item));
  return saveData(key, items);
}

function generateCode() {
  const usedCodes = getData("reservations").map((reservation) => reservation.code);
  let code;
  do {
    code = "AEG-" + Math.floor(1000 + Math.random() * 9000);
  } while (usedCodes.includes(code));
  return code;
}

/* ---------- Logged-in user ---------- */

/* "Remember me" keeps the login in localStorage, otherwise it lasts until the browser tab closes. */
function setCurrentUser(user, remember) {
  localStorage.removeItem("currentUser");
  sessionStorage.removeItem("currentUser");
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem("currentUser", JSON.stringify({ id: user.id }));
}

function getCurrentUser() {
  const saved = sessionStorage.getItem("currentUser") || localStorage.getItem("currentUser");
  if (!saved) return null;
  return getById("users", JSON.parse(saved).id) || null;
}

function logout() {
  localStorage.removeItem("currentUser");
  sessionStorage.removeItem("currentUser");
  window.location.href = ROOT + "index.html";
}

/* Current page relative to the site root, for example "pages/fields.html?city=Peja". */
function getCurrentPage() {
  const parts = window.location.pathname.split("/");
  const fileName = parts.pop() || "index.html";
  const folder = ROOT === "" ? "" : parts.pop() + "/";
  return folder + fileName + window.location.search;
}

function getLoginLink(page = getCurrentPage()) {
  return `${ROOT}pages/login.html?redirect=${encodeURIComponent(page)}`;
}

/* Returns the user when the role matches. Otherwise it opens the login page and returns null. */
function requireRole(role) {
  const user = getCurrentUser();
  if (user && user.role === role) return user;
  window.location.replace(getLoginLink());
  return null;
}

/* ---------- Text and dates ---------- */

/* Makes text typed by users safe to put inside HTML. */
function escapeHTML(text) {
  const symbols = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  return String(text).replace(/[&<>"']/g, (symbol) => symbols[symbol]);
}

function getImageSrc(path) {
  const isExternal = /^(https?:|data:image\/)/i.test(path);
  return escapeHTML(isExternal ? path : ROOT + path);
}

function formatPrice(amount) {
  return "€" + Number(amount).toFixed(2);
}

/* €20 instead of €20.00, but €20.50 stays complete. */
function formatShortPrice(amount) {
  return Number.isInteger(amount) ? "€" + amount : formatPrice(amount);
}

function parseDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(isoDate) {
  const date = parseDate(isoDate);
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  const month = date.toLocaleDateString("en-GB", { month: "short" }).slice(0, 3);
  return `${weekday}, ${date.getDate()} ${month} ${date.getFullYear()}`;
}

/* timeFromNow(date) → "in 3 days" or "2 hours ago" */
function timeFromNow(date) {
  const minutes = Math.round((new Date(date) - new Date()) / 60000);
  const distance = Math.abs(minutes);
  let amount = distance;
  let unit = "minute";
  if (distance < 1) return "just now";
  if (distance >= 1440) {
    amount = Math.round(distance / 1440);
    unit = "day";
  } else if (distance >= 60) {
    amount = Math.round(distance / 60);
    unit = "hour";
  }
  const text = pluralize(amount, unit);
  return minutes > 0 ? `in ${text}` : `${text} ago`;
}

function pluralize(count, word, plural = word + "s") {
  return `${count} ${count === 1 ? word : plural}`;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function getFirstName(name) {
  return name.trim().split(/\s+/)[0];
}

/* "Arben Krasniqi" → "AK" */
function getInitials(name) {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1].charAt(0) : "";
  return (words[0].charAt(0) + last).toUpperCase();
}

/* ---------- Times and reservations ---------- */

/* "18:30" → 18.5 */
function timeToHours(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours + minutes / 60;
}

/* 18.5 → "18:30" */
function hoursToTime(value) {
  const hours = Math.floor(value);
  const minutes = Math.round((value - hours) * 60);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function getTimeRange(reservation) {
  const end = timeToHours(reservation.time) + reservation.duration;
  return `${reservation.time} – ${hoursToTime(end)}`;
}

function getReservationStart(reservation) {
  const date = parseDate(reservation.date);
  const start = timeToHours(reservation.time);
  date.setHours(Math.floor(start), Math.round((start % 1) * 60));
  return date;
}

function getReservationEnd(reservation) {
  return new Date(getReservationStart(reservation).getTime() + reservation.duration * 3600000);
}

function hasStarted(reservation) {
  return getReservationStart(reservation) <= new Date();
}

/* Not cancelled and not finished yet. */
function isUpcoming(reservation) {
  return reservation.status !== "cancelled" && getReservationEnd(reservation) > new Date();
}

/* Opening hours of a business on a date, or null when it is closed that day. */
function getHoursForDate(business, isoDate) {
  const dayHours = business.hours[DAY_NAMES[parseDate(isoDate).getDay()]];
  if (dayHours.closed || business.closedDates.includes(isoDate)) return null;
  return dayHours;
}

/* A slot is free when no other active reservation of the field overlaps it. */
function isSlotFree(fieldId, isoDate, startHour, duration) {
  const endHour = startHour + duration;
  return !getData("reservations").some((reservation) => {
    if (reservation.fieldId !== fieldId || reservation.date !== isoDate) return false;
    if (reservation.status === "cancelled") return false;
    const bookedStart = timeToHours(reservation.time);
    const bookedEnd = bookedStart + reservation.duration;
    return startHour < bookedEnd && endHour > bookedStart;
  });
}

/* Cancels a reservation. Its pending and approved join requests become rejected. */
function cancelReservation(id) {
  updateItem("reservations", id, { status: "cancelled" });
  const requests = getData("joinRequests").map((request) => {
    const isActive = request.status === "pending" || request.status === "approved";
    if (request.reservationId !== Number(id) || !isActive) return request;
    return { ...request, status: "rejected", answeredAt: new Date().toISOString() };
  });
  saveData("joinRequests", requests);
}

/* ---------- Prices ---------- */

/* Which of the 3 prices applies: "day", "evening" or "weekend". */
function getPriceRule(field, isoDate, hour) {
  const weekday = parseDate(isoDate).getDay();
  if (weekday === 0 || weekday === 6) return "weekend";
  const business = getById("businesses", field.businessId);
  const eveningStart = timeToHours(business.eveningStart || "17:00");
  return hour >= eveningStart ? "evening" : "day";
}

function getPriceForSlot(field, isoDate, hour) {
  return field.prices[getPriceRule(field, isoDate, hour)];
}

function getActiveFields(businessId) {
  return getData("fields").filter((field) => field.businessId === businessId && field.active);
}

/* Cheapest day price of the active fields, or null when the business has no fields yet. */
function getLowestPrice(businessId) {
  const prices = getActiveFields(businessId).map((field) => field.prices.day);
  return prices.length === 0 ? null : Math.min(...prices);
}

/* ---------- Ratings ---------- */

function getRating(businessId) {
  const reviews = getData("reviews").filter((review) => review.businessId === businessId);
  if (reviews.length === 0) return { average: 0, count: 0 };
  const total = reviews.reduce((sum, review) => sum + review.stars, 0);
  return { average: Math.round((total / reviews.length) * 10) / 10, count: reviews.length };
}

/* Five stars, each one full, half or empty. */
function getStarsHTML(rating) {
  const roundedToHalf = Math.round(rating * 2) / 2;
  let stars = "";
  for (let number = 1; number <= 5; number++) {
    let type = "empty";
    if (roundedToHalf >= number) type = "full";
    else if (roundedToHalf === number - 0.5) type = "half";
    stars += `<span class="star star-${type}" aria-hidden="true">★</span>`;
  }
  return `<span class="stars" role="img" aria-label="${rating} out of 5 stars">${stars}</span>`;
}

function getRatingHTML(businessId) {
  const rating = getRating(businessId);
  if (rating.count === 0) return `<p class="rating"><span class="text-muted">No reviews yet</span></p>`;
  return `<p class="rating">${getStarsHTML(rating.average)} <strong>${rating.average.toFixed(1)}</strong>
    <span class="text-muted">(${pluralize(rating.count, "review")})</span></p>`;
}

/* ---------- Joining games ---------- */

function getRequestsFor(reservationId, status) {
  return getData("joinRequests").filter(
    (request) => request.reservationId === reservationId && request.status === status
  );
}

function getApprovedCount(reservation) {
  return getRequestsFor(reservation.id, "approved").length;
}

function getFreeSpots(reservation) {
  return Math.max(0, reservation.openSpots - getApprovedCount(reservation));
}

/* Pending requests on the user's own games that have not started yet (navbar badge). */
function getPendingRequestsCount(userId) {
  const openGames = getData("reservations").filter(
    (item) => item.organizerId === userId && item.status !== "cancelled" && !hasStarted(item)
  );
  return openGames.reduce((sum, item) => sum + getRequestsFor(item.id, "pending").length, 0);
}

/* "8 / 10 players" with a progress bar */
function getPlayersBarHTML(reservation) {
  const joined = reservation.players + getApprovedCount(reservation);
  const total = reservation.players + reservation.openSpots;
  return `<div class="players-bar">
    <span>${joined} / ${total} players</span>
    <progress value="${joined}" max="${total}" aria-label="Players">${joined} of ${total}</progress>
  </div>`;
}

/* ---------- Small HTML pieces ---------- */

function isOpenToday(business) {
  const hours = getHoursForDate(business, toISODate(new Date()));
  if (!hours) return { open: false, text: "Closed today" };
  return { open: true, text: `Open today ${hours.open}–${hours.close}` };
}

function getStatusBadge(status) {
  return `<span class="badge badge-${status}">${capitalize(status)}</span>`;
}

function getAvatarHTML(name) {
  return `<span class="avatar" aria-hidden="true">${escapeHTML(getInitials(name))}</span>`;
}

function getTypeTags(fields) {
  const types = Object.keys(PLAYER_LIMITS).filter((type) => fields.some((field) => field.type === type));
  return types.map((type) => `<span class="tag">${type}</span>`).join("");
}

/* The public business card. Home, Businesses and the admin preview all use it.
   actionsHTML holds the buttons, because each page needs different ones. */
function getBusinessCardHTML(business, actionsHTML = "") {
  const fields = getActiveFields(business.id);
  const lowestPrice = getLowestPrice(business.id);
  const today = isOpenToday(business);
  const cover = business.gallery[0] || DEFAULT_COVER;
  const price = lowestPrice === null
    ? "No fields yet"
    : `from <strong>${formatShortPrice(lowestPrice)}</strong>/hour`;

  return `<article class="card business-card" data-id="${business.id}">
    <div class="card-media">
      <img src="${getImageSrc(cover)}" alt="Football venue ${escapeHTML(business.name)}" loading="lazy" width="600" height="375">
      <span class="tag tag-dark card-city">${escapeHTML(business.city)}</span>
      <img class="card-logo" src="${getImageSrc(business.logo || DEFAULT_LOGO)}" alt="${escapeHTML(business.name)} logo" width="56" height="56">
    </div>
    <div class="card-body">
      <h3>${escapeHTML(business.name)}</h3>
      ${getRatingHTML(business.id)}
      <p class="card-tags"><span>${pluralize(fields.length, "field")}</span> ${getTypeTags(fields)}</p>
      <div class="card-facts">
        <p class="card-price">${price}</p>
        <p class="${today.open ? "text-open" : "text-closed"}">${today.text}</p>
      </div>
      ${actionsHTML}
    </div>
  </article>`;
}

function fillCitySelect(select, firstLabel) {
  const options = CITIES.map((city) => `<option value="${city}">${city}</option>`).join("");
  select.innerHTML = `<option value="">${firstLabel}</option>${options}`;
}

/* Turns every <i data-lucide="name"> into an SVG icon. Call it again after adding HTML. */
function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

/* ---------- Feedback: toasts and dialogs ---------- */

function showToast(message, type = "success") {
  let container = document.querySelector(".toast-container");
  if (!container) {
    container = document.createElement("div");
    container.className = "toast-container";
    container.setAttribute("role", "status");
  }
  /* An open <dialog> covers the rest of the page, so the toast has to live inside it. */
  (document.querySelector("dialog[open]") || document.body).append(container);

  const toast = document.createElement("p");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.append(toast);
  setTimeout(() => toast.remove(), 3000);
}

/* Shows a toast on the next page, used when a form redirects after saving. */
function showToastAfterRedirect(message) {
  sessionStorage.setItem("nextToast", message);
}

/* Every pop-up is a <dialog>. showModal() makes the browser keep the focus inside,
   close it with Esc and give the focus back afterwards. */
function setupDialog(dialog) {
  dialog.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => dialog.close());
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    const toasts = dialog.querySelector(".toast-container");
    if (toasts) document.body.append(toasts);
  });
}

/* In-page replacement for confirm(). Needs no HTML in the page. */
function askConfirmation(title, message, confirmLabel, onConfirm) {
  const dialog = document.createElement("dialog");
  dialog.className = "dialog dialog-small";
  dialog.setAttribute("aria-labelledby", "confirm-title");
  dialog.innerHTML = `<div class="dialog-content">
    <h2 id="confirm-title">${escapeHTML(title)}</h2>
    <p>${escapeHTML(message)}</p>
    <div class="button-row">
      <button type="button" class="btn btn-outline" data-close>Go back</button>
      <button type="button" class="btn btn-danger" data-confirm>${escapeHTML(confirmLabel)}</button>
    </div>
  </div>`;
  document.body.append(dialog);
  setupDialog(dialog);
  dialog.addEventListener("close", () => dialog.remove());
  dialog.querySelector("[data-confirm]").addEventListener("click", () => {
    dialog.close();
    onConfirm();
  });
  dialog.showModal();
}

/* ---------- Tabs ---------- */

/* Works on a role="tablist" whose buttons point to their panel with aria-controls.
   Returns a function that opens a tab by its button id. */
function setupTabs(tabList, onChange) {
  const tabs = [...tabList.querySelectorAll('[role="tab"]')];

  function openTab(tabId) {
    tabs.forEach((tab) => {
      const isSelected = tab.id === tabId;
      tab.setAttribute("aria-selected", isSelected);
      tab.tabIndex = isSelected ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !isSelected;
    });
    if (onChange) onChange(tabId);
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => openTab(tab.id));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      const nextTab = tabs[(index + step + tabs.length) % tabs.length];
      nextTab.focus();
      openTab(nextTab.id);
    });
  });
  return openTab;
}

/* ---------- Form validation ---------- */

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

/* "+383 44123456" or "044123456" → "044 123 456" */
function formatPhone(phone) {
  const digits = phone.replace(/\D/g, "").replace(/^(00)?383/, "0");
  if (digits.length !== 9) return phone.trim();
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

function isValidPhone(phone) {
  return /^04\d \d{3} \d{3}$/.test(formatPhone(phone));
}

function isEmailTaken(email, ownUserId = null) {
  const wanted = email.trim().toLowerCase();
  return getData("users").some((user) => user.email.toLowerCase() === wanted && user.id !== ownUserId);
}

/* Shows (or clears, when the message is empty) the red text under one form field. */
function showFieldError(input, message) {
  const wrapper = input.closest(".field");
  let error = wrapper.querySelector(".field-error");
  if (!error) {
    error = document.createElement("p");
    error.className = "field-error";
    error.id = `${input.id}-error`;
    wrapper.append(error);
  }
  error.textContent = message;
  error.hidden = message === "";
  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", error.id);
  } else {
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
  }
}

/* rules: [{ input, check }], where check() returns an error message or "".
   Each field is checked when the visitor leaves it. The returned function
   checks all of them and focuses the first wrong one. */
function setupValidation(rules) {
  rules.forEach(({ input, check }) => {
    input.addEventListener("blur", () => {
      if (input.value !== "") showFieldError(input, check());
    });
    input.addEventListener("input", () => {
      if (input.hasAttribute("aria-invalid")) showFieldError(input, check());
    });
  });
  return function validateAll() {
    const invalid = rules.filter(({ input, check }) => {
      const message = check();
      showFieldError(input, message);
      return message !== "";
    });
    if (invalid.length > 0) invalid[0].input.focus();
    return invalid.length === 0;
  };
}

/* Common checks, so every form shows the same messages. */
const checks = {
  required: (input, label) => (input.value.trim() === "" ? `${label} is required` : ""),
  email: (input) => {
    if (input.value.trim() === "") return "Email is required";
    return isValidEmail(input.value) ? "" : "Enter a valid email, e.g. name@example.com";
  },
  phone: (input) => {
    if (input.value.trim() === "") return "Phone is required";
    return isValidPhone(input.value) ? "" : "Use the format 04x xxx xxx";
  },
  newPassword: (input) => {
    if (input.value === "") return "Password is required";
    return input.value.length >= 8 ? "" : "Use at least 8 characters";
  }
};

function setupCounter(input, counter) {
  const update = () => {
    counter.textContent = `${input.value.length} / ${input.maxLength}`;
  };
  input.addEventListener("input", update);
  update();
  return update;
}

/* ---------- Passwords ---------- */

function getPasswordStrength(password) {
  const tests = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password)
  ];
  const score = tests.filter((passed) => passed).length;
  if (score === 4) return "strong";
  return score === 3 && tests[0] ? "medium" : "weak";
}

function setupPasswordMeter(input, meter) {
  const update = () => {
    const strength = input.value === "" ? "" : getPasswordStrength(input.value);
    meter.dataset.strength = strength;
    meter.querySelector(".meter-label").textContent = strength ? capitalize(strength) : "";
  };
  input.addEventListener("input", update);
  update();
  return update;
}

/* The change-password form in Profile and in the admin Business Profile. */
function setupPasswordChange(form) {
  const current = form.querySelector("#current-password");
  const next = form.querySelector("#new-password");
  const confirm = form.querySelector("#confirm-password");
  const updateMeter = setupPasswordMeter(next, form.querySelector(".password-meter"));

  const validate = setupValidation([
    {
      input: current,
      check: () => (current.value === getCurrentUser().password ? "" : "Current password is not correct")
    },
    { input: next, check: () => checks.newPassword(next) },
    {
      input: confirm,
      check: () => (confirm.value !== "" && confirm.value === next.value ? "" : "Passwords do not match")
    }
  ]);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validate()) return;
    if (!updateItem("users", getCurrentUser().id, { password: next.value })) return;
    form.reset();
    updateMeter();
    showToast("Password changed");
  });
}

/* ---------- Header and footer of the user pages ---------- */

function updateNavbar() {
  const area = document.getElementById("nav-user");
  if (!area) return;
  const user = getCurrentUser();

  if (!user) {
    area.innerHTML = `<a class="btn btn-primary btn-small" href="${ROOT}pages/login.html">Log in</a>`;
    return;
  }

  let mainLink = `<a href="${ROOT}admin/index.html">Business dashboard</a>`;
  if (user.role === "player") {
    const count = getPendingRequestsCount(user.id);
    const badge = count === 0 ? "" :
      `<span class="nav-badge">${count}<span class="visually-hidden"> pending join requests</span></span>`;
    const current = getCurrentPage().startsWith("pages/profile.html") ? ' aria-current="page"' : "";
    mainLink = `<a href="${ROOT}pages/profile.html"${current}>Profile${badge}</a>`;
  }
  area.innerHTML = `<span class="nav-greeting">Hi, ${escapeHTML(getFirstName(user.name))}</span>
    ${mainLink}
    <button type="button" class="link-button" id="logout-button">Log out</button>`;
  document.getElementById("logout-button").addEventListener("click", logout);
}

function setupHeader() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  const menuButton = document.getElementById("menu-button");
  const menu = document.getElementById("site-menu");
  const setMenu = (isOpen) => {
    menu.classList.toggle("is-open", isOpen);
    header.classList.toggle("menu-open", isOpen);
    menuButton.setAttribute("aria-expanded", isOpen);
  };
  menuButton.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !menu.classList.contains("is-open")) return;
    setMenu(false);
    menuButton.focus();
  });

  const updateBackground = () => header.classList.toggle("is-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", updateBackground, { passive: true });
  updateBackground();

  document.getElementById("footer-year").textContent = new Date().getFullYear();
}

/* "Filters" button that opens the filter panel on small screens. */
function setupFilterToggle() {
  const button = document.getElementById("filter-toggle");
  if (!button) return;
  const panel = document.getElementById(button.getAttribute("aria-controls"));
  button.addEventListener("click", () => {
    const isOpen = panel.classList.toggle("is-open");
    button.setAttribute("aria-expanded", isOpen);
  });
}

/* ---------- Uploaded photos ---------- */

const MAX_PHOTO_SIZE = 1024 * 1024; // 1 MB, because localStorage only holds about 5 MB

/* Reads the photo chosen in a file input. Calls onReady with the photo as text (a data URL),
   which can be saved in localStorage and used as the src of an <img>. */
function readImageFile(fileInput, onReady) {
  const file = fileInput.files[0];
  const rejectFile = (message) => {
    fileInput.value = "";
    showToast(message, "error");
  };

  if (!file.type.startsWith("image/")) {
    rejectFile("Please choose an image file");
    return;
  }
  if (file.size > MAX_PHOTO_SIZE) {
    rejectFile("This photo is too big. Choose one under 1 MB.");
    return;
  }

  const reader = new FileReader();
  reader.addEventListener("load", () => {
    // Load the photo once before using it, to be sure the browser can show it
    const image = new Image();
    image.addEventListener("load", () => onReady(reader.result));
    image.addEventListener("error", () => rejectFile("This image could not be read"));
    image.src = reader.result;
  });
  reader.readAsDataURL(file);
}

function isValidImageUrl(url) {
  return /^https?:\/\/\S+$/i.test(url.trim());
}

/* ---------- Runs on every page ---------- */

/* A photo added by URL can stop working, so broken images fall back to the drawn pitch. */
document.addEventListener("error", (event) => {
  const image = event.target;
  if (image.tagName !== "IMG" || image.dataset.fallback) return;
  image.dataset.fallback = "used";
  image.src = ROOT + DEFAULT_COVER;
}, true);

initData();
updateNavbar();
setupHeader();
setupFilterToggle();

document.addEventListener("DOMContentLoaded", () => {
  refreshIcons();
  const message = sessionStorage.getItem("nextToast");
  if (message) {
    sessionStorage.removeItem("nextToast");
    showToast(message);
  }
});
