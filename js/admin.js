/* Sidebar and top bar shared by the 5 admin pages (SPEC.md 0.5).
   Each admin page calls setupAdminLayout() after requireRole("business"). */

function setupAdminLayout(owner) {
  updateTopbar(owner);
  document.getElementById("topbar-date").textContent = formatDate(toISODate(new Date()));
  document.getElementById("public-link").href = `../pages/businesses.html?id=${owner.businessId}`;
  document.getElementById("logout-button").addEventListener("click", logout);
  setupSidebar();
}

function updateTopbar(owner) {
  const business = getById("businesses", owner.businessId);
  document.getElementById("topbar-business").textContent = business.name;
}

function setupSidebar() {
  const button = document.getElementById("menu-button");
  const sidebar = document.getElementById("admin-sidebar");
  const overlay = document.getElementById("sidebar-overlay");

  const setSidebar = (isOpen) => {
    sidebar.classList.toggle("is-open", isOpen);
    overlay.hidden = !isOpen;
    button.setAttribute("aria-expanded", isOpen);
  };
  button.addEventListener("click", () => {
    setSidebar(true);
    sidebar.querySelector("a").focus();
  });
  overlay.addEventListener("click", () => setSidebar(false));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !sidebar.classList.contains("is-open")) return;
    setSidebar(false);
    button.focus();
  });
}

/* Reservations of the owner's own business. */
function getOwnReservations(owner) {
  return getData("reservations").filter((item) => item.businessId === owner.businessId);
}

/* Everything a table row needs about one reservation. */
function getReservationDetails(reservation) {
  const field = getById("fields", reservation.fieldId);
  const customer = getById("users", reservation.organizerId);
  const joined = getApprovedCount(reservation);
  return {
    fieldName: field ? field.name : "Deleted field",
    customerName: reservation.customerName || (customer ? customer.name : "Unknown"),
    customerPhone: reservation.customerPhone || (customer ? customer.phone : ""),
    playersText: joined > 0 ? `${reservation.players} + ${joined}` : String(reservation.players)
  };
}

function getReservationActions(reservation) {
  const actions = [];
  const name = `reservation ${reservation.code}`;
  if (reservation.status === "pending") {
    actions.push(`<button type="button" class="btn btn-primary btn-small" data-confirm-id="${reservation.id}" aria-label="Confirm ${name}">Confirm</button>`);
  }
  if (reservation.status === "pending" || (reservation.status === "confirmed" && !hasStarted(reservation))) {
    actions.push(`<button type="button" class="btn btn-danger-outline btn-small" data-cancel-id="${reservation.id}" aria-label="Cancel ${name}">Cancel</button>`);
  }
  return `<div class="table-actions">${actions.join("") || '<span class="text-muted">–</span>'}</div>`;
}

/* Handles the Confirm and Cancel buttons of a reservations table. */
function handleReservationAction(event, onDone) {
  const button = event.target.closest("[data-confirm-id], [data-cancel-id]");
  if (!button) return false;

  if (button.dataset.confirmId) {
    updateItem("reservations", button.dataset.confirmId, { status: "confirmed" });
    completePastReservations();
    showToast("Reservation confirmed");
    onDone();
    return true;
  }
  const reservation = getById("reservations", button.dataset.cancelId);
  askConfirmation(
    `Cancel ${reservation.code}?`,
    "The hour becomes free again and players who asked to join are rejected.",
    "Cancel reservation",
    () => {
      cancelReservation(reservation.id);
      showToast("Reservation cancelled");
      onDone();
    }
  );
  return true;
}
