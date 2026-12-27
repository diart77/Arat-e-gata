const owner = requireRole("business");
/* Admin "My fields" (SPEC.md 2.2) */

const fieldsBody = document.getElementById("fields-body");
const formSection = document.getElementById("form-section");
const fieldForm = document.getElementById("field-form");
const photoPreview = document.getElementById("photo-preview");
const photoFile = document.getElementById("photo-file");
const input = {
  name: document.getElementById("field-name"),
  type: document.getElementById("field-type"),
  day: document.getElementById("price-day"),
  evening: document.getElementById("price-evening"),
  weekend: document.getElementById("price-weekend"),
  photoUrl: document.getElementById("photo-url"),
  active: document.getElementById("field-active")
};

/* null while adding, otherwise the id of the field that is being edited. */
let editedId = null;
/* Photo that will be saved: a project path, a URL or an uploaded data URL. */
let photo = "";

function getOwnFields() {
  return getData("fields").filter((field) => field.businessId === owner.businessId);
}

/* ---------- Table ---------- */

function getRowHTML(field) {
  const name = escapeHTML(field.name);
  const { day, evening, weekend } = field.prices;
  return `<tr>
    <td><img class="field-thumb" src="${getImageSrc(field.photo || DEFAULT_COVER)}" alt="${name}" width="88" height="56"></td>
    <td><strong>${name}</strong></td>
    <td>${field.type}</td>
    <td>${capitalize(field.setting)}</td>
    <td class="nowrap">${formatShortPrice(day)} / ${formatShortPrice(evening)} / ${formatShortPrice(weekend)}</td>
    <td><label class="switch nowrap"><input type="checkbox" data-active="${field.id}" ${field.active ? "checked" : ""}>
      <span class="visually-hidden">${name}: </span>${field.active ? "Active" : "Inactive"}</label></td>
    <td><div class="table-actions">
      <button type="button" class="btn btn-outline btn-small" data-edit="${field.id}" aria-label="Edit ${name}">Edit</button>
      <button type="button" class="btn btn-danger-outline btn-small" data-delete="${field.id}" aria-label="Delete ${name}">Delete</button>
    </div></td>
  </tr>`;
}

function renderFields() {
  const fields = getOwnFields();
  fieldsBody.innerHTML = fields.map(getRowHTML).join("");
  document.getElementById("field-count").textContent = pluralize(fields.length, "field");
  document.getElementById("fields-wrapper").hidden = fields.length === 0;
  document.getElementById("fields-empty").hidden = fields.length > 0;
}

function deleteField(id) {
  const field = getById("fields", id);
  const upcoming = getOwnReservations(owner).filter((item) => item.fieldId === field.id && isUpcoming(item));
  if (upcoming.length > 0) {
    showToast(`${field.name} has ${pluralize(upcoming.length, "upcoming reservation")} and can't be deleted`, "error");
    return;
  }
  askConfirmation(`Delete ${field.name}?`, "Players will no longer see this field. You can't undo this.", "Delete field", () => {
    saveData("fields", getData("fields").filter((item) => item.id !== field.id));
    if (editedId === field.id) closeForm();
    renderFields();
    showToast("Field deleted");
  });
}

/* ---------- Form ---------- */

function isNameTaken() {
  const name = input.name.value.trim().toLowerCase();
  return getOwnFields().some((field) => field.name.toLowerCase() === name && field.id !== editedId);
}

function getPriceError(priceInput) {
  return Number(priceInput.value) > 0 ? "" : "Enter a price above 0";
}

const validateField = setupValidation([
  {
    input: input.name,
    check: () => checks.required(input.name, "Name") || (isNameTaken() ? "You already have a field with this name" : "")
  },
  { input: input.day, check: () => getPriceError(input.day) },
  { input: input.evening, check: () => getPriceError(input.evening) },
  { input: input.weekend, check: () => getPriceError(input.weekend) },
  {
    input: input.photoUrl,
    check: () => (input.photoUrl.value.trim() === "" || isValidImageUrl(input.photoUrl.value) ? "" : "The URL must start with https://")
  }
]);

