// ===== auth.js — Authentication & Access Control =====

// ----- HELPERS -----

async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

function getUsers() {
  return JSON.parse(localStorage.getItem("users") || "[]");
}

function saveUsers(users) {
  localStorage.setItem("users", JSON.stringify(users));
}

function getCurrentUser() {
  return JSON.parse(localStorage.getItem("currentUser") || "null");
}

function setCurrentUser(user) {
  localStorage.setItem("currentUser", JSON.stringify(user));
}

function redirectBasedOnRole(role) {
  const rolePages = {
    student: "student-dashboard.html",
    tutor: "tutor-dashboard.html",
    mentor: "mentor-dashboard.html"
  };
  window.location.href = rolePages[role] || "index.html";
}

// ----- SIGNUP -----

async function handleSignup(event) {
  event.preventDefault();

  const firstname = document.getElementById("firstname").value.trim();
  const lastname = document.getElementById("lastname").value.trim();
  const email = document.getElementById("email").value.trim().toLowerCase();
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  const role = document.getElementById("role").value;

  if (password !== confirmPassword) {
    alert("Passwords do not match!");
    return;
  }
  if (password.length < 6) {
    alert("Password must be at least 6 characters long!");
    return;
  }
  if (!role) {
    alert("Please select a role!");
    return;
  }

  const users = getUsers();
  if (users.some(u => u.email === email)) {
    alert("An account with this email already exists!");
    return;
  }

  const hashedPassword = await hashPassword(password);

  const user = {
    id: Date.now().toString(),
    firstname,
    lastname,
    fullName: `${firstname} ${lastname}`,
    email,
    role,
    createdAt: new Date().toISOString()
  };

  users.push({ ...user, password: hashedPassword });
  saveUsers(users);
  setCurrentUser(user);

  alert(`Welcome ${firstname}! Account created successfully as ${role}.`);

  const modal = document.getElementById("signupModal");
  if (modal) modal.style.display = "none";

  const signupForm = document.getElementById("signupForm");
  if (signupForm) signupForm.reset();

  redirectBasedOnRole(role);
}

// ----- LOGIN -----

async function handleLogin(event) {
  event.preventDefault();

  // Support both modal (loginEmail/loginPassword) and standalone login page (email/password)
  const emailEl = document.getElementById("loginEmail") || document.getElementById("email");
  const passwordEl = document.getElementById("loginPassword") || document.getElementById("password");

  if (!emailEl || !passwordEl) {
    alert("Login form elements not found.");
    return;
  }

  const email = emailEl.value.trim().toLowerCase();
  const password = passwordEl.value;
  const hashedPassword = await hashPassword(password);

  const users = getUsers();
  const user = users.find(u => u.email === email && u.password === hashedPassword);

  if (!user) {
    alert("Invalid email or password!");
    return;
  }

  // Store session without password
  const { password: _pw, ...userWithoutPassword } = user;
  setCurrentUser(userWithoutPassword);

  alert(`Welcome back, ${user.firstname}!`);

  const modal = document.getElementById("loginModal");
  if (modal) modal.style.display = "none";

  const loginForm = document.getElementById("loginForm");
  if (loginForm) loginForm.reset();

  redirectBasedOnRole(user.role);
}

// ----- LOGOUT -----

function logout() {
  localStorage.removeItem("currentUser");
  window.location.href = "index.html";
}

// ----- ACCESS CONTROL -----

document.addEventListener("DOMContentLoaded", () => {
  const path = window.location.pathname;
  const currentUser = getCurrentUser();

  const dashboardPages = [
    "student-dashboard.html",
    "tutor-dashboard.html",
    "mentor-dashboard.html"
  ];

  const authPages = ["login.html", "index.html"];
  const isAuthPage = authPages.some(p => path.endsWith(p)) || path.endsWith("/");

  // If already logged in and on an auth page, redirect to dashboard
  if (currentUser && isAuthPage) {
    redirectBasedOnRole(currentUser.role);
    return;
  }

  // If not logged in and on a protected dashboard, redirect to home
  if (!currentUser && dashboardPages.some(p => path.endsWith(p))) {
    alert("Please log in first!");
    window.location.href = "index.html";
    return;
  }

  // Role enforcement on dashboard pages
  if (currentUser) {
    if (path.endsWith("student-dashboard.html") && currentUser.role !== "student") {
      alert("Access denied. Redirecting to your dashboard.");
      redirectBasedOnRole(currentUser.role);
      return;
    }
    if (path.endsWith("tutor-dashboard.html") && currentUser.role !== "tutor") {
      alert("Access denied. Redirecting to your dashboard.");
      redirectBasedOnRole(currentUser.role);
      return;
    }
    if (path.endsWith("mentor-dashboard.html") && currentUser.role !== "mentor") {
      alert("Access denied. Redirecting to your dashboard.");
      redirectBasedOnRole(currentUser.role);
      return;
    }
  }
});
