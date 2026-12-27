const owner = requireRole("business");
/* Admin "Hours & prices" (SPEC.md 2.4) */

const hoursBody = document.getElementById("hours-body");
const closedDateInput = document.getElementById("closed-date");
const closedList = document.getElementById("closed-list");
const pricesBody = document.getElementById("prices-body");
const eveningStart = document.getElementById("evening-start");
const raisePercent = document.getElementById("raise-percent");
const today = toISODate(new Date());

/* Closed dates shown on the page. They are stored after clicking Save. */
let closedDates = [];

function getBusiness() {
  return getById("businesses", owner.businessId);
}

function showFormMessage(id, message) {
  const element = document.getElementById(id);
  element.textContent = message;
  element.hidden = message === "";
}

/* ---------- Weekly hours ---------- */

function renderHours(hours) {
  hoursBody.innerHTML = WEEK_DAYS.map((day) => {
    const name = capitalize(day);
    const { open, close, closed } = hours[day];
    return `<tr data-day="${day}">
      <th scope="row">${name}</th>
      <td><input type="checkbox" name="closed" aria-label="${name} closed" ${closed ? "checked" : ""}></td>
      <td><input type="time" name="open" value="${open}" aria-label="${name} opens" ${closed ? "disabled" : ""}></td>
      <td><input type="time" name="close" value="${close}" aria-label="${name} closes" ${closed ? "disabled" : ""}></td>
    </tr>`;
  }).join("");
}

function readHours() {
  const hours = {};
  hoursBody.querySelectorAll("[data-day]").forEach((row) => {
    hours[row.dataset.day] = {
      open: row.querySelector('[name="open"]').value,
      close: row.querySelector('[name="close"]').value,
      closed: row.querySelector('[name="closed"]').checked
    };
  });
  return hours;
}

function getHoursError(hours) {
  if (WEEK_DAYS.every((day) => hours[day].closed)) return "Keep at least one day open.";
  const wrongDay = WEEK_DAYS.find((day) => {
    const { open, close, closed } = hours[day];
    return !closed && (open === "" || close === "" || close <= open);
  });
  return wrongDay ? `${capitalize(wrongDay)}: closing time must be after opening time.` : "";
}

function setupHours() {
  renderHours(getBusiness().hours);

  hoursBody.addEventListener("change", (event) => {
    if (event.target.name !== "closed") return;
    event.target.closest("tr").querySelectorAll('[type="time"]').forEach((time) => {
      time.disabled = event.target.checked;
    });
  });
  document.getElementById("copy-monday").addEventListener("click", () => {
    const monday = readHours().monday;
    const hours = {};
    WEEK_DAYS.forEach((day) => { hours[day] = { ...monday }; });
    renderHours(hours);
    showToast("Monday copied. Save to apply.");
  });
  document.getElementById("hours-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const hours = readHours();
    const error = getHoursError(hours);
    showFormMessage("hours-error", error);
    if (error === "" && updateItem("businesses", owner.businessId, { hours })) showToast("Hours saved");
  });
}

/* ---------- Closed dates ---------- */

function countReservationsOn(isoDate) {
  return getOwnReservations(owner).filter((item) => item.date === isoDate && item.status !== "cancelled").length;
}

function renderClosedDates() {
  closedList.innerHTML = closedDates.length === 0 ? `<li>No closed dates</li>` : closedDates
    .map((date) => {
      const count = countReservationsOn(date);
      const warning = count === 0 ? "" :
        `<br><span class="closed-warning">${pluralize(count, "reservation")} on this date. Contact the customers.</span>`;
      return `<li><span>${formatDate(date)}${warning}</span>
        <button type="button" class="icon-button" data-remove="${date}" aria-label="Remove ${formatDate(date)}">✕</button></li>`;
    })
    .join("");
}

function getClosedDateError() {
  if (closedDateInput.value === "") return "Choose a date";
  if (closedDateInput.value < today) return "This date is in the past";
  return closedDates.includes(closedDateInput.value) ? "This date is already in the list" : "";
}

