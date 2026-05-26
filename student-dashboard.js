// ===== student-dashboard.js =====

// ----- Auth guard -----
const currentUser = getCurrentUser();
if (!currentUser || currentUser.role !== "student") {
  alert("Access denied. Please log in as a student.");
  window.location.href = "index.html";
}

// ----- Welcome message -----
document.getElementById("welcomeMessage").textContent =
  `Welcome, ${currentUser.firstname} ${currentUser.lastname}! 👋`;

// ----- Storage helpers -----
function getStudentData() {
  const all = JSON.parse(localStorage.getItem("studentData") || "{}");
  return all[currentUser.email] || { courses: [], messages: [] };
}

function saveStudentData(data) {
  const all = JSON.parse(localStorage.getItem("studentData") || "{}");
  all[currentUser.email] = data;
  localStorage.setItem("studentData", JSON.stringify(all));
}

// ----- Render -----
function renderAll() {
  const data = getStudentData();

  // Summary cards
  document.getElementById("totalCoursesCount").textContent   = data.courses.length;
  document.getElementById("totalBookingsCount").textContent  = data.courses.length;
  document.getElementById("unreadMessagesCount").textContent =
    data.messages.filter(m => !m.read).length;

  // Courses list
  const coursesList = document.getElementById("coursesList");
  coursesList.innerHTML = data.courses.length
    ? data.courses.map((c, i) => `
        <li style="margin-bottom:8px;">
          ${c.name}
          <button onclick="removeCourse(${i})"
            style="margin-left:10px; padding:3px 10px; font-size:12px; background:#e74c3c;">
            Remove
          </button>
        </li>`).join("")
    : "<li>No courses enrolled yet.</li>";

  // Messages list
  const messagesList = document.getElementById("messagesList");
  messagesList.innerHTML = data.messages.length
    ? data.messages.map((m, i) => `
        <li style="margin-bottom:8px; ${!m.read ? "font-weight:bold;" : ""}">
          To: ${m.to} — "${m.text}"
          ${!m.read
            ? `<button onclick="markRead(${i})"
                style="margin-left:8px; padding:3px 10px; font-size:12px;">Mark read</button>`
            : ""}
        </li>`).join("")
    : "<li>No messages yet.</li>";
}

// ----- Actions -----
function enrollCourse() {
  const name = prompt("Enter course name to enroll:");
  if (!name || !name.trim()) return;
  const data = getStudentData();
  data.courses.push({ name: name.trim(), enrolledAt: new Date().toISOString() });
  saveStudentData(data);
  renderAll();
}

function removeCourse(index) {
  if (!confirm("Remove this course?")) return;
  const data = getStudentData();
  data.courses.splice(index, 1);
  saveStudentData(data);
  renderAll();
}

function sendMessage() {
  const to = prompt("Send to (name/email):");
  if (!to || !to.trim()) return;
  const text = prompt("Message:");
  if (!text || !text.trim()) return;
  const data = getStudentData();
  data.messages.push({
    to: to.trim(),
    text: text.trim(),
    read: false,
    date: new Date().toISOString()
  });
  saveStudentData(data);
  renderAll();
}

function markRead(index) {
  const data = getStudentData();
  data.messages[index].read = true;
  saveStudentData(data);
  renderAll();
}

// ----- Section switching -----
function showSection(sectionId) {
  ["home", "courses", "messages"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === sectionId ? "block" : "none";
  });

  // Auto mark-read when opening messages
  if (sectionId === "messages") {
    const data = getStudentData();
    data.messages.forEach(m => (m.read = true));
    saveStudentData(data);
    renderAll();
  }
}

// ----- Dark mode -----
function toggleDarkMode() {
  document.body.classList.toggle("dark");
}

// Expose to HTML onclick attributes
window.showSection    = showSection;
window.toggleDarkMode = toggleDarkMode;
window.enrollCourse   = enrollCourse;
window.removeCourse   = removeCourse;
window.sendMessage    = sendMessage;
window.markRead       = markRead;

// ----- Init -----
renderAll();
