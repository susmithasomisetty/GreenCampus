
let reports = [];

try {
  reports = JSON.parse(localStorage.getItem("greenCampusReports") || "[]");
  if (!Array.isArray(reports)) reports = [];
} catch {
  reports = [];
}

function saveReports() {
  localStorage.setItem("greenCampusReports", JSON.stringify(reports));
}

function showSection(sectionId) {
  document.querySelectorAll(".section").forEach(section => {
    section.hidden = true;
  });

  document.getElementById(sectionId).hidden = false;

  if (sectionId === "dashboard") updateDashboard();
  if (sectionId === "reports") displayReports();
}

document.getElementById("reportForm").addEventListener("submit", function(event) {
  event.preventDefault();

  const report = {
    id: Date.now(),
    title: document.getElementById("issueTitle").value.trim(),
    category: document.getElementById("issueCategory").value,
    location: document.getElementById("issueLocation").value.trim(),
    description: document.getElementById("issueDescription").value.trim(),
    status: "Pending",
    date: new Date().toLocaleString()
  };

  if (!report.title || !report.category || !report.location || !report.description) {
    document.getElementById("successMessage").textContent =
      "Please complete all fields.";
    return;
  }

  reports.push(report);
  saveReports();

  document.getElementById("successMessage").textContent =
    "✅ Report submitted and saved successfully!";

  this.reset();
  updateDashboard();
});

function updateDashboard() {
  document.getElementById("totalCount").textContent = reports.length;

  document.getElementById("pendingCount").textContent =
    reports.filter(r => r.status === "Pending").length;

  document.getElementById("progressCount").textContent =
    reports.filter(r => r.status === "In Progress").length;

  document.getElementById("resolvedCount").textContent =
    reports.filter(r => r.status === "Resolved").length;
}

function displayReports() {
  const list = document.getElementById("reportList");
  const search = document.getElementById("searchInput").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const status = document.getElementById("statusFilter").value;

  list.innerHTML = "";

  const filteredReports = reports.filter(report => {
    const matchesSearch =
      report.title.toLowerCase().includes(search) ||
      report.location.toLowerCase().includes(search);

    return matchesSearch &&
      (!category || report.category === category) &&
      (!status || report.status === status);
  });

  if (filteredReports.length === 0) {
    list.textContent = "No reports found.";
    return;
  }

  filteredReports.slice().reverse().forEach(report => {
    const card = document.createElement("div");
    card.className = "report-card";

    const title = document.createElement("h3");
    title.textContent = report.title;

    const categoryText = document.createElement("p");
    categoryText.textContent = "Category: " + report.category;

    const locationText = document.createElement("p");
    locationText.textContent = "Location: " + report.location;

    const description = document.createElement("p");
    description.textContent = report.description;

    const date = document.createElement("small");
    date.textContent = "Reported on: " + report.date;

    const statusText = document.createElement("p");
    statusText.className = "status";
    statusText.textContent = "Status: " + report.status;

    const statusSelect = document.createElement("select");

    ["Pending", "In Progress", "Resolved"].forEach(value => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      option.selected = value === report.status;
      statusSelect.appendChild(option);
    });

    statusSelect.addEventListener("change", () => {
      const index = reports.findIndex(r => r.id === report.id);

      if (index !== -1) {
        reports[index].status = statusSelect.value;
        saveReports();
        updateDashboard();
        displayReports();
      }
    });

    card.append(
      title,
      categoryText,
      locationText,
      description,
      date,
      statusText,
      statusSelect
    );

    list.appendChild(card);
  });
}

document.getElementById("searchInput").addEventListener("input", displayReports);
document.getElementById("categoryFilter").addEventListener("change", displayReports);
document.getElementById("statusFilter").addEventListener("change", displayReports);

updateDashboard();
showSection("dashboard");
