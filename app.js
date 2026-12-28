
const USERS_KEY = "greenCampusUsers";
const REPORTS_KEY = "greenCampusReports";
const SESSION_KEY = "greenCampusSession";

let users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
let reports = JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]");
let currentUser = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");

function saveUsers() {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function saveReports() {
  localStorage.setItem(REPORTS_KEY, JSON.stringify(reports));
}

function switchAuth(type) {
  document.getElementById("loginForm").hidden = type !== "login";
  document.getElementById("registerForm").hidden = type !== "register";
  document.getElementById("authMessage").textContent = "";
}

// REGISTRATION

document.getElementById("registerForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const password = document.getElementById("regPassword").value;

  if (password.length < 6) {
    showMessage("authMessage", "Password must contain at least 6 characters.");
    return;
  }

  if (users.some(u => u.email === email)) {
    showMessage("authMessage", "This email is already registered.");
    return;
  }

  users.push({
    id: Date.now(),
    name,
    email,
    password,
    role: "student"
  });

  saveUsers();

  this.reset();
  switchAuth("login");
  showMessage("authMessage", "Registration successful! Please login.");
});

// LOGIN

document.getElementById("loginForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  const admin = {
    name: "Administrator",
    email: "admin@greencampus.local",
    password: "Admin@12345",
    role: "admin"
  };

  const user = email === admin.email && password === admin.password
    ? admin
    : users.find(u => u.email === email && u.password === password);

  if (!user) {
    showMessage("authMessage", "Invalid email or password.");
    return;
  }

  currentUser = {
    id: user.id || "admin",
    name: user.name,
    email: user.email,
    role: user.role
  };

  localStorage.setItem(SESSION_KEY, JSON.stringify(currentUser));

  this.reset();
  enterApp();
});

function showMessage(id, message) {
  document.getElementById(id).textContent = message;
}

// PAGE NAVIGATION

function showPage(page) {
  if (!currentUser) return;

  document.querySelectorAll(".page").forEach(section => {
    section.hidden = true;
  });

  const pages = {
    dashboard: "dashboardPage",
    report: "reportPage",
    issues: "issuesPage",
    tips: "tipsPage"
  };

  if (page === "report" && currentUser.role !== "student") {
    // Admins can also report issues.
  }

  document.getElementById(pages[page]).hidden = false;

  if (page === "dashboard") updateDashboard();
  if (page === "issues") displayIssues();
}

function enterApp() {
  document.getElementById("navigation").hidden = false;
  document.getElementById("authPage").hidden = true;
  document.getElementById("welcomeText").textContent =
    "Hello, " + currentUser.name + "!";

  showPage("dashboard");
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  currentUser = null;

  document.getElementById("navigation").hidden = true;
  document.querySelectorAll(".page").forEach(section => {
    section.hidden = true;
  });

  document.getElementById("authPage").hidden = false;
  switchAuth("login");
}

// ISSUE REPORTING

document.getElementById("issueForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const report = {
    id: Date.now(),
    title: document.getElementById("issueTitle").value.trim(),
    category: document.getElementById("issueCategory").value,
    location: document.getElementById("issueLocation").value.trim(),
    description: document.getElementById("issueDescription").value.trim(),
    status: "Pending",
    reportedBy: currentUser.name,
    date: new Date().toLocaleString()
  };

  reports.push(report);
  saveReports();

  this.reset();

  showMessage("reportMessage", "✅ Report submitted successfully!");
  updateDashboard();
});

// DASHBOARD

function updateDashboard() {
  document.getElementById("totalCount").textContent = reports.length;

  document.getElementById("pendingCount").textContent =
    reports.filter(r => r.status === "Pending").length;

  document.getElementById("progressCount").textContent =
    reports.filter(r => r.status === "In Progress").length;

  document.getElementById("resolvedCount").textContent =
    reports.filter(r => r.status === "Resolved").length;

  displayAnalytics();
}

function displayAnalytics() {
  const container = document.getElementById("categoryAnalytics");
  container.innerHTML = "";

  const categories = [
    "Water",
    "Electricity",
    "Waste Management",
    "Green Spaces",
    "Other"
  ];

  categories.forEach(category => {
    const count = reports.filter(r => r.category === category).length;
    const percent = reports.length
      ? (count / reports.length) * 100
      : 0;

    const row = document.createElement("div");
    row.className = "analytics-row";

    const label = document.createElement("p");
    label.textContent = category + ": " + count;

    const bar = document.createElement("div");
    bar.className = "analytics-bar";

    const fill = document.createElement("div");
    fill.className = "analytics-fill";
    fill.style.width = percent + "%";

    bar.appendChild(fill);
    row.append(label, bar);
    container.appendChild(row);
  });
}

// SEARCH AND ISSUE MANAGEMENT

function displayIssues() {
  const list = document.getElementById("issuesList");
  list.innerHTML = "";

  const search = document.getElementById("searchLocation").value.toLowerCase();
  const category = document.getElementById("filterCategory").value;
  const status = document.getElementById("filterStatus").value;

  const filtered = reports.filter(r => {
    const matchesSearch =
      r.title.toLowerCase().includes(search) ||
      r.location.toLowerCase().includes(search);

    return matchesSearch &&
      (!category || r.category === category) &&
      (!status || r.status === status);
  });

  if (!filtered.length) {
    list.textContent = "No reports found.";
    return;
  }

  filtered.slice().reverse().forEach(report => {
    const card = document.createElement("div");
    card.className = "issue-card";

    const title = document.createElement("h3");
    title.textContent = report.title;

    const details = document.createElement("p");
    details.textContent = "Category: " + report.category;

    const location = document.createElement("p");
    location.textContent = "Location: " + report.location;

    const description = document.createElement("p");
    description.textContent = report.description;

    const reporter = document.createElement("p");
    reporter.textContent = "Reported by: " + report.reportedBy;

    const date = document.createElement("small");
    date.textContent = "Date: " + report.date;

    const status = document.createElement("p");
    status.className = "status";
    status.textContent = "Status: " + report.status;

    card.append(title, details, location, description, reporter, date, status);

    // Only admin can change issue status.
    if (currentUser.role === "admin") {
      const select = document.createElement("select");

      ["Pending", "In Progress", "Resolved"].forEach(value => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = value;
        option.selected = report.status === value;
        select.appendChild(option);
      });

      select.addEventListener("change", () => {
        const index = reports.findIndex(r => r.id === report.id);
        if (index !== -1) {
          reports[index].status = select.value;
          saveReports();
          updateDashboard();
          displayIssues();
        }
      });

      card.appendChild(select);
    }

    list.appendChild(card);
  });
}

// LIVE FILTERS

document.getElementById("searchLocation").addEventListener("input", displayIssues);
document.getElementById("filterCategory").addEventListener("change", displayIssues);
document.getElementById("filterStatus").addEventListener("change", displayIssues);

// INITIAL LOAD

if (currentUser) {
  enterApp();
} else {
  document.getElementById("authPage").hidden = false;
  document.getElementById("navigation").hidden = true;
  switchAuth("login");
}
