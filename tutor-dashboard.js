// ===== tutor-dashboard.js =====

// Auth guard — getCurrentUser() is defined in auth.js which loads first
const currentUser = getCurrentUser();
if (!currentUser || currentUser.role !== "tutor") {
  alert("Please log in as a tutor!");
  window.location.href = "index.html";
}

// Welcome message
document.getElementById("welcomeMessage").textContent =
  `Welcome, ${currentUser.firstname} ${currentUser.lastname}! 👋`;

// ----- Storage helpers -----

function getTutorBookings() {
  const all = JSON.parse(localStorage.getItem("bookings") || "{}");
  return all[currentUser.email] || [];
}

function saveTutorBookings(bookingsArr) {
  const all = JSON.parse(localStorage.getItem("bookings") || "{}");
  all[currentUser.email] = bookingsArr;
  localStorage.setItem("bookings", JSON.stringify(all));
}

function getAvailabilitySlots() {
  const all = JSON.parse(localStorage.getItem("availability") || "{}");
  return all[currentUser.email] || [];
}

function saveAvailabilitySlots(slots) {
  const all = JSON.parse(localStorage.getItem("availability") || "{}");
  all[currentUser.email] = slots;
  localStorage.setItem("availability", JSON.stringify(all));
}

// ----- Render bookings -----
// Targets the <ul id="bookingsList"> inside the bookings section,
// NOT the section itself — fixes the original overwrite bug.

function renderBookings() {
  const list = document.getElementById("bookingsList");
  if (!list) return;

  const tutorBookings = getTutorBookings();

  if (tutorBookings.length === 0) {
    list.innerHTML = "<li>No bookings yet.</li>";
    return;
  }

  list.innerHTML = tutorBookings.map((b, i) => `
    <li style="margin-bottom:10px;">
      <strong>${b.student}</strong> — ${b.course} on <em>${b.date}</em>
      [<span style="color:${b.status === 'Upcoming' ? '#2563eb' : '#10b981'}">${b.status}</span>]
      <button onclick="removeBooking(${i})"
        style="margin-left:10px; padding:3px 10px; font-size:12px; background:#e74c3c;">
        Remove
      </button>
    </li>`).join("");
}

function removeBooking(index) {
  const bookings = getTutorBookings();
  bookings.splice(index, 1);
  saveTutorBookings(bookings);
  updateAll();
}

function addBooking() {
  const student = prompt("Student name:");
  if (!student || !student.trim()) return;
  const course = prompt("Course name:");
  if (!course || !course.trim()) return;
  const date = prompt("Date (e.g. 2026-06-01):");
  if (!date || !date.trim()) return;

  const bookings = getTutorBookings();
  bookings.push({ student: student.trim(), course: course.trim(), date: date.trim(), status: "Upcoming" });
  saveTutorBookings(bookings);
  updateAll();
}

// ----- Update summary cards -----

function updateBookingCount() {
  const tutorBookings = getTutorBookings();
  const totalEl     = document.getElementById("totalBookings");
  const upcomingEl  = document.getElementById("upcomingSessions");
  const pendingEl   = document.getElementById("pendingRequests");

  if (totalEl)    totalEl.textContent    = tutorBookings.length;
  if (upcomingEl) upcomingEl.textContent = tutorBookings.filter(b => b.status === "Upcoming").length;
  if (pendingEl)  pendingEl.textContent  = "0";
}

// ----- Section switching -----

function showSection(sectionId) {
  ["overview", "bookings", "availability", "earnings"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === sectionId ? "block" : "none";
  });

  // Refresh relevant section data on show
  if (sectionId === "bookings")      renderBookings();
  if (sectionId === "overview")      updateBookingCount();
  if (sectionId === "availability")  renderAvailability();
  if (sectionId === "earnings")      updateEarnings();
}

// ----- Availability -----

