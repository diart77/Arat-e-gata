/* Fields page (SPEC.md 1.3) */

const searchInput = document.getElementById("search");
const filterForm = document.getElementById("filters");
const cityFilter = document.getElementById("filter-city");
const typeFilter = document.getElementById("filter-type");
const settingFilter = document.getElementById("filter-setting");
const priceFilter = document.getElementById("filter-price");

/* The slider goes up to the most expensive day price, so nothing is hidden at first. */
function setupPriceSlider() {
  const prices = getData("fields").filter((field) => field.active).map((field) => field.prices.day);
  priceFilter.max = Math.ceil(Math.max(20, ...prices));
  priceFilter.value = priceFilter.max;
}

function getFilteredFields() {
  const searchText = searchInput.value.trim().toLowerCase();
  const businesses = getData("businesses");
  const getBusiness = (field) => businesses.find((business) => business.id === field.businessId);

  return getData("fields")
    .filter((field) => field.active)
    .filter((field) => `${field.name} ${getBusiness(field).name}`.toLowerCase().includes(searchText))
    .filter((field) => cityFilter.value === "" || getBusiness(field).city === cityFilter.value)
    .filter((field) => typeFilter.value === "" || field.type === typeFilter.value)
    .filter((field) => settingFilter.value === "" || field.setting === settingFilter.value)
    .filter((field) => field.prices.day <= Number(priceFilter.value));
}

function getFieldCardHTML(field) {
  const name = escapeHTML(field.name);
  return `<article class="card card-hover field-card">
    <img src="${getImageSrc(field.photo || DEFAULT_COVER)}" alt="${name}, ${field.setting} ${field.type} field" loading="lazy" width="800" height="500">
    <div class="card-body">
      <p class="card-tags"><span class="tag">${field.type}</span> <span class="tag">${capitalize(field.setting)}</span></p>
      <h3>${name}</h3>
      <dl class="price-list">
        <div><dt>Day</dt><dd>${formatShortPrice(field.prices.day)}</dd></div>
        <div><dt>Evening</dt><dd>${formatShortPrice(field.prices.evening)}</dd></div>
        <div><dt>Weekend</dt><dd>${formatShortPrice(field.prices.weekend)}</dd></div>
      </dl>
      <a class="btn btn-primary" href="reservations.html?field=${field.id}" aria-label="Book ${name}">Book</a>
    </div>
  </article>`;
}

function getBlockHTML(business, fields) {
  return `<section class="field-block" id="business-${business.id}" aria-labelledby="business-name-${business.id}">
    <div class="block-head">
      <h2 id="business-name-${business.id}">${escapeHTML(business.name)}</h2>
      <span class="text-muted">${escapeHTML(business.city)}</span>
      ${getRatingHTML(business.id)}
      <a href="businesses.html?id=${business.id}">View business</a>
    </div>
    <div class="card-grid">${fields.map(getFieldCardHTML).join("")}</div>
  </section>`;
}

function renderFields() {
  const fields = getFilteredFields();
  /* Only businesses that still have at least one matching field are shown. */
  const groups = getData("businesses")
    .map((business) => ({ business, fields: fields.filter((field) => field.businessId === business.id) }))
    .filter((group) => group.fields.length > 0);

  document.getElementById("field-blocks").innerHTML = groups
    .map((group) => getBlockHTML(group.business, group.fields))
    .join("");
  document.getElementById("chips").innerHTML = groups
    .map(({ business }) => `<a href="#business-${business.id}">${escapeHTML(business.name)}</a>`)
    .join("");

  const total = fields.reduce((sum, field) => sum + field.prices.day, 0);
  const average = fields.length === 0 ? 0 : total / fields.length;
  document.getElementById("summary-line").textContent =
    `${pluralize(fields.length, "field")} at ${pluralize(groups.length, "business", "businesses")} · Average price ${formatPrice(average)}`;
  document.getElementById("price-value").textContent = `≤ €${priceFilter.value}`;
  document.getElementById("empty-state").hidden = fields.length > 0;
}

function clearFilters() {
  cityFilter.value = "";
  typeFilter.value = "";
  settingFilter.value = "";
  priceFilter.value = priceFilter.max;
  searchInput.value = "";
  renderFields();
}

fillCitySelect(cityFilter, "All cities");
setupPriceSlider();

const urlParams = new URLSearchParams(window.location.search);
if (CITIES.includes(urlParams.get("city"))) cityFilter.value = urlParams.get("city");
if (PLAYER_LIMITS[urlParams.get("type")]) typeFilter.value = urlParams.get("type");

searchInput.addEventListener("input", renderFields);
filterForm.addEventListener("input", renderFields);
filterForm.addEventListener("submit", (event) => event.preventDefault());
document.querySelectorAll("[data-clear]").forEach((button) => button.addEventListener("click", clearFilters));
renderFields();
