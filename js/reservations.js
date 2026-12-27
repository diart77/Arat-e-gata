/* Reservations page, Tab A "Book a field" and Tab B "Join a game" (SPEC.md 1.4) */

const urlParams = new URLSearchParams(window.location.search);
const currentUser = getCurrentUser();
const today = toISODate(new Date());
const lastBookingDay = dayFromToday(30);

/* ==================== Tab A: Book a field ==================== */

const bookForm = document.getElementById("book-form");
const successCard = document.getElementById("success-card");
const hourGrid = document.getElementById("hour-grid");
const openToggle = document.getElementById("open-toggle");
const book = {
  business: document.getElementById("book-business"),
  field: document.getElementById("book-field"),
  date: document.getElementById("book-date"),
  name: document.getElementById("book-name"),
  phone: document.getElementById("book-phone"),
  players: document.getElementById("book-players"),
  note: document.getElementById("book-note"),
  spots: document.getElementById("open-spots"),
  level: document.getElementById("open-level"),
  openNote: document.getElementById("open-note")
};
const TYPICAL_PLAYERS = { "5v5": 10, "7v7": 14, "11v11": 22 };

/* Start hour chosen in the hour grid, e.g. 18. null = nothing chosen. */
let selectedHour = null;

function getSelectedField() {
  return book.field.value === "" ? null : getById("fields", book.field.value);
}

function getSelectedBusiness() {
  return book.business.value === "" ? null : getById("businesses", book.business.value);
}

function getDuration() {
  return Number(bookForm.querySelector('[name="duration"]:checked').value);
}

/* Only players can book. Everybody else sees a message instead of the form. */
function showBookingOrGate() {
  const isPlayer = currentUser !== null && currentUser.role === "player";
  document.getElementById("book-area").hidden = !isPlayer;
  document.getElementById("book-gate").hidden = isPlayer;
  if (isPlayer) return true;

  const params = new URLSearchParams();
  ["field", "business"].forEach((key) => {
    if (urlParams.get(key)) params.set(key, urlParams.get(key));
  });
  const query = params.toString();
  document.getElementById("gate-link").href =
    getLoginLink("pages/reservations.html" + (query ? "?" + query : ""));
  if (currentUser) {
    document.getElementById("gate-title").textContent = "Player account needed";
    document.getElementById("gate-text").textContent =
      "You are logged in with a business account. Log in as a player to book a field.";
  }
  return false;
}

/* ---------- Step 1: field ---------- */

function fillBusinesses() {
  const options = getData("businesses")
    .filter((business) => getActiveFields(business.id).length > 0)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((business) => `<option value="${business.id}">${escapeHTML(business.name)} (${escapeHTML(business.city)})</option>`);
  book.business.innerHTML = `<option value="">Choose a business</option>${options.join("")}`;
}

function fillFields() {
  const business = getSelectedBusiness();
  const options = business
    ? getActiveFields(business.id).map((field) => `<option value="${field.id}">${escapeHTML(field.name)} (${field.type})</option>`)
    : [];
  book.field.innerHTML = `<option value="">Choose a field</option>${options.join("")}`;
  book.field.disabled = business === null;
}

function preselectFromUrl() {
  const field = getById("fields", urlParams.get("field"));
  if (field && field.active) {
    book.business.value = field.businessId;
    fillFields();
    book.field.value = field.id;
  } else if (getById("businesses", urlParams.get("business"))) {
    book.business.value = urlParams.get("business");
    fillFields();
  }
}

function renderFieldPreview() {
  const preview = document.getElementById("field-preview");
  const field = getSelectedField();
  preview.hidden = field === null;
  if (!field) return;
  preview.innerHTML = `<img src="${getImageSrc(field.photo || DEFAULT_COVER)}" alt="${escapeHTML(field.name)}" width="200" height="150">
    <div>
      <span class="tag">${field.type}</span> <span class="tag">${capitalize(field.setting)}</span>
      <p>Day <strong>${formatShortPrice(field.prices.day)}</strong> · Evening <strong>${formatShortPrice(field.prices.evening)}</strong> · Weekend <strong>${formatShortPrice(field.prices.weekend)}</strong></p>
    </div>`;
}

