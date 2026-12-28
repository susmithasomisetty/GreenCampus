"use strict";

/* =====================================
   GREEN CAMPUS APPLICATION
===================================== */

const USERS_KEY = "greenCampusUsers";
const ISSUES_KEY = "greenCampusIssues";
const SESSION_KEY = "greenCampusCurrentUser";

let users = readStorage(USERS_KEY);
let issues = readStorage(ISSUES_KEY);
let currentUser = sessionStorage.getItem(SESSION_KEY) || "";
let authMode = "login";


/* SAFE STORAGE */

function readStorage(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveStorage() {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    localStorage.setItem(ISSUES_KEY, JSON.stringify(issues));
}


/* PAGE NAVIGATION */

const pageNames = [
    "loginPage",
    "dashboardPage",
    "reportPage",
    "issuesPage",
    "tipsPage"
];

function hideAllPages() {
    pageNames.forEach(id => {
        document.getElementById(id).classList.add("hidden");
    });
}

function navigate(page) {

    if (!currentUser || !users.some(u => u.email === currentUser)) {
        logout();
        return;
    }

    hideAllPages();

    const selectedPage = document.getElementById(page + "Page");

    if (!selectedPage) {
        return;
    }

    selectedPage.classList.remove("hidden");

    if (page === "dashboard") {
        updateDashboard();
    }

    if (page === "issues") {
        displayIssues();
    }

    if (page === "report") {
        document.getElementById("reportMessage").textContent = "";
    }
}


/* LOGIN AND REGISTER */

function switchAuth(mode) {

    authMode = mode;

    document.getElementById("authHeading").textContent =
        mode === "login"
            ? "Login to Your Account"
            : "Create Your Account";

    document.getElementById("authButton").textContent =
        mode === "login" ? "Login" : "Register";

    const nameGroup = document.getElementById("nameGroup");
    const nameInput = document.getElementById("fullName");

    nameGroup.classList.toggle("hidden", mode === "login");
    nameInput.required = mode === "register";

    document.getElementById("authMessage").textContent = "";
}

document.getElementById("authForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const name = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;
    const message = document.getElementById("authMessage");

    if (password.length < 6) {
        message.textContent = "Password must have at least 6 characters.";
        return;
    }

    if (authMode === "register") {

        if (!name) {
            message.textContent = "Please enter your full name.";
            return;
        }

        if (users.some(user => user.email === email)) {
            message.textContent = "Email already registered. Please login.";
            return;
        }

        // Demo-only registration.
        // Real applications must use a secure backend.
        users.push({
            name: name,
            email: email,
            password: password
        });

        saveStorage();

        this.reset();
        switchAuth("login");

        document.getElementById("email").value = email;

        message.textContent =
            "Registration successful! Please login.";

        return;
    }

    const user = users.find(u =>
        u.email === email && u.password === password
    );

    if (!user) {
        message.textContent =
            "Invalid email or password. Please register first.";
        return;
    }

    currentUser = user.email;
    sessionStorage.setItem(SESSION_KEY, currentUser);

    this.reset();

    document.getElementById("navigation").classList.remove("hidden");

    navigate("dashboard");
});


/* DASHBOARD */

function updateDashboard() {

    const total = issues.length;

    const pending = issues.filter(
        issue => issue.status === "Pending"
    ).length;

    const resolved = issues.filter(
        issue => issue.status === "Resolved"
    ).length;

    document.getElementById("totalIssues").textContent = total;
    document.getElementById("pendingIssues").textContent = pending;
    document.getElementById("resolvedIssues").textContent = resolved;
}


/* SUBMIT REPORT FORM */

