
const eventForm = document.getElementById("eventForm");
const formMessage = document.getElementById("formMessage");

const totalEvents = document.getElementById("totalEvents");
const upcomingEvents = document.getElementById("upcomingEvents");

const STORAGE_KEY = "awsSbgEvents";

function getEvents() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function updateStats() {
  const events = getEvents();
  const today = new Date().toISOString().split("T")[0];

  totalEvents.textContent = events.length;

  upcomingEvents.textContent = events.filter(event =>
    event.isUpcoming && event.date >= today
  ).length;
}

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
    reader.onerror = () => reject(new Error("Could not read image."));

    reader.readAsDataURL(file);
  });
}

eventForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  formMessage.textContent = "Saving event...";

  try {
    const galleryFiles = selectedGalleryFiles;

    if (galleryFiles.length > 6) {
      throw new Error("Choose up to 6 gallery images.");
    }

    const coverImage = await readImage(coverFile);
    const galleryImages = await Promise.all(
      galleryFiles.map(readImage)
    );

    const newEvent = {
      id: "EVT" + Date.now(),
      title: document.getElementById("eventTitle").value.trim(),
      category: document.getElementById("eventCategory").value,
      date: document.getElementById("eventDate").value,
      description: document.getElementById("eventDescription").value.trim(),
      coverImage,
      galleryImages,
      registrationLink: document.getElementById("eventRegistration").value.trim(),
      isUpcoming: document.getElementById("eventIsUpcoming").checked
    };

    
const events = getEvents();
const editingId = eventForm.dataset.editingId;

if (editingId) {
  const existingEvent = events.find(item => item.id === editingId);

  if (existingEvent) {
    newEvent.id = editingId;

    // Keep existing images if no new images were selected
    newEvent.coverImage = coverImage || existingEvent.coverImage || "";

    newEvent.galleryImages = galleryFiles.length
      ? galleryImages
      : existingEvent.galleryImages || [];

    const index = events.findIndex(item => item.id === editingId);
    events[index] = newEvent;
  }
} else {
  events.push(newEvent);
}

localStorage.setItem(STORAGE_KEY, JSON.stringify(events));

delete eventForm.dataset.editingId;
document.querySelector(".admin-submit").textContent = "Add Event";


    
selectedGalleryFiles = [];
galleryPreview.innerHTML = "";
coverPreview.innerHTML = "";
   formMessage.textContent = editingId
  ? "Event updated successfully!"
  : "Event saved successfully!";

eventForm.reset();
updateStats();
renderAdminEvents();
  } catch (error) {
    formMessage.textContent = error.message || "Could not save event.";
  }
});

updateStats();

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
    info.textContent = `${event.category} • ${event.date}`;

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.className = "admin-delete";
    deleteButton.type = "button";
    
    const editButton = document.createElement("button");
editButton.textContent = "Edit";
editButton.className = "admin-edit";
editButton.type = "button";

editButton.addEventListener("click", () => {
  document.getElementById("eventTitle").value = event.title;
  document.getElementById("eventCategory").value = event.category;
  document.getElementById("eventDate").value = event.date;
  document.getElementById("eventDescription").value = event.description;
  document.getElementById("eventRegistration").value =
    event.registrationLink || "";
  document.getElementById("eventIsUpcoming").checked =
    Boolean(event.isUpcoming);

  document.getElementById("eventForm").dataset.editingId = event.id;

  document.querySelector(".admin-submit").textContent = "Update Event";

  window.scrollTo({ top: 0, behavior: "smooth" });
});

    deleteButton.addEventListener("click", () => {
      const confirmed = confirm(`Delete "${event.title}"?`);

      if (!confirmed) return;

      const updatedEvents = getEvents().filter(
        savedEvent => savedEvent.id !== event.id
      );

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedEvents));

      updateStats();
      renderAdminEvents();
      
    });

    details.append(title, info);
    const actions = document.createElement("div");
actions.className = "admin-event-actions";
actions.append(editButton, deleteButton);

item.append(details, actions);
    list.appendChild(item);
  });
}

updateStats();
renderAdminEvents();


const coverInput = document.getElementById("eventCover");
const galleryInput = document.getElementById("eventGallery");

const coverPreview = document.getElementById("coverPreview");
const galleryPreview = document.getElementById("galleryPreview");

function showImagePreview(file, container) {
  if (!file || !file.type.startsWith("image/")) return;

  const image = document.createElement("img");
  image.src = URL.createObjectURL(file);
  image.alt = "Selected image preview";

  container.appendChild(image);
}

coverInput.addEventListener("change", () => {
  coverPreview.innerHTML = "";
  showImagePreview(coverInput.files[0], coverPreview);
});


const addMoreImages = document.getElementById("addMoreImages");

let selectedGalleryFiles = [];

galleryInput.addEventListener("change", () => {
  const newFiles = Array.from(galleryInput.files);

  selectedGalleryFiles.push(...newFiles);

  galleryPreview.innerHTML = "";

  selectedGalleryFiles.forEach(file => {
    showImagePreview(file, galleryPreview);
  });

  galleryInput.value = "";
});

addMoreImages.addEventListener("click", () => {
  galleryInput.click();
});