/* Cheaper evenings or weekends are allowed, but usually a typing mistake. */
function updatePriceWarning() {
  const day = Number(input.day.value);
  const cheaper = [["Evening", input.evening], ["Weekend", input.weekend]]
    .filter(([, priceInput]) => priceInput.value !== "" && Number(priceInput.value) < day)
    .map(([label]) => label);
  const warning = document.getElementById("price-warning");
  warning.hidden = cheaper.length === 0;
  warning.textContent = `${cheaper.join(" and ")} price is lower than the day price. You can still save.`;
}

function setPhoto(newPhoto) {
  photo = newPhoto;
  delete photoPreview.dataset.fallback;
  const path = photo || DEFAULT_COVER;
  photoPreview.src = path.startsWith("assets/") ? ROOT + path : path;
}

function openForm(field = null) {
  fieldForm.reset();
  fieldForm.querySelectorAll("[aria-invalid]").forEach((item) => showFieldError(item, ""));
  editedId = field ? field.id : null;
  if (field) {
    input.name.value = field.name;
    input.type.value = field.type;
    fieldForm.querySelector(`[name="setting"][value="${field.setting}"]`).checked = true;
    input.day.value = field.prices.day;
    input.evening.value = field.prices.evening;
    input.weekend.value = field.prices.weekend;
    input.photoUrl.value = /^https?:/.test(field.photo) ? field.photo : "";
    input.active.checked = field.active;
  }
  setPhoto(field ? field.photo : "");
  updatePriceWarning();
  document.getElementById("form-title").textContent = field ? `Edit ${field.name}` : "Add field";
  document.getElementById("save-button").textContent = field ? "Save changes" : "Add field";
  formSection.hidden = false;
  formSection.scrollIntoView();
  input.name.focus({ preventScroll: true });
}

function closeForm() {
  formSection.hidden = true;
  editedId = null;
  document.getElementById("add-button").focus();
}

function saveField() {
  const isNew = editedId === null;
  const values = {
    name: input.name.value.trim(),
    type: input.type.value,
    setting: fieldForm.querySelector('[name="setting"]:checked').value,
    prices: {
      day: Number(input.day.value),
      evening: Number(input.evening.value),
      weekend: Number(input.weekend.value)
    },
    photo: photo || DEFAULT_COVER,
    active: input.active.checked
  };
  if (isNew) {
    const fields = getData("fields");
    fields.push({ id: getNextId(fields), businessId: owner.businessId, ...values });
    if (!saveData("fields", fields)) return;
  } else if (!updateItem("fields", editedId, values)) {
    return;
  }
  closeForm();
  renderFields();
  showToast(isNew ? "Field added" : "Changes saved");
}

/* ---------- Start ---------- */

if (owner) {
  setupAdminLayout(owner);
  renderFields();

  document.getElementById("add-button").addEventListener("click", () => openForm());
  document.getElementById("cancel-button").addEventListener("click", closeForm);

  fieldsBody.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.edit) openForm(getById("fields", button.dataset.edit));
    if (button.dataset.delete) deleteField(button.dataset.delete);
  });
  fieldsBody.addEventListener("change", (event) => {
    const { active } = event.target.dataset;
    if (!active) return;
    updateItem("fields", active, { active: event.target.checked });
    showToast(event.target.checked ? "Field is active" : "Field is hidden from players");
    renderFields();
    fieldsBody.querySelector(`[data-active="${active}"]`).focus();
  });

  [input.day, input.evening, input.weekend].forEach((item) => item.addEventListener("input", updatePriceWarning));
  input.photoUrl.addEventListener("change", () => {
    if (!isValidImageUrl(input.photoUrl.value)) return;
    photoFile.value = "";
    setPhoto(input.photoUrl.value.trim());
  });
  photoFile.addEventListener("change", () => {
    if (!photoFile.files[0]) return;
    readImageFile(photoFile, (dataUrl) => {
      input.photoUrl.value = "";
      setPhoto(dataUrl);
    });
  });
  fieldForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (validateField()) saveField();
  });

  if (new URLSearchParams(window.location.search).get("add")) openForm();
}