function updatePlayerLimits(setTypicalNumber) {
  const field = getSelectedField();
  const hint = document.getElementById("players-hint");
  if (!field) {
    hint.textContent = "Choose a field first";
    return;
  }
  const limits = PLAYER_LIMITS[field.type];
  book.players.min = limits.min;
  book.players.max = limits.max;
  if (setTypicalNumber) book.players.value = TYPICAL_PLAYERS[field.type];
  hint.textContent = `${field.type}: ${limits.min} to ${limits.max} players`;
}

function getMaxOpenSpots() {
  const field = getSelectedField();
  if (!field) return 0;
  return Math.max(0, PLAYER_LIMITS[field.type].max - Number(book.players.value));
}

/* ---------- Step 2: date and time ---------- */

function getDateError() {
  const business = getSelectedBusiness();
  if (book.date.value === "") return "Choose a date";
  if (book.date.value < today) return "This date is in the past";
  if (book.date.value > lastBookingDay) return "You can book up to 30 days ahead";
  if (business && !getHoursForDate(business, book.date.value)) {
    return `${business.name} is closed on this date. Choose another day.`;
  }
  return "";
}

function isPastHour(hour) {
  const now = new Date();
  return book.date.value === today && hour <= now.getHours() + now.getMinutes() / 60;
}

function isHourAvailable(hour, duration) {
  const field = getSelectedField();
  const hours = getHoursForDate(getSelectedBusiness(), book.date.value);
  if (!hours || isPastHour(hour)) return false;
  const isInsideOpeningHours = hour >= timeToHours(hours.open) && hour + duration <= timeToHours(hours.close);
  return isInsideOpeningHours && isSlotFree(field.id, book.date.value, hour, duration);
}

function renderHours() {
  const hint = document.getElementById("hour-hint");
  hourGrid.innerHTML = "";
  if (!getSelectedField() || getDateError() !== "") {
    selectedHour = null;
    hint.textContent = "Choose a field and an open date to see the free hours.";
    updateDurations();
    return;
  }

  const hours = getHoursForDate(getSelectedBusiness(), book.date.value);
  if (selectedHour !== null && !isHourAvailable(selectedHour, 1)) selectedHour = null;

  let buttons = "";
  let freeCount = 0;
  for (let hour = Math.ceil(timeToHours(hours.open)); hour + 1 <= timeToHours(hours.close); hour++) {
    const isTaken = !isSlotFree(getSelectedField().id, book.date.value, hour, 1);
    const isAvailable = isHourAvailable(hour, 1);
    if (isAvailable) freeCount++;
    buttons += `<button type="button" data-hour="${hour}" aria-pressed="${hour === selectedHour}"
      ${isTaken ? 'class="is-taken" title="Already reserved"' : ""} ${isAvailable ? "" : "disabled"}>${hoursToTime(hour)}</button>`;
  }
  hourGrid.innerHTML = buttons;
  hint.textContent = freeCount > 0
    ? `${pluralize(freeCount, "free hour")}. Crossed out hours are already reserved.`
    : "No free hours left on this date. Try another day.";
  updateDurations();
}

/* A longer duration is only possible when the following time is free and still inside opening hours. */
function updateDurations() {
  const radios = [...bookForm.querySelectorAll('[name="duration"]')];
  radios.forEach((radio) => {
    const duration = Number(radio.value);
    radio.disabled = duration > 1 && selectedHour !== null && !isHourAvailable(selectedHour, duration);
  });
  if (radios.some((radio) => radio.checked && radio.disabled)) radios[0].checked = true;
}

/* ---------- Validation ---------- */

function getWholeNumberError(input, min, max, label) {
  const value = Number(input.value);
  if (input.value !== "" && Number.isInteger(value) && value >= min && value <= max) return "";
  return `${label} must be a whole number from ${min} to ${max}`;
}

function getPlayersError() {
  const field = getSelectedField();
  if (!field) return book.players.value === "" ? "Enter the number of players" : "";
  const limits = PLAYER_LIMITS[field.type];
  return getWholeNumberError(book.players, limits.min, limits.max, "Players");
}

function getSpotsError() {
  if (!openToggle.checked || !getSelectedField()) return "";
  const max = getMaxOpenSpots();
  if (max === 0) return "Your team is already full, so there is no room for other players";
  return getWholeNumberError(book.spots, 1, max, "Spots");
}

const bookRules = [
  { input: book.business, check: () => (book.business.value === "" ? "Choose a business" : "") },
  { input: book.field, check: () => (book.field.value === "" ? "Choose a field" : "") },
  { input: book.date, check: getDateError },
  { input: hourGrid, check: () => (selectedHour === null ? "Choose a start time" : "") },
  { input: book.name, check: () => checks.required(book.name, "Name") },
  { input: book.phone, check: () => checks.phone(book.phone) },
  { input: book.players, check: getPlayersError },
  { input: book.spots, check: getSpotsError }
];
const validateBooking = setupValidation(bookRules);

