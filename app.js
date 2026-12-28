
let currentUser = null;

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
}

function showAuth(type) {
  document.getElementById("loginForm").hidden = type !== "login";
  document.getElementById("registerForm").hidden = type !== "register";
  document.getElementById("authMessage").textContent = "";
}

function showPage(page) {
  const pages = {
    auth: "authPage",
    home: "homePage",
    report: "reportPage",
    issues: "issuesPage",
    admin: "adminPage",
    tips: "tipsPage"
  };

  Object.values(pages).forEach(id => {
    document.getElementById(id).hidden = true;
  });

  if (pages[page]) {
    document.getElementById(pages[page]).hidden = false;
  }

  if (page === "home") loadStats();
  if (page === "issues") loadIssues();
  if (page === "admin") loadAdmin();
}

document.getElementById("loginForm").addEventListener("submit", async e => {
  e.preventDefault();

  try {
    const data = await api("/api/login", {
      method: "POST",
      body: JSON.stringify({
        email: document.getElementById("loginEmail").value,
        password: document.getElementById("loginPassword").value
      })
    });

    currentUser = data.user;
    enterApp();
  } catch (error) {
    document.getElementById("authMessage").textContent = error.message;
  }
});

document.getElementById("registerForm").addEventListener("submit", async e => {
  e.preventDefault();

  try {
    await api("/api/register", {
      method: "POST",
      body: JSON.stringify({
        name: document.getElementById("regName").value,
        email: document.getElementById("regEmail").value,
        password: document.getElementById("regPassword").value
      })
    });

    document.getElementById("authMessage").textContent =
      "Registration successful! Please log in.";
    showAuth("login");
  } catch (error) {
    document.getElementById("authMessage").textContent = error.message;
  }
});

function enterApp() {
  showPage("home");
  document.getElementById("adminPage").hidden = currentUser.role !== "admin";
}

async function logout() {
  try {
    await api("/api/logout", { method: "POST" });
    currentUser = null;
    showPage("auth");
    showAuth("login");
  } catch (error) {
    alert(error.message);
  }
}

document.getElementById("issueForm").addEventListener("submit", async e => {
  e.preventDefault();

  try {
    await api("/api/issues", {
      method: "POST",
      body: JSON.stringify({
        title: document.getElementById("issueTitle").value,
        category: document.getElementById("issueCategory").value,
        location: document.getElementById("issueLocation").value,
        description: document.getElementById("issueDescription").value
      })
    });

    document.getElementById("reportMessage").textContent =
      "Your issue has been reported successfully!";
    e.target.reset();
    loadStats();
  } catch (error) {
    document.getElementById("reportMessage").textContent = error.message;
  }
});

async function loadStats() {
  try {
    const issues = await api("/api/issues");

    document.getElementById("totalCount").textContent = issues.length;
    document.getElementById("pendingCount").textContent =
      issues.filter(x => x.status === "Pending").length;
    document.getElementById("progressCount").textContent =
      issues.filter(x => x.status === "In Progress").length;
    document.getElementById("resolvedCount").textContent =
      issues.filter(x => x.status === "Resolved").length;
  } catch (error) {
    console.error(error);
  }
}

async function loadIssues() {
  const category = document.getElementById("filterCategory").value;
  const status = document.getElementById("filterStatus").value;
  const location = document.getElementById("filterLocation").value;

  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (status) params.set("status", status);
  if (location) params.set("location", location);

  try {
    const issues = await api("/api/issues?" + params.toString());
    const list = document.getElementById("issuesList");
    list.innerHTML = "";

    if (!issues.length) {
      list.textContent = "No issues found.";
      return;
    }

    issues.forEach(issue => {
      const card = document.createElement("div");
      card.className = "issue-card";

      const title = document.createElement("h3");
      title.textContent = issue.title;

      const details = document.createElement("p");
      details.textContent =
        `${issue.category} | ${issue.location}`;

      const description = document.createElement("p");
      description.textContent = issue.description;

      const statusText = document.createElement("span");
      statusText.className = "status";
      statusText.textContent = issue.status;

      card.append(title, details, description, statusText);

      if (currentUser && currentUser.role === "admin") {
        const select = document.createElement("select");

        ["Pending", "In Progress", "Resolved"].forEach(status => {
          const option = document.createElement("option");
          option.value = status;
          option.textContent = status;
          option.selected = issue.status === status;
          select.appendChild(option);
        });

        select.addEventListener("change", async () => {
          try {
            await api(`/api/issues/${issue.id}/status`, {
              method: "PATCH",
              body: JSON.stringify({ status: select.value })
            });
            loadIssues();
            loadStats();
          } catch (error) {
            alert(error.message);
          }
        });

        card.appendChild(select);
      }

      list.appendChild(card);
    });
  } catch (error) {
    document.getElementById("issuesList").textContent = error.message;
  }
}

async function loadAdmin() {
  if (!currentUser || currentUser.role !== "admin") return;

  try {
    const data = await api("/api/analytics");

    document.getElementById("adminStats").textContent =
      `Total: ${data.total} | Pending: ${data.pending} | Resolved: ${data.resolved}`;

    const categoryStats = document.getElementById("categoryStats");
    categoryStats.innerHTML = "<h3>Category-wise Reports</h3>";

    Object.entries(data.categories).forEach(([name, count]) => {
      const p = document.createElement("p");
      p.textContent = `${name}: ${count}`;
      categoryStats.appendChild(p);
    });
  } catch (error) {
    document.getElementById("adminStats").textContent = error.message;
  }
}

async function checkSession() {
  try {
    const data = await api("/api/me");
    currentUser = data.user;
    enterApp();
  } catch {
    showPage("auth");
    showAuth("login");
  }
}

checkSession();

