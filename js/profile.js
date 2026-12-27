/* Player profile (SPEC.md 1.6) */

let player = requireRole("player");

function getMyReservations() {
  return getData("reservations").filter((item) => item.organizerId === player.id);
}

function byStart(a, b) {
  return getReservationStart(a) - getReservationStart(b);
}

function getPlaceText(reservation) {
  const field = getById("fields", reservation.fieldId);
  const business = getById("businesses", reservation.businessId);
  return { field: escapeHTML(field ? field.name : "Deleted field"), business: escapeHTML(business.name) };
}

/* ---------- Header and numbers ---------- */

function renderHeader() {
  const memberSince = parseDate(player.createdAt).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  document.getElementById("profile-head").innerHTML = `${getAvatarHTML(player.name)}
    <div>
      <h1>${escapeHTML(player.name)}</h1>
      <p>${escapeHTML(player.email)} · Member since ${memberSince}</p>
    </div>`;
}

function getFavoriteField(reservations) {
  const counts = reservations.reduce((result, item) => {
    result[item.fieldId] = (result[item.fieldId] || 0) + 1;
    return result;
  }, {});
  const favoriteId = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  const field = getById("fields", favoriteId);
  return field ? field.name : "–";
}

function renderStats() {
  const reservations = getMyReservations();
  const active = reservations.filter((item) => item.status !== "cancelled");
  const spent = active.reduce((sum, item) => sum + item.totalPrice, 0);
  const joined = getData("joinRequests").filter(
    (request) => request.userId === player.id && request.status === "approved"
  );
  const stats = [
    ["Total reservations", reservations.length],
    ["Upcoming", reservations.filter(isUpcoming).length],
    ["Total spent", formatPrice(spent)],
    ["Favorite field", getFavoriteField(active)],
    ["Games joined", joined.length]
  ];
  document.getElementById("stats").innerHTML = stats
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHTML(value)}</dd></div>`)
    .join("");
}

/* ---------- Join requests for my games ---------- */

const requestFilter = document.getElementById("request-filter");
const myGames = document.getElementById("my-games");

/* My games that have not started and are open to others, or already received requests. */
function getMyOpenGames() {
  const requests = getData("joinRequests").filter((request) => request.status !== "withdrawn");
  return getMyReservations()
    .filter((item) => item.status !== "cancelled" && !hasStarted(item))
    .filter((item) => item.openSpots > 0 || requests.some((request) => request.reservationId === item.id))
    .sort(byStart);
}

function getRequestButtonsHTML(request, isFull) {
  const name = escapeHTML(request.name);
  if (request.status === "approved") {
    return `<button type="button" class="btn btn-danger-outline btn-small" data-remove="${request.id}" aria-label="Remove ${name}">Remove</button>`;
  }
  if (request.status !== "pending") return "";
  return `<button type="button" class="btn btn-primary btn-small" data-approve="${request.id}" aria-label="Approve ${name}" ${isFull ? "disabled" : ""}>Approve</button>
    <button type="button" class="btn btn-danger-outline btn-small" data-reject="${request.id}" aria-label="Reject ${name}">Reject</button>`;
}

function getRequestHTML(request, isFull) {
  const fullText = request.status === "pending" && isFull ? ` <span class="badge">Game is full</span>` : "";
  return `<li class="request">
    ${getAvatarHTML(request.name)}
    <div class="request-text">
      <p><strong>${escapeHTML(request.name)}</strong> <span class="tag">${capitalize(request.position)}</span>${fullText}</p>
      ${request.message ? `<p>${escapeHTML(request.message)}</p>` : ""}
      <p class="text-muted text-small">sent ${timeFromNow(request.createdAt)}</p>
    </div>
    <div class="button-row">${getRequestButtonsHTML(request, isFull)}</div>
  </li>`;
}

function getApprovedPlayersHTML(approved) {
  if (approved.length === 0 || requestFilter.value === "approved") return "";
  const items = approved.map((request) => `<li>${escapeHTML(request.name)} · ${capitalize(request.position)}
    <button type="button" class="btn btn-small" data-remove="${request.id}" aria-label="Remove ${escapeHTML(request.name)}">✕</button></li>`);
  return `<div><h4>Approved players</h4><ul class="approved-list">${items.join("")}</ul></div>`;
}

function getMyGameHTML(game) {
  const place = getPlaceText(game);
  const isFull = getFreeSpots(game) === 0;
  const approved = getRequestsFor(game.id, "approved");
  const requests = getRequestsFor(game.id, requestFilter.value);
  const maxSpots = getMaxSpots(game);
  const list = requests.length === 0
    ? `<p class="text-muted">No ${requestFilter.value} requests for this game.</p>`
    : `<ul>${requests.map((request) => getRequestHTML(request, isFull)).join("")}</ul>`;

  return `<article class="panel my-game" id="my-game-${game.id}" tabindex="-1">
    <div class="my-game-head">
      <div>
        <h3>${place.field}, ${place.business}</h3>
        <p class="text-muted">${formatDate(game.date)}, ${getTimeRange(game)} · ${timeFromNow(getReservationStart(game))}</p>
      </div>
      ${getPlayersBarHTML(game)}
    </div>
    ${list}
    ${getApprovedPlayersHTML(approved)}
    <form class="spots-form" data-spots-form="${game.id}" novalidate>
      <div class="field">
        <label for="spots-${game.id}">Open spots (${approved.length} to ${maxSpots})</label>
        <input type="number" id="spots-${game.id}" min="${approved.length}" max="${maxSpots}" value="${game.openSpots}" inputmode="numeric">
      </div>
      <button type="submit" class="btn btn-outline btn-small">Save spots</button>
      <button type="button" class="btn btn-danger-outline btn-small" data-stop="${game.id}" ${isFull ? "disabled" : ""}>Stop new requests</button>
    </form>
  </article>`;
}

function getMaxSpots(game) {
  const field = getById("fields", game.fieldId);
  return Math.max(getApprovedCount(game), PLAYER_LIMITS[field.type].max - game.players);
}

function renderMyGames() {
  const games = getMyOpenGames();
  document.getElementById("requests").classList.toggle("has-pending", getPendingRequestsCount(player.id) > 0);
  myGames.innerHTML = games.length > 0
    ? games.map(getMyGameHTML).join("")
    : `<div class="empty-state"><p>None of your upcoming games is open to other players.</p>
       <a class="btn btn-outline" href="reservations.html">Book a field</a></div>`;
}

function answerRequest(requestId, status, message) {
  const request = getById("joinRequests", requestId);
  /* The spots are checked again in case another tab changed them. */
  const isFull = getFreeSpots(getById("reservations", request.reservationId)) === 0;
  if (status === "approved" && isFull) {
    showToast("This game is already full", "error");
  } else {
    updateItem("joinRequests", requestId, { status, answeredAt: new Date().toISOString() });
    showToast(message);
  }
  renderAll();
  focusGame(request.reservationId);
}

function focusGame(gameId) {
  const card = document.getElementById(`my-game-${gameId}`);
  if (card) card.focus({ preventScroll: true });
}

function changeOpenSpots(gameId, openSpots, message) {
  updateItem("reservations", gameId, { openSpots });
  showToast(message);
  renderAll();
  focusGame(gameId);
}

function setupMyGames() {
  requestFilter.addEventListener("change", renderMyGames);

  myGames.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { approve, reject, remove, stop } = button.dataset;
    if (approve) answerRequest(approve, "approved", "Player approved");
    if (reject) answerRequest(reject, "rejected", "Request rejected");
    if (remove) {
      const name = getById("joinRequests", remove).name;
      askConfirmation(`Remove ${name}?`, "The spot becomes free for other players.", "Remove player", () => {
        answerRequest(remove, "rejected", "Player removed");
      });
    }
    if (stop) changeOpenSpots(stop, getApprovedCount(getById("reservations", stop)), "No new requests for this game");
  });

  myGames.addEventListener("submit", (event) => {
    event.preventDefault();
    const game = getById("reservations", event.target.dataset.spotsForm);
    const input = event.target.querySelector("input");
    const spots = Number(input.value);
    const min = getApprovedCount(game);
    const max = getMaxSpots(game);
    if (input.value === "" || !Number.isInteger(spots) || spots < min || spots > max) {
      showFieldError(input, `Enter a whole number from ${min} to ${max}`);
      input.focus();
      return;
    }
    changeOpenSpots(game.id, spots, "Open spots saved");
  });
}

/* ---------- Games I joined ---------- */

const joinedGames = document.getElementById("joined-games");

function getJoinedGameHTML({ request, game }) {
  const place = getPlaceText(game);
  const business = getById("businesses", game.businessId);
  const organizer = getById("users", game.organizerId);
  let extra = "";
  if (request.status === "approved") {
    extra = `<p>Phone: <strong>${escapeHTML(game.customerPhone || organizer.phone)}</strong><br>Address: ${escapeHTML(business.address)}</p>`;
  } else if (request.status === "pending" && !hasStarted(game)) {
    extra = `<button type="button" class="btn btn-outline btn-small" data-withdraw="${request.id}">Withdraw request</button>`;
  }
  return `<article class="card reservation-card">
    <div class="card-body">
      <div class="reservation-top"><span class="text-muted">${hasStarted(game) ? "Played" : capitalize(timeFromNow(getReservationStart(game)))}</span>${getStatusBadge(request.status)}</div>
      <h3>${place.field}</h3>
      <p>${place.business}<br>${formatDate(game.date)}, ${getTimeRange(game)}<br>Organizer: ${escapeHTML(getFirstName(organizer.name))}</p>
      ${extra}
    </div>
  </article>`;
}

function renderJoinedGames() {
  const games = getData("joinRequests")
    .filter((request) => request.userId === player.id && request.status !== "withdrawn")
    .map((request) => ({ request, game: getById("reservations", request.reservationId) }))
    .sort((a, b) => byStart(b.game, a.game));
  joinedGames.innerHTML = games.length > 0
    ? games.map(getJoinedGameHTML).join("")
    : `<p class="text-muted">You have not asked to join a game yet. <a href="reservations.html?tab=join">Find a game</a></p>`;
}

joinedGames.addEventListener("click", (event) => {
  const button = event.target.closest("[data-withdraw]");
  if (!button) return;
  updateItem("joinRequests", button.dataset.withdraw, { status: "withdrawn", answeredAt: new Date().toISOString() });
  showToast("Request withdrawn");
  renderAll();
});

/* ---------- Upcoming reservations ---------- */

const upcomingList = document.getElementById("upcoming-list");
const CANCEL_LIMIT_HOURS = 2;

function canCancel(reservation) {
  const hoursLeft = (getReservationStart(reservation) - new Date()) / 3600000;
  return hoursLeft > CANCEL_LIMIT_HOURS;
}

function getUpcomingHTML(reservation) {
  const place = getPlaceText(reservation);
  const free = getFreeSpots(reservation);
  const isCancellable = canCancel(reservation);
  return `<article class="card reservation-card">
    <div class="card-body">
      <div class="reservation-top"><span class="reservation-code">${reservation.code}</span>${getStatusBadge(reservation.status)}</div>
      <h3>${place.field}</h3>
      <p>${place.business}<br>${formatDate(reservation.date)}, ${getTimeRange(reservation)}<br><strong>${formatPrice(reservation.totalPrice)}</strong></p>
      <p><span class="tag">${hasStarted(reservation) ? "Playing now" : timeFromNow(getReservationStart(reservation))}</span>
        ${free > 0 ? `<span class="tag">${pluralize(free, "spot")} open</span>` : ""}</p>
      <button type="button" class="btn btn-danger-outline btn-small" data-cancel="${reservation.id}" aria-label="Cancel reservation ${reservation.code}" ${isCancellable ? "" : "disabled"}>Cancel</button>
      ${isCancellable ? "" : `<p class="text-muted text-small">You can only cancel more than ${CANCEL_LIMIT_HOURS} hours before the start.</p>`}
    </div>
  </article>`;
}

function renderUpcoming() {
  const reservations = getMyReservations().filter(isUpcoming).sort(byStart);
  upcomingList.innerHTML = reservations.length > 0
    ? reservations.map(getUpcomingHTML).join("")
    : `<p class="text-muted">No upcoming reservations. <a href="reservations.html">Book a field</a></p>`;
}

upcomingList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-cancel]");
  if (!button) return;
  const reservation = getById("reservations", button.dataset.cancel);
  askConfirmation(
    `Cancel ${reservation.code}?`,
    `${formatDate(reservation.date)}, ${getTimeRange(reservation)}. Join requests for this game are rejected too.`,
    "Cancel reservation",
    () => {
      if (!canCancel(reservation)) {
        showToast("It is too late to cancel this reservation", "error");
      } else {
        cancelReservation(reservation.id);
        showToast("Reservation cancelled");
      }
      renderAll();
    }
  );
});

/* ---------- History ---------- */

const historyStatus = document.getElementById("history-status");

function getHistoryRowHTML(reservation) {
  const place = getPlaceText(reservation);
  const hasReview = getData("reviews").some(
    (review) => review.userId === player.id && review.businessId === reservation.businessId
  );
  let review = "–";
  if (reservation.status === "completed") {
    review = hasReview ? "Reviewed" : `<a href="businesses.html?id=${reservation.businessId}">Leave a review</a>`;
  }
  return `<tr>
    <td class="nowrap">${formatDate(reservation.date)}</td>
    <td>${place.business}</td>
    <td>${place.field}</td>
    <td class="nowrap">${getTimeRange(reservation)}</td>
    <td>${formatPrice(reservation.totalPrice)}</td>
    <td>${getStatusBadge(reservation.status)}</td>
    <td class="nowrap">${review}</td>
  </tr>`;
}

function renderHistory() {
  const rows = getMyReservations()
    .filter((item) => !isUpcoming(item))
    .filter((item) => historyStatus.value === "" || item.status === historyStatus.value)
    .sort((a, b) => byStart(b, a));
  document.getElementById("history-body").innerHTML = rows.length > 0
    ? rows.map(getHistoryRowHTML).join("")
    : `<tr><td colspan="7">Nothing to show here.</td></tr>`;
}

/* ---------- Account details ---------- */

function setupAccount() {
  const form = document.getElementById("account-form");
  const name = document.getElementById("account-name");
  const phone = document.getElementById("account-phone");
  const email = document.getElementById("account-email");
  name.value = player.name;
  phone.value = player.phone;
  email.value = player.email;

  const validate = setupValidation([
    { input: name, check: () => checks.required(name, "Name") },
    { input: phone, check: () => checks.phone(phone) },
    {
      input: email,
      check: () => checks.email(email) ||
        (isEmailTaken(email.value, player.id) ? "This email is used by another account" : "")
    }
  ]);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validate()) return;
    phone.value = formatPhone(phone.value);
    const changes = { name: name.value.trim(), phone: phone.value, email: email.value.trim() };
    if (!updateItem("users", player.id, changes)) return;
    player = getCurrentUser();
    renderHeader();
    updateNavbar();
    showToast("Details saved");
  });
  setupPasswordChange(document.getElementById("password-form"));
}

/* ---------- Start ---------- */

function renderAll() {
  renderStats();
  renderMyGames();
  renderJoinedGames();
  renderUpcoming();
  renderHistory();
  updateNavbar();
}

if (player) {
  renderHeader();
  renderAll();
  setupMyGames();
  setupAccount();
  setupTabs(document.getElementById("profile-tabs"));
  historyStatus.addEventListener("change", renderHistory);
  /* The page is filled by JavaScript, so a link to #requests has to scroll after that. */
  if (window.location.hash === "#requests") document.getElementById("requests").scrollIntoView();
}