/* ---------- Summary and steps bar ---------- */

function getTotal() {
  const rate = getPriceForSlot(getSelectedField(), book.date.value, selectedHour);
  return rate * getDuration();
}

function renderSummary() {
  const field = getSelectedField();
  const business = getSelectedBusiness();
  const hasTime = field !== null && selectedHour !== null;
  const rows = [
    ["Field", field ? field.name : "–"],
    ["Business", business ? business.name : "–"],
    ["Date", book.date.value && getDateError() === "" ? formatDate(book.date.value) : "–"],
    ["Time", hasTime ? getTimeRange({ time: hoursToTime(selectedHour), duration: getDuration() }) : "–"]
  ];
  if (hasTime) {
    const rule = getPriceRule(field, book.date.value, selectedHour);
    rows.push([RULE_LABELS[rule], `${formatPrice(field.prices[rule])} / hour`]);
  }
  rows.push(["Duration", `${getDuration()} h`]);
  if (hasTime && openToggle.checked && getSpotsError() === "" && getPlayersError() === "") {
    const everyone = Number(book.players.value) + Number(book.spots.value);
    rows.push(["Open to others", `${pluralize(Number(book.spots.value), "spot")} open`]);
    rows.push(["Per player", formatPrice(getTotal() / everyone)]);
  }
  document.getElementById("summary-list").innerHTML = rows
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHTML(value)}</dd></div>`)
    .join("");
  document.getElementById("summary-total").textContent = formatPrice(hasTime ? getTotal() : 0);

  updateProgress();
}

/* The button looks disabled until everything is valid. It can still be clicked,
   because the click shows which fields are missing. */
function updateProgress() {
  const isValid = (rules) => rules.every((rule) => rule.check() === "");
  const stepsDone = [isValid(bookRules.slice(0, 2)), isValid(bookRules.slice(2, 4)), isValid(bookRules.slice(4))];
  const allDone = stepsDone.every(Boolean);
  const currentStep = allDone ? 3 : stepsDone.indexOf(false);

  document.querySelectorAll("#steps-bar li").forEach((item, index) => {
    item.classList.toggle("is-done", index < 3 && stepsDone[index] && index !== currentStep);
    if (index === currentStep) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  document.getElementById("confirm-button").setAttribute("aria-disabled", !allDone);
  document.getElementById("summary-missing").textContent = allDone
    ? "The business confirms your reservation. You pay at the field."
    : "Fill in all steps to confirm.";
}

function updateSpots() {
  document.getElementById("open-options").hidden = !openToggle.checked;
  const max = getMaxOpenSpots();
  book.spots.max = Math.max(1, max);
  document.getElementById("spots-hint").textContent = getSelectedField() ? `Up to ${max}` : "";
}

/* Redraws everything that depends on the chosen field, date or hour. */
function refreshBooking() {
  renderFieldPreview();
  renderHours();
  updateSpots();
  renderSummary();
}

/* ---------- Saving ---------- */

function saveReservation() {
  const field = getSelectedField();
  const reservations = getData("reservations");
  const isOpen = openToggle.checked;
  const reservation = {
    id: getNextId(reservations),
    code: generateCode(),
    fieldId: field.id,
    businessId: field.businessId,
    organizerId: currentUser.id,
    customerName: book.name.value.trim(),
    customerPhone: formatPhone(book.phone.value),
    date: book.date.value,
    time: hoursToTime(selectedHour),
    duration: getDuration(),
    players: Number(book.players.value),
    note: book.note.value.trim(),
    totalPrice: getTotal(),
    status: "pending",
    createdAt: today,
    openSpots: isOpen ? Number(book.spots.value) : 0,
    level: book.level.value,
    gameNote: isOpen ? book.openNote.value.trim() : ""
  };
  reservations.push(reservation);
  return saveData("reservations", reservations) ? reservation : null;
}

function showSuccess(reservation) {
  const field = getById("fields", reservation.fieldId);
  const business = getById("businesses", reservation.businessId);
  const openText = reservation.openSpots > 0
    ? `<div><dt>Open spots</dt><dd>${reservation.openSpots}. Requests appear in your Profile.</dd></div>`
    : "";
  successCard.innerHTML = `<h2>Reservation sent</h2>
    <p>Your code is</p>
    <p class="success-code">${reservation.code}</p>
    <dl>
      <div><dt>Field</dt><dd>${escapeHTML(field.name)}, ${escapeHTML(business.name)}</dd></div>
      <div><dt>When</dt><dd>${formatDate(reservation.date)}, ${getTimeRange(reservation)}</dd></div>
      <div><dt>Players</dt><dd>${reservation.players}</dd></div>
      ${openText}
      <div><dt>Total</dt><dd><strong>${formatPrice(reservation.totalPrice)}</strong></dd></div>
      <div><dt>Status</dt><dd>${getStatusBadge(reservation.status)} The business will confirm it.</dd></div>
    </dl>
    <div class="button-row">
      <a class="btn btn-primary" href="profile.html">View my reservations</a>
      <button type="button" class="btn btn-outline" id="book-another">Book another</button>
    </div>`;
  document.getElementById("steps-bar").hidden = true;
  bookForm.hidden = true;
  successCard.hidden = false;
  successCard.focus();
  document.getElementById("book-another").addEventListener("click", startNewBooking);
}

function startNewBooking() {
  successCard.hidden = true;
  bookForm.hidden = false;
  document.getElementById("steps-bar").hidden = false;
  selectedHour = null;
  openToggle.checked = false;
  book.note.value = "";
  book.openNote.value = "";
  updateNoteCounter();
  updateOpenNoteCounter();
  refreshBooking();
  renderGames();
  book.business.focus();
}

bookForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validateBooking()) {
    renderSummary();
    return;
  }
  /* Someone else may have booked the same time while this form was open. */
  if (!isHourAvailable(selectedHour, getDuration())) {
    selectedHour = null;
    refreshBooking();
    showFieldError(hourGrid, "This time was just taken. Choose another one.");
    hourGrid.focus();
    return;
  }
  const reservation = saveReservation();
  if (!reservation) return;
  updateNavbar();
  showSuccess(reservation);
});

/* ---------- Events ---------- */

const updateNoteCounter = setupCounter(book.note, document.getElementById("note-counter"));
const updateOpenNoteCounter = setupCounter(book.openNote, document.getElementById("open-note-counter"));

function setupBooking() {
  fillBusinesses();
  fillFields();
  preselectFromUrl();
  updatePlayerLimits(true);

  book.date.min = today;
  book.date.max = lastBookingDay;
  book.name.value = currentUser.name;
  book.phone.value = currentUser.phone;

  book.business.addEventListener("change", () => {
    fillFields();
    showFieldError(book.business, "");
    if (book.date.value !== "") showFieldError(book.date, getDateError());
    updatePlayerLimits(true);
    refreshBooking();
  });
  book.field.addEventListener("change", () => {
    showFieldError(book.field, "");
    updatePlayerLimits(true);
    refreshBooking();
  });
  book.date.addEventListener("change", () => {
    showFieldError(book.date, getDateError());
    refreshBooking();
  });
  hourGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-hour]");
    if (!button) return;
    const hour = Number(button.dataset.hour);
    selectedHour = hour === selectedHour ? null : hour;
    if (selectedHour !== null) showFieldError(hourGrid, "");
    refreshBooking();
    hourGrid.querySelector(`[data-hour="${hour}"]`).focus();
  });
  document.getElementById("duration").addEventListener("change", renderSummary);
  book.players.addEventListener("input", updateSpots);
  openToggle.addEventListener("change", updateSpots);
  bookForm.addEventListener("input", renderSummary);
  bookForm.addEventListener("change", renderSummary);
  refreshBooking();
}

/* ==================== Tab B: Join a game ==================== */

const joinFilters = document.getElementById("filters");
const gameGrid = document.getElementById("game-grid");
const joinDialog = document.getElementById("join-dialog");
const joinForm = document.getElementById("join-form");
const join = {
  city: document.getElementById("join-city"),
  when: document.getElementById("join-when"),
  date: document.getElementById("join-date"),
  type: document.getElementById("join-type"),
  level: document.getElementById("join-level"),
  onlyFree: document.getElementById("join-free"),
  sort: document.getElementById("join-sort"),
  position: document.getElementById("join-position"),
  message: document.getElementById("join-message")
};
let openGameId = null;

function getPricePerPlayer(game) {
  return game.totalPrice / (game.players + game.openSpots);
}

/* Last day of the current week (Sunday). */
function getEndOfWeek() {
  const weekday = new Date().getDay();
  return dayFromToday(weekday === 0 ? 0 : 7 - weekday);
}

function matchesDate(game) {
  switch (join.when.value) {
    case "today": return game.date === today;
    case "tomorrow": return game.date === dayFromToday(1);
    case "week": return game.date <= getEndOfWeek();
    case "pick": return join.date.value === "" || game.date === join.date.value;
    default: return true;
  }
}

function getOpenGames() {
  return getData("reservations").filter(
    (item) => item.status !== "cancelled" && item.openSpots > 0 && getReservationEnd(item) > new Date()
  );
}

function getFilteredGames() {
  const sorters = {
    soonest: (a, b) => getReservationStart(a) - getReservationStart(b),
    spots: (a, b) => getFreeSpots(b) - getFreeSpots(a),
    price: (a, b) => getPricePerPlayer(a) - getPricePerPlayer(b)
  };
  return getOpenGames()
    .filter((game) => join.city.value === "" || getById("businesses", game.businessId).city === join.city.value)
    .filter(matchesDate)
    .filter((game) => join.type.value === "" || getById("fields", game.fieldId).type === join.type.value)
    .filter((game) => join.level.value === "" || game.level === join.level.value)
    .filter((game) => !join.onlyFree.checked || getFreeSpots(game) > 0)
    .sort(sorters[join.sort.value]);
}

/* The user's request for a game. A withdrawn request does not count, so it can be sent again. */
function getOwnRequest(gameId) {
  if (!currentUser) return undefined;
  return getData("joinRequests").find(
    (request) => request.reservationId === gameId && request.userId === currentUser.id && request.status !== "withdrawn"
  );
}

function getGameActionHTML(game) {
  const request = getOwnRequest(game.id);
  if (currentUser && game.organizerId === currentUser.id) {
    return `<span class="badge badge-active">Your game</span>
      <a class="btn btn-outline btn-small" href="profile.html#requests">Manage requests</a>`;
  }
  if (request) {
    const labels = { pending: "Request sent · Pending", approved: "Approved ✓", rejected: "Rejected" };
    const style = request.status === "rejected" ? "" : `badge-${request.status}`;
    return `<span class="badge ${style}">${labels[request.status]}</span>`;
  }
  if (hasStarted(game)) return `<button type="button" class="btn btn-small" disabled>Already started</button>`;
  if (getFreeSpots(game) === 0) return `<button type="button" class="btn btn-small" disabled>Full</button>`;
  if (!currentUser) {
    const link = getLoginLink(`pages/reservations.html?tab=join&id=${game.id}`);
    return `<a class="btn btn-primary btn-small" href="${link}">Log in to join</a>`;
  }
  if (currentUser.role !== "player") return `<button type="button" class="btn btn-small" disabled>Only players can join</button>`;
  return `<button type="button" class="btn btn-primary btn-small" data-join="${game.id}">Request to join</button>`;
}

/* "Sat 28 Dec · 19:00–20:00" */
function getGameWhen(game) {
  const date = formatDate(game.date).slice(0, -5).replace(",", "");
  return `${date} · ${getTimeRange(game).replace(/ /g, "")}`;
}

function getGameCardHTML(game) {
  const field = getById("fields", game.fieldId);
  const business = getById("businesses", game.businessId);
  const organizer = getFirstName(getById("users", game.organizerId).name);
  const free = getFreeSpots(game);
  return `<article class="card game-card" id="game-${game.id}" tabindex="-1">
    <div class="card-body">
      <div>
        <p class="game-when">${getGameWhen(game)}</p>
        <p class="text-muted">${hasStarted(game) ? "Playing now" : timeFromNow(getReservationStart(game))}</p>
      </div>
      <div>
        <h3>${escapeHTML(field.name)}</h3>
        <p class="text-muted">${escapeHTML(business.name)}, ${escapeHTML(business.city)}</p>
      </div>
      <p class="card-tags"><span class="tag">${field.type}</span> <span class="tag">${capitalize(field.setting)}</span> <span class="tag">${capitalize(game.level)}</span></p>
      <p class="game-organizer">${getAvatarHTML(getById("users", game.organizerId).name)} Organized by ${escapeHTML(organizer)}</p>
      ${getPlayersBarHTML(game)}
      <p class="game-spots">
        <span class="${free > 0 ? "is-free" : "is-full"}">${free > 0 ? `${pluralize(free, "spot")} left` : "Full"}</span>
        <span>${formatPrice(getPricePerPlayer(game))} per player</span>
      </p>
      ${game.gameNote ? `<p class="game-note">${escapeHTML(game.gameNote)}</p>` : ""}
      <div class="game-footer">${getGameActionHTML(game)}</div>
    </div>
  </article>`;
}

function renderGames() {
  document.getElementById("join-date-field").hidden = join.when.value !== "pick";
  const games = getFilteredGames();
  gameGrid.innerHTML = games.map(getGameCardHTML).join("");
  document.getElementById("game-count").textContent = pluralize(games.length, "game");
  document.getElementById("game-empty").hidden = games.length > 0;
}

/* ?id=15 scrolls to that game, even when it is already full. */
function highlightGameFromUrl() {
  const id = Number(urlParams.get("id"));
  if (!id) return;
  if (!getOpenGames().some((game) => game.id === id)) {
    showToast("This game is no longer open", "error");
    return;
  }
  if (!document.getElementById(`game-${id}`)) {
    join.onlyFree.checked = false;
    renderGames();
  }
  const card = document.getElementById(`game-${id}`);
  card.classList.add("is-highlighted");
  card.scrollIntoView({ block: "center" });
  card.focus({ preventScroll: true });
}

/* ---------- Join request dialog ---------- */

const updateMessageCounter = setupCounter(join.message, document.getElementById("join-counter"));
const validateJoin = setupValidation([
  { input: join.position, check: () => (join.position.value === "" ? "Choose a position" : "") }
]);

function openJoinDialog(gameId) {
  openGameId = Number(gameId);
  const game = getById("reservations", openGameId);
  const field = getById("fields", game.fieldId);
  const business = getById("businesses", game.businessId);
  document.getElementById("join-summary").innerHTML = `
    <p class="game-when">${getGameWhen(game)}</p>
    <p>${escapeHTML(field.name)}, ${escapeHTML(business.name)}, ${escapeHTML(business.city)}</p>
    <p class="text-muted">${pluralize(getFreeSpots(game), "spot")} left · ${formatPrice(getPricePerPlayer(game))} per player · ${capitalize(game.level)}</p>`;
  joinForm.reset();
  showFieldError(join.position, "");
  updateMessageCounter();
  joinDialog.showModal();
  join.position.focus();
}

/* Checks the join rules again before saving, because another tab may have changed the data. */
function getJoinProblem(game) {
  if (game.status === "cancelled" || hasStarted(game)) return "This game no longer accepts requests";
  if (getFreeSpots(game) === 0) return "This game is already full";
  if (game.organizerId === currentUser.id) return "This is your own game";
  if (getOwnRequest(game.id)) return "You already asked to join this game";
  return "";
}

joinForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validateJoin()) return;

  const problem = getJoinProblem(getById("reservations", openGameId));
  if (problem === "") {
    const requests = getData("joinRequests");
    requests.push({
      id: getNextId(requests), reservationId: openGameId, userId: currentUser.id, name: currentUser.name,
      position: join.position.value, message: join.message.value.trim(),
      status: "pending", createdAt: new Date().toISOString(), answeredAt: null
    });
    if (!saveData("joinRequests", requests)) return;
  }
  joinDialog.close();
  renderGames();
  const card = document.getElementById(`game-${openGameId}`);
  if (card) card.focus();
  showToast(problem || "Request sent. The organizer will reply soon.", problem ? "error" : "success");
});

gameGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-join]");
  if (button) openJoinDialog(button.dataset.join);
});
joinFilters.addEventListener("change", renderGames);
joinFilters.addEventListener("submit", (event) => event.preventDefault());
join.sort.addEventListener("change", renderGames);

/* ==================== Start ==================== */

const openTab = setupTabs(document.getElementById("reservation-tabs"));

fillCitySelect(join.city, "All cities");
join.date.min = today;
setupDialog(joinDialog);
renderGames();
if (showBookingOrGate()) setupBooking();

document.getElementById("open-own-game").addEventListener("click", () => {
  openTab("tab-book");
  openToggle.checked = true;
  if (currentUser && currentUser.role === "player") refreshBooking();
  document.getElementById("tab-book").focus();
});

const startsOnJoin = urlParams.get("tab") === "join";
openTab(startsOnJoin ? "tab-join" : "tab-book");
if (startsOnJoin) highlightGameFromUrl();
