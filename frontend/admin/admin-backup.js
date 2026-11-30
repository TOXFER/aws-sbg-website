
// ==========================================
// AWS SBG ADMIN DASHBOARD
// Authentication + Event Management
// ==========================================

// Hide dashboard until admin access is verified
document.documentElement.style.visibility = "hidden";

// ==========================================
// 1. PROTECT ADMIN DASHBOARD
// ==========================================

async function protectAdminDashboard() {
  try {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
      window.location.replace("login.html");
      return;
    }

    // Check role using secure Supabase function
    const { data: roleData, error: roleError } =
      await supabaseClient.rpc("get_my_admin_role");

    if (roleError || !["owner", "admin"].includes(roleData)) {
      await supabaseClient.auth.signOut();
      window.location.replace("login.html");
      return;
    }

    document.documentElement.style.visibility = "visible";

  } catch (error) {
    console.error("Admin access check failed:", error);
    window.location.replace("login.html");
  }
}

protectAdminDashboard();


// ==========================================
// 2. EVENT ELEMENTS
// ==========================================

const eventForm = document.getElementById("eventForm");
const formMessage = document.getElementById("formMessage");

const totalEvents = document.getElementById("totalEvents");
const upcomingEvents = document.getElementById("upcomingEvents");

const coverInput = document.getElementById("eventCover");
const galleryInput = document.getElementById("eventGallery");

const coverPreview = document.getElementById("coverPreview");
const galleryPreview = document.getElementById("galleryPreview");

const addMoreImages = document.getElementById("addMoreImages");

const STORAGE_KEY = "awsSbgEvents";

let selectedGalleryFiles = [];


// ==========================================
// 3. LOCAL EVENT STORAGE
// ==========================================

function getEvents() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch (error) {
    console.error("Could not load events:", error);
    return [];
  }
}


// ==========================================
// 4. UPDATE DASHBOARD STATISTICS
// ==========================================

function updateStats() {
  const events = getEvents();
  const today = new Date().toISOString().split("T")[0];

  totalEvents.textContent = events.length;

  upcomingEvents.textContent = events.filter(event =>
    event.isUpcoming && event.date >= today
  ).length;
}


// ==========================================
// 5. READ IMAGE FILE
// ==========================================

function readImage(file) {
  return new Promise((resolve, reject) => {

    if (!file) {
      resolve("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select image files only."));
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      reject(new Error("Each image must be under 2 MB."));
      return;
    }

    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);

    reader.onerror = () =>
      reject(new Error("Could not read image."));

    reader.readAsDataURL(file);
  });
}


// ==========================================
// 6. IMAGE PREVIEW
// ==========================================

function showImagePreview(file, container) {

  if (!file || !file.type.startsWith("image/")) {
    return;
  }

  const image = document.createElement("img");

  image.src = URL.createObjectURL(file);
  image.alt = "Selected image preview";

  container.appendChild(image);
}


// Cover image preview
coverInput.addEventListener("change", () => {

  coverPreview.innerHTML = "";

  showImagePreview(
    coverInput.files[0],
    coverPreview
  );

});


// Gallery image selection
galleryInput.addEventListener("change", () => {

  const newFiles = Array.from(galleryInput.files);

  if (selectedGalleryFiles.length + newFiles.length > 6) {
    alert("You can select up to 6 gallery images.");
    galleryInput.value = "";
    return;
  }

  selectedGalleryFiles.push(...newFiles);

  galleryPreview.innerHTML = "";

  selectedGalleryFiles.forEach(file => {
    showImagePreview(file, galleryPreview);
  });

  galleryInput.value = "";

});


// Add more gallery images
addMoreImages.addEventListener("click", () => {
  galleryInput.click();
});


// ==========================================
// 7. ADD AND UPDATE EVENTS
// ==========================================