function setupClosedDates() {
  closedDates = getBusiness().closedDates.filter((date) => date >= today).sort();
  closedDateInput.min = today;
  renderClosedDates();

  document.getElementById("closed-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const error = getClosedDateError();
    showFieldError(closedDateInput, error);
    if (error !== "") {
      closedDateInput.focus();
      return;
    }
    closedDates = [...closedDates, closedDateInput.value].sort();
    if (countReservationsOn(closedDateInput.value) > 0) {
      showToast("There are reservations on this date", "error");
    }
    closedDateInput.value = "";
    renderClosedDates();
  });
  closedList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove]");
    if (!button) return;
    closedDates = closedDates.filter((date) => date !== button.dataset.remove);
    renderClosedDates();
    closedDateInput.focus();
  });
  document.getElementById("save-closed").addEventListener("click", () => {
    if (updateItem("businesses", owner.businessId, { closedDates })) showToast("Closed dates saved");
  });
}

/* ---------- Prices ---------- */

function renderPrices(fields) {
  pricesBody.innerHTML = fields.length === 0
    ? `<tr><td colspan="4">You have no fields yet. <a href="fields.html?add=1">Add a field</a></td></tr>`
    : fields.map((field) => {
      const cells = ["day", "evening", "weekend"].map((rule) => `<td>
        <input type="number" name="${rule}" min="0.5" step="0.5" value="${field.prices[rule]}" inputmode="decimal"
          aria-label="${escapeHTML(field.name)}, ${rule} price"></td>`);
      return `<tr data-field="${field.id}"><th scope="row">${escapeHTML(field.name)}</th>${cells.join("")}</tr>`;
    }).join("");
}

/* Own fields with the prices that are typed in the table right now. */
function readPrices() {
  return [...pricesBody.querySelectorAll("[data-field]")].map((row) => {
    const getPrice = (rule) => Number(row.querySelector(`[name="${rule}"]`).value);
    const field = getById("fields", row.dataset.field);
    return { ...field, prices: { day: getPrice("day"), evening: getPrice("evening"), weekend: getPrice("weekend") } };
  });
}

/* New prices are rounded to 50 cents. */
function raisePrice(price, percent) {
  return Math.round(price * (1 + percent / 100) * 2) / 2;
}

function setupPrices() {
  renderPrices(getData("fields").filter((field) => field.businessId === owner.businessId));
  eveningStart.value = getBusiness().eveningStart || "17:00";

  document.getElementById("raise-button").addEventListener("click", () => {
    const percent = Number(raisePercent.value);
    const isValid = percent > 0 && percent <= 100;
    showFieldError(raisePercent, isValid ? "" : "Enter a number from 1 to 100");
    if (!isValid) {
      raisePercent.focus();
      return;
    }
    const raisedFields = readPrices().map((field) => ({
      ...field,
      prices: {
        day: raisePrice(field.prices.day, percent),
        evening: raisePrice(field.prices.evening, percent),
        weekend: raisePrice(field.prices.weekend, percent)
      }
    }));
    renderPrices(raisedFields);
    raisePercent.value = "";
    showToast(`Prices raised by ${percent}%. Save to apply.`);
  });

  document.getElementById("prices-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const changedFields = readPrices();
    const hasWrongPrice = changedFields.some((field) => Object.values(field.prices).some((price) => !(price > 0)));
    let error = "";
    if (eveningStart.value === "") error = "Choose when the evening price starts.";
    else if (hasWrongPrice) error = "Every price must be a number above 0.";
    showFormMessage("prices-error", error);
    if (error !== "") return;

    const fields = getData("fields").map((field) => changedFields.find((item) => item.id === field.id) || field);
    if (!saveData("fields", fields)) return;
    updateItem("businesses", owner.businessId, { eveningStart: eveningStart.value });
    showToast("Prices saved");
  });
}

if (owner) {
  setupAdminLayout(owner);
  setupHours();
  setupClosedDates();
  setupPrices();
}