document.getElementById("issueForm").addEventListener("submit", function(event) {

    event.preventDefault();

    if (!currentUser) {
        alert("Please login before submitting a report.");
        return;
    }

    const user = users.find(u => u.email === currentUser);

    const category = document.getElementById("category").value;
    const location = document.getElementById("location").value.trim();
    const description = document.getElementById("description").value.trim();

    if (!category || !location || !description) {
        document.getElementById("reportMessage").textContent =
            "Please fill in all required fields.";
        return;
    }

    const newIssue = {
        id: Date.now(),
        name: user ? user.name : "Student",
        email: currentUser,
        category: category,
        location: location,
        description: description,
        status: "Pending",
        date: new Date().toLocaleDateString()
    };

    issues.push(newIssue);
    saveStorage();

    this.reset();

    document.getElementById("reportMessage").textContent =
        "Success! Your issue has been submitted.";

    updateDashboard();
});


/* DISPLAY ISSUES */

function displayIssues() {

    const category = document.getElementById("categoryFilter").value;
    const status = document.getElementById("statusFilter").value;
    const search = document.getElementById("searchLocation")
        .value.trim().toLowerCase();

    const issueList = document.getElementById("issueList");

    const filtered = issues.filter(issue => {

        const matchesCategory =
            !category || issue.category === category;

        const matchesStatus =
            !status || issue.status === status;

        const matchesLocation =
            !search || issue.location.toLowerCase().includes(search);

        return matchesCategory && matchesStatus && matchesLocation;
    });

    issueList.innerHTML = "";

    if (filtered.length === 0) {
        issueList.textContent = "No matching issues found.";
        return;
    }

    filtered.forEach(issue => {

        const card = document.createElement("div");
        card.className = "issue-card";

        const heading = document.createElement("h3");
        heading.textContent = issue.category;

        const reporter = document.createElement("p");
        reporter.textContent = "Reported By: " + issue.name;

        const location = document.createElement("p");
        location.textContent = "Location: " + issue.location;

        const description = document.createElement("p");
        description.textContent = "Description: " + issue.description;

        const date = document.createElement("p");
        date.textContent = "Date: " + issue.date;

        const statusText = document.createElement("p");
        statusText.textContent = "Status: " + issue.status;
        statusText.className =
            issue.status === "Resolved" ? "resolved" : "pending";

        card.append(
            heading,
            reporter,
            location,
            description,
            date,
            statusText
        );

        // Only the person who reported the issue
        // can mark their own issue resolved in this demo.
        if (
            issue.status === "Pending" &&
            issue.email === currentUser
        ) {
            const resolveButton = document.createElement("button");

            resolveButton.textContent = "Mark as Resolved";

            resolveButton.addEventListener("click", () => {
                resolveIssue(issue.id);
            });

            card.appendChild(resolveButton);
        }

        issueList.appendChild(card);
    });
}


/* SEARCH AND FILTERS */

document.getElementById("categoryFilter")
    .addEventListener("change", displayIssues);

document.getElementById("statusFilter")
    .addEventListener("change", displayIssues);

document.getElementById("searchLocation")
    .addEventListener("input", displayIssues);


/* RESOLVE ISSUE */

function resolveIssue(id) {

    const issue = issues.find(item => item.id === id);

    if (!issue || issue.email !== currentUser) {
        return;
    }

    issue.status = "Resolved";

    saveStorage();

    displayIssues();
    updateDashboard();
}


/* LOGOUT */

function logout() {

    sessionStorage.removeItem(SESSION_KEY);

    currentUser = "";

    document.getElementById("navigation").classList.add("hidden");

    hideAllPages();

    document.getElementById("loginPage").classList.remove("hidden");

    document.getElementById("authForm").reset();

    switchAuth("login");
}


/* INITIAL WEBSITE LOAD */

function initializeApp() {

    hideAllPages();

    const validUser = users.some(user => user.email === currentUser);

    if (currentUser && validUser) {

        document.getElementById("navigation").classList.remove("hidden");

        navigate("dashboard");

    } else {

        currentUser = "";

        sessionStorage.removeItem(SESSION_KEY);

        document.getElementById("navigation").classList.add("hidden");

        document.getElementById("loginPage").classList.remove("hidden");

        switchAuth("login");
    }
}

initializeApp();