eventForm.addEventListener("submit", async function (event) {

  event.preventDefault();

  formMessage.textContent = "Saving event...";

  try {

    const galleryFiles = selectedGalleryFiles;

    if (galleryFiles.length > 6) {
      throw new Error("Choose up to 6 gallery images.");
    }

    const coverImage = await readImage(
      coverInput.files[0]
    );

    const galleryImages = await Promise.all(
      galleryFiles.map(readImage)
    );

    const newEvent = {

      id: "EVT" + Date.now(),

      title: document.getElementById("eventTitle")
        .value.trim(),

      category: document.getElementById("eventCategory")
        .value,

      date: document.getElementById("eventDate")
        .value,

      description: document.getElementById("eventDescription")
        .value.trim(),

      coverImage,

      galleryImages,

      registrationLink: document.getElementById("eventRegistration")
        .value.trim(),

      isUpcoming: document.getElementById("eventIsUpcoming")
        .checked

    };


    const events = getEvents();

    const editingId = eventForm.dataset.editingId;


    // UPDATE EXISTING EVENT
    if (editingId) {

      const index = events.findIndex(
        item => item.id === editingId
      );

      if (index !== -1) {

        const existingEvent = events[index];

        newEvent.id = editingId;

        // Keep old cover if no new cover selected
        newEvent.coverImage =
          coverImage || existingEvent.coverImage || "";

        // Keep old gallery if no new gallery selected
        newEvent.galleryImages =
          galleryFiles.length
            ? galleryImages
            : existingEvent.galleryImages || [];

        events[index] = newEvent;
      }

    } else {

      // ADD NEW EVENT
      events.push(newEvent);

    }


    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(events)
    );


    // RESET FORM
    delete eventForm.dataset.editingId;

    document.querySelector(".admin-submit").textContent =
      "Add Event";

    selectedGalleryFiles = [];

    galleryPreview.innerHTML = "";
    coverPreview.innerHTML = "";

    eventForm.reset();

    formMessage.textContent = editingId
      ? "Event updated successfully!"
      : "Event saved successfully!";

    updateStats();
    renderAdminEvents();

  } catch (error) {

    formMessage.textContent =
      error.message || "Could not save event.";

  }

});


// ==========================================
// 8. DISPLAY EVENTS IN ADMIN DASHBOARD
// ==========================================

function renderAdminEvents() {

  const list = document.getElementById("adminEventsList");

  const events = getEvents();

  list.innerHTML = "";


  if (events.length === 0) {

    list.textContent = "No events added yet.";

    return;
  }


  events.forEach(event => {

    const item = document.createElement("div");

    item.className = "admin-event-item";


    const details = document.createElement("div");


    const title = document.createElement("strong");

    title.textContent = event.title;


    const info = document.createElement("p");

    info.textContent =
      `${event.category} • ${event.date}`;


    // ======================================
    // EDIT BUTTON
    // ======================================

    const editButton = document.createElement("button");

    editButton.textContent = "Edit";

    editButton.className = "admin-edit";

    editButton.type = "button";


    editButton.addEventListener("click", () => {

      document.getElementById("eventTitle").value =
        event.title;

      document.getElementById("eventCategory").value =
        event.category;

      document.getElementById("eventDate").value =
        event.date;

      document.getElementById("eventDescription").value =
        event.description;

      document.getElementById("eventRegistration").value =
        event.registrationLink || "";

      document.getElementById("eventIsUpcoming").checked =
        Boolean(event.isUpcoming);


      eventForm.dataset.editingId = event.id;

      document.querySelector(".admin-submit").textContent =
        "Update Event";

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });

    });


    // ======================================
    // DELETE BUTTON
    // ======================================

    const deleteButton = document.createElement("button");

    deleteButton.textContent = "Delete";

    deleteButton.className = "admin-delete";

    deleteButton.type = "button";


    deleteButton.addEventListener("click", () => {

      const confirmed = confirm(
        `Delete "${event.title}"?`
      );

      if (!confirmed) return;


      const updatedEvents = getEvents().filter(
        savedEvent => savedEvent.id !== event.id
      );


      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedEvents)
      );


      updateStats();

      renderAdminEvents();

    });


    // ======================================
    // APPEND ELEMENTS
    // ======================================

    details.append(title, info);


    const actions = document.createElement("div");

    actions.className = "admin-event-actions";

    actions.append(editButton, deleteButton);


    item.append(details, actions);

    list.appendChild(item);

  });

}


// ==========================================
// 9. INITIAL DASHBOARD RENDER
// ==========================================

updateStats();

renderAdminEvents();
