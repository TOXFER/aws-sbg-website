
// ==========================================
// AWS SBG ADMIN DASHBOARD
// Supabase Authentication + Event Management
// ==========================================

// Hide dashboard until admin access is verified
document.documentElement.style.visibility = "hidden";

// ==========================================
// 1. ADMIN AUTHENTICATION
// ==========================================

async function protectAdminDashboard() {
  try {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
      window.location.replace("login.html");
      return false;
    }

    const { data: roleData, error: roleError } =
      await supabaseClient.rpc("get_my_admin_role");

    if (roleError || !["owner", "admin"].includes(roleData)) {
      await supabaseClient.auth.signOut();
      window.location.replace("login.html");
      return false;
    }

    document.documentElement.style.visibility = "visible";
    return true;

  } catch (error) {
    console.error("Admin access failed:", error);
    window.location.replace("login.html");
    return false;
  }
}

// ==========================================
// 2. ELEMENTS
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

const STORAGE_BUCKET = "event-images";

let selectedGalleryFiles = [];
let eventsCache = [];

// ==========================================
// 3. IMAGE VALIDATION
// ==========================================

function validateImage(file) {
  if (!file.type.startsWith("image/")) {
    throw new Error("Please select image files only.");
  }

  if (file.size > 2 * 1024 * 1024) {
    throw new Error("Each image must be under 2 MB.");
  }
}

// ==========================================
// 4. IMAGE PREVIEW
// ==========================================

function showImagePreview(file, container) {
  if (!file) return;

  const image = document.createElement("img");

  image.src = URL.createObjectURL(file);
  image.alt = "Selected image preview";

  container.appendChild(image);
}

coverInput.addEventListener("change", () => {
  coverPreview.innerHTML = "";

  if (coverInput.files[0]) {
    showImagePreview(coverInput.files[0], coverPreview);
  }
});

galleryInput.addEventListener("change", () => {
  const newFiles = Array.from(galleryInput.files);

  if (selectedGalleryFiles.length + newFiles.length > 6) {
    alert("You can select up to 6 gallery images.");
    galleryInput.value = "";
    return;
  }

  try {
    newFiles.forEach(validateImage);

    selectedGalleryFiles.push(...newFiles);

    galleryPreview.innerHTML = "";

    selectedGalleryFiles.forEach(file => {
      showImagePreview(file, galleryPreview);
    });

  } catch (error) {
    alert(error.message);
  }

  galleryInput.value = "";
});

addMoreImages.addEventListener("click", () => {
  galleryInput.click();
});

// ==========================================
// 5. UPLOAD IMAGE TO SUPABASE STORAGE
// ==========================================

async function uploadImage(file) {
  if (!file) return "";

  validateImage(file);

  const { data: sessionData, error: sessionError } =
    await supabaseClient.auth.getSession();

  if (sessionError || !sessionData.session) {
    throw new Error("Admin session expired. Please sign in again.");
  }

  const userId = sessionData.session.user.id;

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

  const filePath =
    `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`;

  const { error } = await supabaseClient.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type
    });

  if (error) throw error;

  const { data: urlData } = supabaseClient.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(filePath);

  return urlData.publicUrl;
}

// ==========================================
// 6. DELETE OLD STORAGE IMAGES
// ==========================================

function getStoragePath(publicUrl) {
  if (!publicUrl) return null;

  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;

  const index = publicUrl.indexOf(marker);

  if (index === -1) return null;

  return decodeURIComponent(
    publicUrl.substring(index + marker.length)
  );
}

async function removeStorageImages(urls) {
  const paths = urls
    .map(getStoragePath)
    .filter(Boolean);

  if (!paths.length) return;

  const { error } = await supabaseClient.storage
    .from(STORAGE_BUCKET)
    .remove(paths);

  if (error) {
    console.warn("Some old images could not be removed:", error);
  }
}

// ==========================================
// 7. LOAD EVENTS FROM SUPABASE
// ==========================================

async function getEvents() {
  const { data, error } = await supabaseClient
    .from("events")
    .select("*")
    .order("event_date", { ascending: false });

  if (error) throw error;

  eventsCache = data || [];

  return eventsCache;
}

// ==========================================
// 8. UPDATE DASHBOARD STATISTICS
// ==========================================

function updateStats() {
  const today = new Date().toISOString().split("T")[0];

  totalEvents.textContent = eventsCache.length;

  upcomingEvents.textContent = eventsCache.filter(event =>
    event.is_upcoming && event.event_date >= today
  ).length;
}

// ==========================================
// 9. RENDER EVENTS
// ==========================================

