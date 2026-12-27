let owner = requireRole("business");
/* Admin "Business profile" (SPEC.md 2.5) */

const MAX_PHOTOS = 8;
const businessForm = document.getElementById("business-form");
const galleryGrid = document.getElementById("gallery-grid");
const galleryUrl = document.getElementById("gallery-url");
const galleryFile = document.getElementById("gallery-file");
const logoFile = document.getElementById("logo-file");
const input = {
  name: document.getElementById("business-name"),
  city: document.getElementById("business-city"),
  address: document.getElementById("business-address"),
  phone: document.getElementById("business-phone"),
  email: document.getElementById("business-email"),
  description: document.getElementById("business-description")
};

function getBusiness() {
  return getById("businesses", owner.businessId);
}

/* ---------- Live preview ---------- */

/* Saved business + whatever is typed in the form. "inert" makes the buttons unclickable. */
function renderPreview() {
  const draft = { ...getBusiness(), name: input.name.value || "Business name", city: input.city.value };
  const buttons = `<div class="card-actions">
    <span class="btn btn-outline btn-small">View details</span><span class="btn btn-primary btn-small">Book</span></div>`;
  const preview = document.getElementById("preview-card");
  preview.innerHTML = getBusinessCardHTML(draft, buttons);
  preview.inert = true;
}

/* ---------- Business details ---------- */

function setupDetails() {
  const business = getBusiness();
  fillCitySelect(input.city, "Choose a city");
  Object.keys(input).forEach((key) => { input[key].value = business[key]; });
  setupCounter(input.description, document.getElementById("description-counter"));

  const validate = setupValidation([
    { input: input.name, check: () => checks.required(input.name, "Name") },
    { input: input.city, check: () => checks.required(input.city, "City") },
    { input: input.address, check: () => checks.required(input.address, "Address") },
    { input: input.phone, check: () => checks.phone(input.phone) },
    { input: input.email, check: () => checks.email(input.email) }
  ]);
  businessForm.addEventListener("input", renderPreview);
  businessForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validate()) return;
    input.phone.value = formatPhone(input.phone.value);
    const changes = {};
    Object.keys(input).forEach((key) => { changes[key] = input[key].value.trim(); });
    if (!updateItem("businesses", owner.businessId, changes)) return;
    updateTopbar(owner);
    renderPreview();
    showToast("Business details saved");
  });
}

/* ---------- Logo and gallery (saved right away) ---------- */

function renderLogo() {
  const preview = document.getElementById("logo-preview");
  const logo = getBusiness().logo || DEFAULT_LOGO;
  preview.src = logo.startsWith("assets/") ? ROOT + logo : logo;
}

function renderGallery() {
  const { gallery } = getBusiness();
  document.getElementById("gallery-count").textContent = `${gallery.length} / ${MAX_PHOTOS}`;
  galleryGrid.innerHTML = gallery
    .map((photo, index) => {
      const number = index + 1;
      return `<li>
        <img src="${getImageSrc(photo)}" alt="Gallery photo ${number}" width="240" height="150">
        <div class="gallery-buttons">
          <button type="button" class="icon-button" data-move="-1" data-index="${index}" aria-label="Move photo ${number} left" ${index === 0 ? "disabled" : ""}>←</button>
          <button type="button" class="icon-button" data-move="1" data-index="${index}" aria-label="Move photo ${number} right" ${index === gallery.length - 1 ? "disabled" : ""}>→</button>
          <button type="button" class="icon-button" data-delete data-index="${index}" aria-label="Remove photo ${number}">✕</button>
        </div>
      </li>`;
    })
    .join("");
}

function saveGallery(gallery, message) {
  if (!updateItem("businesses", owner.businessId, { gallery })) return false;
  renderGallery();
  renderPreview();
  showToast(message);
  return true;
}

function addPhoto(photo) {
  const { gallery } = getBusiness();
  if (gallery.length >= MAX_PHOTOS) {
    showToast(`You can have up to ${MAX_PHOTOS} photos. Remove one first.`, "error");
    return false;
  }
  return saveGallery([...gallery, photo], "Photo added");
}

function movePhoto(index, step) {
  const gallery = [...getBusiness().gallery];
  [gallery[index], gallery[index + step]] = [gallery[index + step], gallery[index]];
  saveGallery(gallery, "Order saved");
}

function setupPhotos() {
  renderLogo();
  renderGallery();

  logoFile.addEventListener("change", () => {
    if (!logoFile.files[0]) return;
    readImageFile(logoFile, (logo) => {
      if (!updateItem("businesses", owner.businessId, { logo })) return;
      renderLogo();
      renderPreview();
      showToast("Logo saved");
    });
  });
  galleryGrid.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const index = Number(button.dataset.index);
    if (button.dataset.move) movePhoto(index, Number(button.dataset.move));
    else saveGallery(getBusiness().gallery.filter((photo, position) => position !== index), "Photo removed");
  });
  document.getElementById("gallery-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const isValid = isValidImageUrl(galleryUrl.value);
    showFieldError(galleryUrl, isValid ? "" : "Enter a URL that starts with https://");
    if (isValid && addPhoto(galleryUrl.value.trim())) galleryUrl.value = "";
  });
  galleryFile.addEventListener("change", () => {
    if (!galleryFile.files[0]) return;
    readImageFile(galleryFile, (photo) => {
      addPhoto(photo);
      galleryFile.value = "";
    });
  });
}

/* ---------- Reviews received ---------- */

function renderReviews() {
  const reviews = getData("reviews")
    .filter((review) => review.businessId === owner.businessId)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  document.getElementById("review-average").innerHTML = getRatingHTML(owner.businessId);
  document.getElementById("review-list").innerHTML = reviews
    .map((review) => `<li>
      <div class="review-head"><strong>${escapeHTML(review.name)}</strong> ${getStarsHTML(review.stars)}
        <span class="text-muted text-small">${formatDate(review.date)}</span></div>
      <p>${escapeHTML(review.comment)}</p>
    </li>`)
    .join("");
}

/* ---------- Account ---------- */

function setupAccount() {
  const name = document.getElementById("owner-name");
  const email = document.getElementById("owner-email");
  name.value = owner.name;
  email.value = owner.email;

  const validate = setupValidation([
    { input: name, check: () => checks.required(name, "Name") },
    {
      input: email,
      check: () => checks.email(email) ||
        (isEmailTaken(email.value, owner.id) ? "This email is used by another account" : "")
    }
  ]);
  document.getElementById("account-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validate()) return;
    if (!updateItem("users", owner.id, { name: name.value.trim(), email: email.value.trim() })) return;
    owner = getCurrentUser();
    showToast("Account saved");
  });
  setupPasswordChange(document.getElementById("password-form"));
}

if (owner) {
  setupAdminLayout(owner);
  setupDetails();
  setupPhotos();
  renderReviews();
  setupAccount();
  renderPreview();
}
