/* Home page (SPEC.md 1.1) */

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Hero video ---------- */

/* The video is only added on larger screens and when motion is allowed.
   Otherwise the poster image behind it stays visible. */
function addHeroVideo() {
  if (reducedMotion || window.innerWidth < 768) return;
  document.getElementById("hero-video").innerHTML = `<iframe
    src="https://www.youtube-nocookie.com/embed/t0au3SrtRdI?autoplay=1&mute=1&loop=1&playlist=t0au3SrtRdI&controls=0&start=1&playsinline=1&rel=0&modestbranding=1&disablekb=1&iv_load_policy=3"
    title="Football background video" tabindex="-1"
    allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"
    frameborder="0"></iframe>`;

  /* YouTube shows its title and buttons for a few seconds, so the video fades in after that. */
  const heroVideo = document.getElementById("hero-video");
  heroVideo.querySelector("iframe").addEventListener("load", () => {
    setTimeout(() => heroVideo.classList.add("is-ready"), 4000);
  });
}

/* ---------- Businesses and games ---------- */

function renderTopBusinesses() {
  const topBusinesses = getData("businesses")
    .sort((a, b) => getRating(b.id).average - getRating(a.id).average)
    .slice(0, 6);
  document.getElementById("home-businesses").innerHTML = topBusinesses
    .map((business) => {
      const link = `<a class="card-link" href="pages/businesses.html?id=${business.id}"
        aria-label="View details of ${escapeHTML(business.name)}">View details</a>`;
      return getBusinessCardHTML(business, link);
    })
    .join("");
}

function getGameRowHTML(game) {
  const field = getById("fields", game.fieldId);
  const business = getById("businesses", game.businessId);
  return `<article class="game-row">
    <div>
      <p class="game-date">${formatDate(game.date).slice(0, -5)} · ${game.time}</p>
      <p class="text-muted">${timeFromNow(getReservationStart(game))}</p>
    </div>
    <div>
      <h3>${escapeHTML(field.name)}</h3>
      <p class="text-muted">${escapeHTML(business.name)}, ${escapeHTML(business.city)}</p>
    </div>
    <div>
      <p><span class="tag">${field.type}</span> <span class="tag">${capitalize(game.level)}</span></p>
      <p class="game-spots">${pluralize(getFreeSpots(game), "spot")} left</p>
    </div>
    <a class="btn btn-primary" href="pages/reservations.html?tab=join&amp;id=${game.id}"
      aria-label="Join the game at ${escapeHTML(field.name)}">Join</a>
  </article>`;
}

function renderSoonestGames() {
  const games = getData("reservations")
    .filter((item) => item.status !== "cancelled" && !hasStarted(item) && getFreeSpots(item) > 0)
    .sort((a, b) => getReservationStart(a) - getReservationStart(b))
    .slice(0, 3);
  document.getElementById("home-games").innerHTML = games.length > 0
    ? games.map(getGameRowHTML).join("")
    : `<p class="empty-state">No open games right now. Book a field and open it to others.</p>`;
}

/* ---------- Testimonials ---------- */

const testimonials = getData("reviews").filter((review) => review.stars >= 4).slice(0, 6);
let slideIndex = 0;
let slideTimer = null;

function showSlide(index) {
  slideIndex = index % testimonials.length;
  const review = testimonials[slideIndex];
  const business = getById("businesses", review.businessId);

  /* A new element restarts the CSS entrance animation. */
  const slide = document.createElement("blockquote");
  slide.className = "slide";
  slide.id = "slide";
  slide.innerHTML = `${getStarsHTML(review.stars)}
    <p>“${escapeHTML(review.comment)}”</p>
    <footer>${escapeHTML(review.name)}, about ${escapeHTML(business.name)}</footer>`;
  document.getElementById("slide").replaceWith(slide);

  document.querySelectorAll("#slider-dots button").forEach((dot, position) => {
    dot.setAttribute("aria-current", position === slideIndex);
  });
}

function startSlider() {
  clearTimeout(slideTimer);
  if (reducedMotion) return;
  slideTimer = setTimeout(() => {
    showSlide(slideIndex + 1);
    startSlider();
  }, 5000);
}

function setupSlider() {
  if (testimonials.length === 0) return;
  const slider = document.getElementById("slider");
  const dots = document.getElementById("slider-dots");
  dots.innerHTML = testimonials
    .map((review, index) => `<button type="button" data-slide="${index}" aria-label="Show review ${index + 1}"></button>`)
    .join("");
  dots.addEventListener("click", (event) => {
    const dot = event.target.closest("[data-slide]");
    if (dot) showSlide(Number(dot.dataset.slide));
  });

  slider.addEventListener("mouseenter", () => clearTimeout(slideTimer));
  slider.addEventListener("mouseleave", startSlider);
  slider.addEventListener("focusin", () => clearTimeout(slideTimer));
  slider.addEventListener("focusout", startSlider);
  showSlide(0);
  startSlider();
}

/* ---------- Animations on scroll ---------- */

/* True when the top of the element is at least 60px above the bottom of the window. */
function isOnScreen(element) {
  return element.getBoundingClientRect().top < window.innerHeight - 60;
}

/* Elements with the class "reveal" fade up the first time they are seen. */
function revealElements() {
  document.querySelectorAll(".reveal").forEach((element) => {
    if (isOnScreen(element)) element.classList.add("is-visible");
  });
}

/* Counts from 0 to the target in 40 small steps (40 x 30 ms = 1.2 seconds). */
function animateCounter(element, target) {
  if (reducedMotion) {
    element.textContent = target;
    return;
  }
  const totalSteps = 40;
  let step = 0;
  const timer = setInterval(() => {
    step++;
    element.textContent = Math.round((target * step) / totalSteps);
    if (step === totalSteps) clearInterval(timer);
  }, 30);
}

let countersStarted = false;

function startCounters() {
  const counters = document.getElementById("counters");
  if (countersStarted || !isOnScreen(counters)) return;
  countersStarted = true;
  counters.querySelectorAll("[data-count]").forEach((element) => {
    animateCounter(element, getData(element.dataset.count).length);
  });
}

function updateOnScroll() {
  revealElements();
  startCounters();
}

addHeroVideo();
renderTopBusinesses();
renderSoonestGames();
setupSlider();
window.addEventListener("scroll", updateOnScroll);
window.addEventListener("resize", updateOnScroll);
updateOnScroll(); // for the parts that are visible before any scrolling