function renderAdminEvents() {
  const list = document.getElementById("adminEventsList");

  list.innerHTML = "";

  if (!eventsCache.length) {
    list.textContent = "No events added yet.";
    return;
  }

  eventsCache.forEach(event => {
    const item = document.createElement("div");
    item.className = "admin-event-item";

    const details = document.createElement("div");

    const title = document.createElement("strong");
    title.textContent = event.title;

    const info = document.createElement("p");
    info.textContent = `${event.category} • ${event.event_date}`;

    details.append(title, info);

    const actions = document.createElement("div");
    actions.className = "admin-event-actions";

    const editButton = document.createElement("button");
    editButton.textContent = "Edit";
    editButton.className = "admin-edit";
    editButton.type = "button";

    editButton.addEventListener("click", () => {
      document.getElementById("eventTitle").value = event.title;
      document.getElementById("eventCategory").value = event.category;
      document.getElementById("eventDate").value = event.event_date;
      document.getElementById("eventDescription").value = event.description;
      document.getElementById("eventRegistration").value =
        event.registration_link || "";

      document.getElementById("eventIsUpcoming").checked =
        Boolean(event.is_upcoming);

      eventForm.dataset.editingId = event.id;

      document.querySelector(".admin-submit").textContent = "Update Event";

      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.className = "admin-delete";
    deleteButton.type = "button";

    deleteButton.addEventListener("click", async () => {
      if (!confirm(`Delete "${event.title}"?`)) return;

      deleteButton.disabled = true;

      try {
        const { error } = await supabaseClient
          .from("events")
          .delete()
          .eq("id", event.id);

        if (error) throw error;

        const imageUrls = [
          event.cover_image,
          ...(event.gallery_images || [])
        ].filter(Boolean);

        await removeStorageImages(imageUrls);

        await loadEvents();

        formMessage.textContent = "Event deleted successfully!";

      } catch (error) {
        alert(error.message || "Could not delete event.");
        deleteButton.disabled = false;
      }
    });

    actions.append(editButton, deleteButton);
    item.append(details, actions);

    list.appendChild(item);
  });
}

// ==========================================
// 10. REFRESH EVENTS
// ==========================================

async function loadEvents() {
  const events = await getEvents();

  updateStats();
  renderAdminEvents();

  return events;
}

// ==========================================
// 11. ADD AND UPDATE EVENTS
// ==========================================

eventForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const submitButton = document.querySelector(".admin-submit");

  submitButton.disabled = true;
  formMessage.textContent = "Uploading and saving event...";

  let uploadedUrls = [];

  try {
    const galleryFiles = selectedGalleryFiles;

    if (galleryFiles.length > 6) {
      throw new Error("Choose up to 6 gallery images.");
    }

    const editingId = eventForm.dataset.editingId;

    const existingEvent = editingId
      ? eventsCache.find(item => item.id === editingId)
      : null;

    const coverFile = coverInput.files[0];

    // Upload new cover image if selected
    const newCoverUrl = coverFile
      ? await uploadImage(coverFile)
      : "";

    if (newCoverUrl) uploadedUrls.push(newCoverUrl);

    // Upload gallery images
    const newGalleryUrls = [];

    for (const file of galleryFiles) {
      const url = await uploadImage(file);
      newGalleryUrls.push(url);
      uploadedUrls.push(url);
    }

    const coverImage =
      newCoverUrl || existingEvent?.cover_image || null;

    const galleryImages = galleryFiles.length
      ? newGalleryUrls
      : existingEvent?.gallery_images || [];

    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
      throw new Error("Please sign in again.");
    }

    const eventData = {
      title: document.getElementById("eventTitle").value.trim(),
      category: document.getElementById("eventCategory").value,
      event_date: document.getElementById("eventDate").value,
      description: document.getElementById("eventDescription").value.trim(),
      cover_image: coverImage,
      gallery_images: galleryImages,
      registration_link: document.getElementById("eventRegistration").value.trim() || null,
      is_upcoming: document.getElementById("eventIsUpcoming").checked,
      created_by: sessionData.session.user.id
    };

    let result;

    if (editingId) {
      result = await supabaseClient
        .from("events")
        .update(eventData)
        .eq("id", editingId)
        .select()
        .single();
    } else {
      result = await supabaseClient
        .from("events")
        .insert(eventData)
        .select()
        .single();
    }

    if (result.error) throw result.error;

    // Remove replaced images only after successful database update
    if (existingEvent) {
      const oldUrls = [];

      if (newCoverUrl && existingEvent.cover_image) {
        oldUrls.push(existingEvent.cover_image);
      }

      if (galleryFiles.length) {
        oldUrls.push(...(existingEvent.gallery_images || []));
      }

      await removeStorageImages(oldUrls);
    }

    delete eventForm.dataset.editingId;

    selectedGalleryFiles = [];

    coverPreview.innerHTML = "";
    galleryPreview.innerHTML = "";

    eventForm.reset();

    submitButton.textContent = "Add Event";

    formMessage.textContent = editingId
      ? "Event updated successfully!"
      : "Event added successfully!";

    await loadEvents();

  } catch (error) {
    console.error("Event save failed:", error);

    // Remove newly uploaded files if the database save failed
    if (uploadedUrls.length) {
      await removeStorageImages(uploadedUrls);
    }

    formMessage.textContent =
      error.message || "Could not save event.";

  } finally {
    submitButton.disabled = false;
  }
});

// ==========================================
// 12. INITIALIZE DASHBOARD
// ==========================================

async function initializeDashboard() {
  const authorized = await protectAdminDashboard();

  if (!authorized) return;

  try {
    await loadEvents();
  } catch (error) {
    console.error("Could not load events:", error);
    formMessage.textContent =
      error.message || "Could not load events.";
  }
}

initializeDashboard();
