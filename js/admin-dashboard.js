const owner = requireRole("business");
/* Admin dashboard (SPEC.md 2.1) */

const today = toISODate(new Date());

function renderGreeting() {
  const hour = new Date().getHours();
  let partOfDay = "evening";
  if (hour < 12) partOfDay = "morning";
  else if (hour < 18) partOfDay = "afternoon";
  document.getElementById("greeting").textContent = `Good ${partOfDay}, ${getFirstName(owner.name)}`;
  document.getElementById("today-text").textContent = formatDate(today);
}

/* ---------- Stat cards ---------- */

/* monthOffset 0 = this month, -1 = last month. Returns "2026-12". */
function getMonthKey(monthOffset) {
  const now = new Date();
  return toISODate(new Date(now.getFullYear(), now.getMonth() + monthOffset, 1)).slice(0, 7);
}

function getMonthChangeHTML(thisMonth, lastMonth) {
  if (lastMonth === 0) return `<dd class="stat-note text-muted">No reservations last month</dd>`;
  const percent = Math.round(((thisMonth - lastMonth) / lastMonth) * 100);
  if (percent === 0) return `<dd class="stat-note text-muted">Same as last month</dd>`;
  const isUp = percent > 0;
  return `<dd class="stat-note ${isUp ? "stat-up" : "stat-down"}">${isUp ? "↑" : "↓"} ${Math.abs(percent)}% vs last month</dd>`;
}

function getMostBookedField(reservations) {
  const counts = reservations.reduce((result, item) => {
    result[item.fieldId] = (result[item.fieldId] || 0) + 1;
    return result;
  }, {});
  const bestId = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  if (!bestId) return { name: "–", note: "No reservations yet" };
  const field = getById("fields", bestId);
  return { name: field ? field.name : "Deleted field", note: pluralize(counts[bestId], "reservation") };
}

function renderStats() {
  const active = getOwnReservations(owner).filter((item) => item.status !== "cancelled");
  const inMonth = (offset) => active.filter((item) => item.date.startsWith(getMonthKey(offset)));
  const thisMonth = inMonth(0);
  const revenue = thisMonth
    .filter((item) => item.status === "confirmed" || item.status === "completed")
    .reduce((sum, item) => sum + item.totalPrice, 0);
  const best = getMostBookedField(active);

  document.getElementById("stat-cards").innerHTML = `
    <div class="panel"><dt>Reservations today</dt><dd>${active.filter((item) => item.date === today).length}</dd></div>
    <div class="panel"><dt>Reservations this month</dt><dd>${thisMonth.length}</dd>${getMonthChangeHTML(thisMonth.length, inMonth(-1).length)}</div>
    <div class="panel"><dt>Revenue this month</dt><dd>${formatPrice(revenue)}</dd><dd class="stat-note text-muted">Confirmed and completed</dd></div>
    <div class="panel"><dt>Most booked field</dt><dd>${escapeHTML(best.name)}</dd><dd class="stat-note text-muted">${best.note}</dd></div>`;
}

/* ---------- Today's reservations ---------- */

function getTodayRowHTML(reservation) {
  const details = getReservationDetails(reservation);
  return `<tr>
    <td class="nowrap">${getTimeRange(reservation)}</td>
    <td>${escapeHTML(details.fieldName)}</td>
    <td>${escapeHTML(details.customerName)}</td>
    <td class="nowrap">${escapeHTML(details.customerPhone)}</td>
    <td>${details.playersText}</td>
    <td>${formatPrice(reservation.totalPrice)}</td>
    <td>${getStatusBadge(reservation.status)}</td>
    <td>${getReservationActions(reservation)}</td>
  </tr>`;
}

function renderToday() {
  const reservations = getOwnReservations(owner)
    .filter((item) => item.date === today)
    .sort((a, b) => a.time.localeCompare(b.time));
  document.getElementById("today-body").innerHTML = reservations.map(getTodayRowHTML).join("");
  document.getElementById("today-wrapper").hidden = reservations.length === 0;
  document.getElementById("today-empty").hidden = reservations.length > 0;
}

/* ---------- Chart ---------- */

function renderChart() {
  const active = getOwnReservations(owner).filter((item) => item.status !== "cancelled");
  const days = [-6, -5, -4, -3, -2, -1, 0].map((offset) => {
    const date = dayFromToday(offset);
    return { date, count: active.filter((item) => item.date === date).length };
  });
  const highest = Math.max(1, ...days.map((day) => day.count));

  const chart = document.getElementById("chart");
  chart.innerHTML = days
    .map((day) => `<li tabindex="0" aria-label="${formatDate(day.date)}: ${pluralize(day.count, "reservation")}">
      <div class="chart-track"><div class="chart-bar"><span class="chart-value">${day.count}</span></div></div>
      <span class="chart-label">${formatDate(day.date).slice(0, 3)}</span>
    </li>`)
    .join("");
  chart.querySelectorAll(".chart-bar").forEach((bar, index) => {
    bar.style.setProperty("--bar-height", `${(days[index].count / highest) * 100}%`);
  });
}

function renderAll() {
  renderStats();
  renderToday();
  renderChart();
}

if (owner) {
  setupAdminLayout(owner);
  renderGreeting();
  renderAll();
  document.getElementById("today-body").addEventListener("click", (event) => handleReservationAction(event, renderAll));
}