function renderAvailability() {
  const container = document.getElementById("availabilitySlots");
  if (!container) return;
  const slots = getAvailabilitySlots();
  container.innerHTML = slots.length
    ? slots.map((s, i) => `
        <div style="margin-bottom:8px;">
          📅 ${s.day} ${s.from} – ${s.to}
          <button onclick="removeSlot(${i})"
            style="margin-left:10px; padding:3px 10px; font-size:12px; background:#e74c3c;">
            Remove
          </button>
        </div>`).join("")
    : "<p>No availability set yet.</p>";
}

function addAvailabilitySlot() {
  const day  = prompt("Day (e.g. Monday):");
  if (!day || !day.trim()) return;
  const from = prompt("Start time (e.g. 09:00):");
  if (!from || !from.trim()) return;
  const to   = prompt("End time (e.g. 11:00):");
  if (!to || !to.trim()) return;

  const slots = getAvailabilitySlots();
  slots.push({ day: day.trim(), from: from.trim(), to: to.trim() });
  saveAvailabilitySlots(slots);
  renderAvailability();
}

function removeSlot(index) {
  const slots = getAvailabilitySlots();
  slots.splice(index, 1);
  saveAvailabilitySlots(slots);
  renderAvailability();
}

// ----- Earnings -----

function updateEarnings() {
  const tutorBookings = getTutorBookings();
  const ratePerSession = 50; // $50 per session
  const total = tutorBookings.length * ratePerSession;
  const el = document.getElementById("totalEarnings");
  if (el) el.textContent = `Total Earnings: $${total}`;
  initEarningsChart(tutorBookings);
}

// ----- Charts -----

let bookingsChartInstance = null;
let earningsChartInstance = null;

function initBookingsChart() {
  const ctx = document.getElementById("bookingsChart");
  if (!ctx) return;

  const tutorBookings = getTutorBookings();

  // Count bookings by month (last 6 months)
  const monthCounts = Array(6).fill(0);
  const now = new Date();
  tutorBookings.forEach(b => {
    const d = new Date(b.date);
    const monthsAgo = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
    if (monthsAgo >= 0 && monthsAgo < 6) monthCounts[5 - monthsAgo]++;
  });

  const labels = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return d.toLocaleString("default", { month: "short" });
  });

  if (bookingsChartInstance) bookingsChartInstance.destroy();
  bookingsChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Bookings",
        data: monthCounts,
        backgroundColor: "#2563eb"
      }]
    },
    options: { responsive: true, plugins: { legend: { display: false } } }
  });
}

function initEarningsChart(tutorBookings) {
  const ctx = document.getElementById("earningsChart");
  if (!ctx) return;

  tutorBookings = tutorBookings || getTutorBookings();
  const ratePerSession = 50;
  const now = new Date();

  const monthCounts = Array(6).fill(0);
  tutorBookings.forEach(b => {
    const d = new Date(b.date);
    const monthsAgo = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
    if (monthsAgo >= 0 && monthsAgo < 6) monthCounts[5 - monthsAgo]++;
  });

  const labels = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return d.toLocaleString("default", { month: "short" });
  });

  if (earningsChartInstance) earningsChartInstance.destroy();
  earningsChartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Earnings ($)",
        data: monthCounts.map(c => c * ratePerSession),
        borderColor: "#10b981",
        backgroundColor: "rgba(16,185,129,0.1)",
        fill: true,
        tension: 0.3
      }]
    },
    options: { responsive: true }
  });
}

// ----- Dark mode -----

function toggleDarkMode() {
  document.body.classList.toggle("dark");
}

// ----- Combined update -----

function updateAll() {
  updateBookingCount();
  renderBookings();
  initBookingsChart();
}

// ----- Init -----

updateAll();

// Expose to HTML onclick
window.showSection      = showSection;
window.toggleDarkMode   = toggleDarkMode;
window.addBooking       = addBooking;
window.removeBooking    = removeBooking;
window.addAvailabilitySlot = addAvailabilitySlot;
window.removeSlot       = removeSlot;
