
// =====================================
// AWS SBG - SUPABASE EVENT FRONTEND
// =====================================

// Live event data from Supabase
let pastEvents = [];
let upcomingEvents = [];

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
// CONVERT DATABASE RECORDS
// =====================================

function normalizeEvent(event) {
    return {
        id: event.id,
        title: event.title,
        category: event.category,
        date: event.event_date,
        description: event.description,
        image: event.cover_image || "",
        gallery: Array.isArray(event.gallery_images)
            ? event.gallery_images
            : [],
        registration: event.registration_link || "",
        isUpcoming: Boolean(event.is_upcoming)
    };
}

// =====================================
// LOAD EVENTS FROM SUPABASE
// =====================================

async function loadPublicEvents() {
    try {
        pastGrid.innerHTML = "<p>Loading events...</p>";
        upcomingGrid.innerHTML = "<p>Loading upcoming events...</p>";

        const { data, error } = await supabaseClient
            .from("events")
            .select("*")
            .order("event_date", { ascending: false });

        if (error) throw error;

        const allEvents = (data || []).map(normalizeEvent);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        pastEvents = allEvents.filter(event => {
            const eventDate = new Date(event.date + "T00:00:00");
            return !event.isUpcoming && eventDate < today;
        });

        upcomingEvents = allEvents
            .filter(event => {
                const eventDate = new Date(event.date + "T00:00:00");
                return event.isUpcoming && eventDate >= today;
            })
            .sort((a, b) => a.date.localeCompare(b.date));

        renderPastEvents();
        renderUpcomingEvents();

    } catch (error) {
        console.error("Could not load public events:", error);

        pastGrid.innerHTML =
            "<p>Unable to load events. Please try again later.</p>";

        upcomingGrid.innerHTML =
            "<p>Unable to load upcoming events.</p>";
    }
}

// =====================================
// EVENT CARD
// =====================================

function createEventCard(event, isUpcoming = false) {
    const card = document.createElement("article");
    card.className = "event-card";

    const image = document.createElement("div");
    image.className = "event-image";

    if (event.image) {
        const img = document.createElement("img");

        img.src = event.image;
        img.alt = event.title;
        img.loading = "lazy";

        img.onerror = () => img.remove();

        image.appendChild(img);
    }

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

    button.textContent = isUpcoming
        ? "View event →"
        : "View gallery →";

    button.addEventListener("click", () => {
        openEvent(event, isUpcoming);
    });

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

    document.getElementById("noEvents").hidden =
        filtered.length > 0;
}

// =====================================
// DISPLAY UPCOMING EVENTS
// =====================================

function renderUpcomingEvents() {
    upcomingGrid.replaceChildren();

    upcomingEvents.forEach(event => {
        upcomingGrid.appendChild(
            createEventCard(event, true)
        );
    });

    document.getElementById("noUpcomingEvents").hidden =
        upcomingEvents.length > 0;
}

// =====================================
// EVENT DETAILS POPUP
// =====================================

function openEvent(event, isUpcoming = false) {

    document.getElementById("modalTitle").textContent =
        event.title;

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

    // Cover image
    const modalImage = document.getElementById("modalImage");

    modalImage.replaceChildren();

    if (event.image) {
        const cover = document.createElement("img");

        cover.src = event.image;
        cover.alt = event.title;

        cover.onerror = () => cover.remove();

        modalImage.appendChild(cover);
    }

    // Gallery images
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

    // Registration link
    const registration =
        document.getElementById("modalRegistration");

    registration.hidden =
        !isUpcoming || !event.registration;

    if (event.registration) {
        registration.href = event.registration;
    }

    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");

    closeModal.focus();
}

// =====================================
// CLOSE EVENT POPUP
// =====================================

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
    if (event.target === modal) {
        hideModal();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        hideModal();
    }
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

document.getElementById("year").textContent =
    new Date().getFullYear();

loadPublicEvents();
