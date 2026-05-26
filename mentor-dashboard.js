// ===== mentor-dashboard.js =====

// ----- Auth guard -----
const currentUser = getCurrentUser();
if (!currentUser || currentUser.role !== "mentor") {
  alert("Please log in as a mentor!");
  window.location.href = "index.html";
}

// ----- Welcome message -----
document.getElementById("welcomeMessage").textContent =
  `Welcome, ${currentUser.firstname} ${currentUser.lastname}! 👋`;

// ----- Storage helpers -----
function getMentorData() {
  const all = JSON.parse(localStorage.getItem("mentorData") || "{}");
  return all[currentUser.email] || { requests: [], sessions: [], mentees: [] };
}

function saveMentorData(data) {
  const all = JSON.parse(localStorage.getItem("mentorData") || "{}");
  all[currentUser.email] = data;
  localStorage.setItem("mentorData", JSON.stringify(all));
}

// ----- Section switching -----
function showSection(sectionId) {
  ["overview", "requests", "sessions", "progress"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = id === sectionId ? "block" : "none";
  });
  renderAll();
}

// ----- Render -----
function renderAll() {
  const data = getMentorData();

  // Dynamic stats
  const pending = data.requests.filter(r => r.status === "Pending").length;
  document.getElementById("statPending").textContent  = pending;
  document.getElementById("statSessions").textContent = data.sessions.length;
  document.getElementById("statMentees").textContent  = data.mentees.length;

  // Requests list
  const reqList = document.getElementById("requestsList");
  reqList.innerHTML = data.requests.length
    ? data.requests.map((r, i) => `
        <li style="margin-bottom:10px;">
          <strong>${r.student}</strong> — "${r.goal}"
          [<span style="color:${r.status === "Pending" ? "#f59e0b" : "#10b981"}">${r.status}</span>]
          ${r.status === "Pending"
            ? `<button onclick="acceptRequest(${i})"
                style="margin-left:8px; padding:3px 10px; font-size:12px;">Accept</button>
               <button onclick="declineRequest(${i})"
                style="margin-left:4px; padding:3px 10px; font-size:12px; background:#e74c3c;">Decline</button>`
            : ""}
        </li>`).join("")
    : "<li>No requests yet.</li>";

  // Sessions list
  const sesList = document.getElementById("sessionsList");
  sesList.innerHTML = data.sessions.length
    ? data.sessions.map((s, i) => `
        <li style="margin-bottom:10px;">
          📅 ${s.date} at ${s.time} with <strong>${s.mentee}</strong>
          <button onclick="removeSession(${i})"
            style="margin-left:10px; padding:3px 10px; font-size:12px; background:#e74c3c;">Remove</button>
        </li>`).join("")
    : "<li>No sessions scheduled yet.</li>";

  // Progress / mentees list
  const proList = document.getElementById("progressList");
  proList.innerHTML = data.mentees.length
    ? data.mentees.map((m, i) => `
        <li style="margin-bottom:10px;">
          <strong>${m.name}</strong>: ${m.note}
          <button onclick="removeMentee(${i})"
            style="margin-left:10px; padding:3px 10px; font-size:12px; background:#e74c3c;">Remove</button>
        </li>`).join("")
    : "<li>No mentee progress notes yet.</li>";
}

// ----- Actions -----
function addRequest() {
  const student = prompt("Student name:");
  if (!student || !student.trim()) return;
  const goal = prompt("Mentorship goal:");
  if (!goal || !goal.trim()) return;
  const data = getMentorData();
  data.requests.push({ student: student.trim(), goal: goal.trim(), status: "Pending" });
  saveMentorData(data);
  renderAll();
}

function acceptRequest(index) {
  const data = getMentorData();
  data.requests[index].status = "Accepted";
  const name = data.requests[index].student;
  if (!data.mentees.some(m => m.name === name)) {
    data.mentees.push({ name, note: "Newly accepted mentee." });
  }
  saveMentorData(data);
  renderAll();
}

function declineRequest(index) {
  const data = getMentorData();
  data.requests[index].status = "Declined";
  saveMentorData(data);
  renderAll();
}

function addSession() {
  const mentee = prompt("Mentee name:");
  if (!mentee || !mentee.trim()) return;
  const date = prompt("Date (e.g. 2026-06-01):");
  if (!date || !date.trim()) return;
  const time = prompt("Time (e.g. 10:00 AM):");
  if (!time || !time.trim()) return;
  const data = getMentorData();
  data.sessions.push({ mentee: mentee.trim(), date: date.trim(), time: time.trim() });
  saveMentorData(data);
  renderAll();
}

function removeSession(index) {
  if (!confirm("Remove this session?")) return;
  const data = getMentorData();
  data.sessions.splice(index, 1);
  saveMentorData(data);
  renderAll();
}

function addProgressNote() {
  const name = prompt("Mentee name:");
  if (!name || !name.trim()) return;
  const note = prompt("Progress note:");
  if (!note || !note.trim()) return;
  const data = getMentorData();
  const existing = data.mentees.find(m => m.name === name.trim());
  if (existing) {
    existing.note = note.trim();
  } else {
    data.mentees.push({ name: name.trim(), note: note.trim() });
  }
  saveMentorData(data);
  renderAll();
}

function removeMentee(index) {
  if (!confirm("Remove this mentee?")) return;
  const data = getMentorData();
  data.mentees.splice(index, 1);
  saveMentorData(data);
  renderAll();
}

// ----- Dark mode -----
function toggleDarkMode() {
  document.body.classList.toggle("dark");
}

// Expose to HTML onclick attributes
window.showSection      = showSection;
window.toggleDarkMode   = toggleDarkMode;
window.addRequest       = addRequest;
window.acceptRequest    = acceptRequest;
window.declineRequest   = declineRequest;
window.addSession       = addSession;
window.removeSession    = removeSession;
window.addProgressNote  = addProgressNote;
window.removeMentee     = removeMentee;

// ----- Init -----
renderAll();
