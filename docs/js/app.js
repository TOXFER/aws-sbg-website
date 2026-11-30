
// =====================================
// AWS SBG - EVENT MANAGEMENT FRONTEND
// =====================================

// Replace these sample records with your real club events.

const pastEvents = [
    {
        id: "EVT001",
        title: "Sample AWS Workshop",
        category: "workshop",
        date: "2026-10-15",
        description: "Sample event entry. Replace this with the actual workshop description, topics covered and achievements.",
        image: "assets/events/aws-workshop/cover.jpg",
        gallery: [
            "assets/events/aws-workshop/photo1.jpg",
            "assets/events/aws-workshop/photo2.jpg"
        ]
    },
    {
        id: "EVT002",
        title: "Sample Tech Meetup",
        category: "meetup",
        date: "2026-10-20",
        description: "Sample meetup entry. Add the actual event details and photographs.",
        image: "assets/events/tech-meetup/cover.jpg",
        gallery: [
            "assets/events/tech-meetup/photo1.jpg"
        ]
    }
];

const upcomingEvents = [
    // Add actual upcoming events here.
    // Example:
    // {
    //   id: "EVT003",
    //   title: "AWS Cloud Challenge",
    //   category: "hackathon",
    //   date: "2027-01-15",
    //   description: "Join our upcoming cloud challenge.",
    //   image: "assets/events/hackathon/cover.jpg",
    //   registration: "https://example.com/register"
    // }
];

// Load events created from the admin dashboard
const adminEvents = JSON.parse(
  localStorage.getItem("awsSbgEvents") || "[]"
).map(event => ({
  ...event,
  image: event.coverImage || "",
  gallery: event.galleryImages || [],
  registration: event.registrationLink || ""
}));

// Add admin events to the correct event list
pastEvents.push(
  ...adminEvents.filter(event => !event.isUpcoming)
);

upcomingEvents.push(
  ...adminEvents.filter(event => event.isUpcoming)
);

// =====================================
// ELEMENTS
// =====================================

const pastGrid = document.getElementById("pastEventsGrid");
const upcomingGrid = document.getElementById("upcomingEventsGrid");

const searchInput = document.getElementById("eventSearch");
const filterSelect = document.getElementById("eventFilter");

const modal = document.getElementById("eventModal");
const closeModal = document.getElementById("closeModal");

// =====================================
// EVENT CARD
// =====================================

function createEventCard(event, isUpcoming = false) {
    const card = document.createElement("article");
    card.className = "event-card";

    const image = document.createElement("div");
    image.className = "event-image";

    const img = document.createElement("img");
    img.src = event.image;
    img.alt = event.title;
    img.loading = "lazy";

    img.onerror = () => img.remove();

    image.appendChild(img);

    const info = document.createElement("div");
    info.className = "event-info";

    const category = document.createElement("span");
    category.className = "event-label";
    category.textContent = event.category.toUpperCase();

    const title = document.createElement("h3");
    title.textContent = event.title;

    const description = document.createElement("p");
    description.textContent = event.description;

    const date = document.createElement("span");
    date.className = "event-date";
    date.textContent = new Date(event.date + "T00:00:00")
        .toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    const button = document.createElement("button");
    button.className = "event-view-btn";
    button.textContent = isUpcoming ? "View event →" : "View gallery →";
    button.addEventListener("click", () => openEvent(event, isUpcoming));

    info.append(category, title, description, date, button);
    card.append(image, info);

    return card;
}

// =====================================
// DISPLAY PAST EVENTS
// =====================================

function renderPastEvents() {
    const search = searchInput.value.toLowerCase().trim();
    const category = filterSelect.value;

    const filtered = pastEvents.filter(event => {
        const matchesSearch =
            event.title.toLowerCase().includes(search) ||
            event.description.toLowerCase().includes(search);

        const matchesCategory =
            category === "all" || event.category === category;

        return matchesSearch && matchesCategory;
    });

    pastGrid.replaceChildren();

    filtered.forEach(event => {
        pastGrid.appendChild(createEventCard(event));
    });

    document.getElementById("noEvents").hidden = filtered.length > 0;
}

// =====================================
// DISPLAY UPCOMING EVENTS
// =====================================

function renderUpcomingEvents() {
    upcomingGrid.replaceChildren();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeEvents = upcomingEvents
        .filter(event => new Date(event.date + "T00:00:00") >= today)
        .sort((a, b) => a.date.localeCompare(b.date));

    activeEvents.forEach(event => {
        upcomingGrid.appendChild(createEventCard(event, true));
    });

    document.getElementById("noUpcomingEvents").hidden =
        activeEvents.length > 0;
}

// =====================================
// EVENT DETAILS POPUP
// =====================================

function openEvent(event, isUpcoming = false) {
    document.getElementById("modalTitle").textContent = event.title;
    document.getElementById("modalCategory").textContent =
        event.category.toUpperCase();

    document.getElementById("modalDate").textContent =
        new Date(event.date + "T00:00:00")
            .toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });

    document.getElementById("modalDescription").textContent =
        event.description;

    const modalImage = document.getElementById("modalImage");
    modalImage.replaceChildren();

    const cover = document.createElement("img");
    cover.src = event.image;
    cover.alt = event.title;
    cover.onerror = () => cover.remove();
    modalImage.appendChild(cover);

    const gallery = document.getElementById("modalGallery");
    gallery.replaceChildren();

    (event.gallery || []).forEach(src => {
        const img = document.createElement("img");
        img.src = src;
        img.alt = event.title + " photograph";
        img.loading = "lazy";
        img.onerror = () => img.remove();
        gallery.appendChild(img);
    });

    const registration = document.getElementById("modalRegistration");
    registration.hidden = !isUpcoming || !event.registration;

    if (event.registration) {
        registration.href = event.registration;
    }

    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
    closeModal.focus();
}

function hideModal() {
    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");
}

// =====================================
// EVENT LISTENERS
// =====================================

searchInput.addEventListener("input", renderPastEvents);
filterSelect.addEventListener("change", renderPastEvents);

closeModal.addEventListener("click", hideModal);

modal.addEventListener("click", event => {
    if (event.target === modal) hideModal();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") hideModal();
});

// =====================================
// MOBILE NAVIGATION
// =====================================

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("active");

    menuToggle.setAttribute(
        "aria-expanded",
        String(navLinks.classList.contains("active"))
    );
});

document.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", () => {
        navLinks.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
    });
});

// =====================================
// INITIALIZE WEBSITE
// =====================================

document.getElementById("year").textContent = new Date().getFullYear();

renderPastEvents();
renderUpcomingEvents();
