const owner = requireRole("business");
/* Admin reservations (SPEC.md 2.3) */

const PAGE_SIZE = 10;
const filterForm = document.getElementById("filters");
const tableBody = document.getElementById("reservations-body");
const pagination = document.getElementById("pagination");
const dialog = document.getElementById("reservation-dialog");
const filter = {
  from: document.getElementById("filter-from"),
  to: document.getElementById("filter-to"),
  field: document.getElementById("filter-field"),
  status: document.getElementById("filter-status"),
  search: document.getElementById("filter-search")
};
let sortColumn = "date";
let sortDirection = "descending";
let currentPage = 1;

/* ---------- Filter and sort ---------- */

function getFilteredReservations() {
  const searchText = filter.search.value.trim().toLowerCase();
  return getOwnReservations(owner)
    .filter((item) => filter.from.value === "" || item.date >= filter.from.value)
    .filter((item) => filter.to.value === "" || item.date <= filter.to.value)
    .filter((item) => filter.field.value === "" || item.fieldId === Number(filter.field.value))
    .filter((item) => filter.status.value === "" || item.status === filter.status.value)
    .filter((item) => {
      const customer = getReservationDetails(item).customerName;
      return `${customer} ${item.code}`.toLowerCase().includes(searchText);
    });
}

function sortReservations(reservations) {
  const direction = sortDirection === "ascending" ? 1 : -1;
  const compare = sortColumn === "price"
    ? (a, b) => a.totalPrice - b.totalPrice
    : (a, b) => getReservationStart(a) - getReservationStart(b);
  return reservations.sort((a, b) => compare(a, b) * direction);
}

/* ---------- Table ---------- */

function getRowHTML(reservation) {
  const details = getReservationDetails(reservation);
  return `<tr data-row="${reservation.id}">
    <td><button type="button" class="text-button nowrap" data-open="${reservation.id}" aria-label="Details of ${reservation.code}">${reservation.code}</button></td>
    <td class="nowrap">${formatDate(reservation.date)}</td>
    <td class="nowrap">${getTimeRange(reservation)}</td>
    <td>${escapeHTML(details.fieldName)}</td>
    <td>${escapeHTML(details.customerName)}</td>
    <td class="nowrap">${escapeHTML(details.customerPhone)}</td>
    <td class="nowrap">${details.playersText}</td>
    <td>${formatPrice(reservation.totalPrice)}</td>
    <td>${getStatusBadge(reservation.status)}</td>
    <td>${getReservationActions(reservation)}</td>
  </tr>`;
}

function renderSummary(reservations) {
  const active = reservations.filter((item) => item.status !== "cancelled");
  const total = active.reduce((sum, item) => sum + item.totalPrice, 0);
  const note = active.length < reservations.length ? " (without cancelled)" : "";
  document.getElementById("summary").textContent =
    `${pluralize(reservations.length, "reservation")} · Total ${formatPrice(total)}${note}`;
}

function renderPagination(pageCount) {
  pagination.hidden = pageCount < 2;
  const button = (label, page, extra = "") =>
    `<button type="button" class="btn btn-outline btn-small" data-page="${page}" ${extra}>${label}</button>`;
  let html = button("Prev", currentPage - 1, currentPage === 1 ? "disabled" : "");
  for (let page = 1; page <= pageCount; page++) {
    html += button(page, page, page === currentPage ? 'aria-current="page"' : `aria-label="Page ${page}"`);
  }
  html += button("Next", currentPage + 1, currentPage === pageCount ? "disabled" : "");
  pagination.innerHTML = html;
}

function renderTable() {
  const reservations = sortReservations(getFilteredReservations());
  const pageCount = Math.max(1, Math.ceil(reservations.length / PAGE_SIZE));
  currentPage = Math.min(currentPage, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;

  tableBody.innerHTML = reservations.slice(start, start + PAGE_SIZE).map(getRowHTML).join("");
  document.getElementById("table-wrapper").hidden = reservations.length === 0;
  document.getElementById("empty-state").hidden = reservations.length > 0;
  document.querySelectorAll("[data-sort-column]").forEach((header) => {
    if (header.dataset.sortColumn === sortColumn) header.setAttribute("aria-sort", sortDirection);
    else header.removeAttribute("aria-sort");
  });
  renderSummary(reservations);
  renderPagination(pageCount);
}

function renderFirstPage() {
  currentPage = 1;
  renderTable();
}

/* ---------- Detail box ---------- */

function openDetails(id) {
  const reservation = getById("reservations", id);
  const details = getReservationDetails(reservation);
  const joined = getRequestsFor(reservation.id, "approved");
  const joinedHTML = joined.length === 0
    ? `<p class="text-muted">Nobody joined this reservation.</p>`
    : `<ul>${joined.map((request) => `<li>${escapeHTML(request.name)} · ${capitalize(request.position)}</li>`).join("")}</ul>`;

  document.getElementById("reservation-content").innerHTML = `
    <div class="dialog-head">
      <h2 id="reservation-title">${reservation.code}</h2>
      <button type="button" class="icon-button" id="reservation-close" aria-label="Close">✕</button>
    </div>
    <dl class="detail-list">
      <div><dt>Status</dt><dd>${getStatusBadge(reservation.status)}</dd></div>
      <div><dt>Field</dt><dd>${escapeHTML(details.fieldName)}</dd></div>
      <div><dt>When</dt><dd>${formatDate(reservation.date)}, ${getTimeRange(reservation)}</dd></div>
      <div><dt>Customer</dt><dd>${escapeHTML(details.customerName)}, ${escapeHTML(details.customerPhone)}</dd></div>
      <div><dt>Players</dt><dd>${details.playersText}${reservation.openSpots > 0 ? ` (${pluralize(getFreeSpots(reservation), "spot")} still open)` : ""}</dd></div>
      <div><dt>Price</dt><dd>${formatPrice(reservation.totalPrice)}</dd></div>
    </dl>
    <h3>Customer's note</h3>
    <p>${escapeHTML(reservation.note || "No note.")}</p>
    <h3>Joined players</h3>
    ${joinedHTML}`;
  document.getElementById("reservation-close").addEventListener("click", () => dialog.close());
  dialog.showModal();
}

/* ---------- Start ---------- */

if (owner) {
  setupAdminLayout(owner);
  setupDialog(dialog);

  const fieldOptions = getData("fields")
    .filter((field) => field.businessId === owner.businessId)
    .map((field) => `<option value="${field.id}">${escapeHTML(field.name)}</option>`);
  filter.field.innerHTML = `<option value="">All fields</option>${fieldOptions.join("")}`;

  filterForm.addEventListener("input", renderFirstPage);
  filterForm.addEventListener("submit", (event) => event.preventDefault());
  document.getElementById("clear-button").addEventListener("click", () => {
    filterForm.reset();
    renderFirstPage();
  });

  document.querySelectorAll("[data-sort]").forEach((button) => {
    button.addEventListener("click", () => {
      const isSameColumn = sortColumn === button.dataset.sort;
      sortDirection = isSameColumn && sortDirection === "descending" ? "ascending" : "descending";
      sortColumn = button.dataset.sort;
      renderFirstPage();
    });
  });

  tableBody.addEventListener("click", (event) => {
    if (handleReservationAction(event, renderTable)) return;
    const row = event.target.closest("[data-row]");
    if (row) openDetails(row.dataset.row);
  });

  pagination.addEventListener("click", (event) => {
    const button = event.target.closest("[data-page]");
    if (!button) return;
    currentPage = Number(button.dataset.page);
    renderTable();
    pagination.querySelector('[aria-current="page"]').focus();
  });

  renderTable();
}
