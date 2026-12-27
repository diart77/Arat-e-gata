/* Log in / Sign up page (SPEC.md 1.5) */

const urlParams = new URLSearchParams(window.location.search);
const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");
const businessFields = document.getElementById("business-fields");
const loginError = document.getElementById("login-error");

/* Only pages of this website are accepted, so a prepared link can't send users somewhere else. */
function getRedirectPage() {
  const page = urlParams.get("redirect") || "";
  const isOwnPage = /^(index\.html|(pages|admin)\/[a-z-]+\.html)(\?[^#]*)?$/.test(page);
  return isOwnPage ? page : "";
}

function goToNextPage(user) {
  const homePage = user.role === "business" ? "admin/index.html" : "pages/profile.html";
  const redirect = getRedirectPage();
  /* A player can't open admin pages and a business owner has no player profile. */
  const isWrongRole = user.role === "business"
    ? redirect.startsWith("pages/profile.html")
    : redirect.startsWith("admin/");
  window.location.href = ROOT + (redirect === "" || isWrongRole ? homePage : redirect);
}

function showAccessMessage() {
  const redirect = getRedirectPage();
  const message = document.getElementById("access-message");
  if (redirect.startsWith("admin/")) message.textContent = "Log in with a business account to open this page.";
  else if (redirect !== "") message.textContent = "Log in with a player account to continue.";
  message.hidden = message.textContent === "";
}

/* ---------- Log in ---------- */

const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");

const validateLogin = setupValidation([
  { input: loginEmail, check: () => checks.email(loginEmail) },
  { input: loginPassword, check: () => (loginPassword.value === "" ? "Password is required" : "") }
]);

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loginError.hidden = true;
  if (!validateLogin()) return;

  const email = loginEmail.value.trim().toLowerCase();
  const user = getData("users").find(
    (item) => item.email.toLowerCase() === email && item.password === loginPassword.value
  );
  if (!user) {
    loginError.textContent = "Wrong email or password";
    loginError.hidden = false;
    return;
  }
  setCurrentUser(user, document.getElementById("remember").checked);
  goToNextPage(user);
});

/* ---------- Sign up ---------- */

const signup = {
  name: document.getElementById("signup-name"),
  email: document.getElementById("signup-email"),
  phone: document.getElementById("signup-phone"),
  password: document.getElementById("signup-password"),
  confirm: document.getElementById("signup-confirm"),
  business: document.getElementById("signup-business"),
  city: document.getElementById("signup-city"),
  address: document.getElementById("signup-address"),
  terms: document.getElementById("signup-terms")
};

function getRole() {
  return signupForm.querySelector('[name="role"]:checked').value;
}

function updateRole() {
  businessFields.hidden = getRole() !== "business";
}

/* Business fields are only checked for the Business role. */
function businessOnly(check) {
  return () => (getRole() === "business" ? check() : "");
}

const validateSignup = setupValidation([
  { input: signup.name, check: () => checks.required(signup.name, "Full name") },
  {
    input: signup.email,
    check: () => checks.email(signup.email) ||
      (isEmailTaken(signup.email.value) ? "An account with this email already exists" : "")
  },
  { input: signup.phone, check: () => checks.phone(signup.phone) },
  { input: signup.password, check: () => checks.newPassword(signup.password) },
  {
    input: signup.confirm,
    check: () => {
      if (signup.confirm.value === "") return "Repeat your password";
      return signup.confirm.value === signup.password.value ? "" : "Passwords do not match";
    }
  },
  { input: signup.business, check: businessOnly(() => checks.required(signup.business, "Business name")) },
  { input: signup.city, check: businessOnly(() => checks.required(signup.city, "City")) },
  { input: signup.address, check: businessOnly(() => checks.required(signup.address, "Address")) },
  { input: signup.terms, check: () => (signup.terms.checked ? "" : "You need to accept the terms of use") }
]);

/* A new business starts with default hours and no fields. The owner adds the rest in the admin pages. */
function createBusiness(ownerId) {
  const businesses = getData("businesses");
  const business = {
    id: getNextId(businesses),
    name: signup.business.value.trim(),
    city: signup.city.value,
    address: signup.address.value.trim(),
    phone: formatPhone(signup.phone.value),
    email: signup.email.value.trim(),
    description: "",
    logo: DEFAULT_LOGO,
    gallery: [],
    hours: buildHours("08:00", "22:00"),
    closedDates: [],
    eveningStart: "17:00",
    ownerId
  };
  businesses.push(business);
  saveData("businesses", businesses);
  return business.id;
}

signupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!validateSignup()) return;

  const users = getData("users");
  const id = getNextId(users);
  const role = getRole();
  const user = {
    id,
    name: signup.name.value.trim(),
    email: signup.email.value.trim(),
    phone: formatPhone(signup.phone.value),
    password: signup.password.value,
    role,
    businessId: role === "business" ? createBusiness(id) : null,
    createdAt: toISODate(new Date())
  };
  users.push(user);
  if (!saveData("users", users)) return;
  setCurrentUser(user, false);
  showToastAfterRedirect("Account created");
  goToNextPage(user);
});

/* ---------- Show / hide password ---------- */

document.querySelectorAll("[data-toggle-password]").forEach((button) => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.togglePassword);
    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";
    button.textContent = isHidden ? "Hide" : "Show";
    button.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
  });
});

/* ---------- Start ---------- */

fillCitySelect(signup.city, "Choose a city");
setupPasswordMeter(signup.password, signupForm.querySelector(".password-meter"));
signupForm.querySelectorAll('[name="role"]').forEach((radio) => radio.addEventListener("change", updateRole));
if (urlParams.get("role") === "business") signupForm.querySelector('[value="business"]').checked = true;
updateRole();

const openTab = setupTabs(document.getElementById("login-tabs"));
openTab(urlParams.get("tab") === "signup" ? "tab-signup" : "tab-login");
showAccessMessage();
