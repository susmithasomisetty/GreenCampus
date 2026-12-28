const CATEGORIES = ["Water", "Electricity", "Waste", "Green space", "Other"];
const STATUSES = ["Pending", "In Progress", "Resolved"];
const ICONS = { "Water": "💧", "Electricity": "⚡", "Waste": "🗑️", "Green space": "🌳", "Other": "🌍" };
const STATUS_ICONS = { "Total complaints": "📋", "Pending": "⏳", "In Progress": "🔧", "Resolved": "✅" };
const $ = id => document.getElementById(id);

// ---- Temporary storage (browser only). Replace with API calls later. ----
const load = (key, fallback) => JSON.parse(localStorage.getItem(key)) ?? fallback;
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));

let users = load("gc_users", [{ name: "Admin", email: "admin@campus.edu", password: "admin123", role: "admin" }]);
let issues = load("gc_issues", []);
let currentUser = load("gc_session", null);
let registering = false;

// Stops user input being run as HTML
const esc = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const options = (list, selected) => list.map(v => `<option ${v === selected ? "selected" : ""}>${v}</option>`).join("");

$("category").innerHTML = `<option value="">Choose category</option>` + options(CATEGORIES);
$("fCategory").innerHTML = `<option value="">All categories</option>` + options(CATEGORIES);
$("fStatus").innerHTML = `<option value="">All statuses</option>` + options(STATUSES);

// ---- Login and registration ----
$("toggleAuth").onclick = () => {
  registering = !registering;
  $("name").hidden = !registering;
  $("name").required = registering;
  $("authTitle").textContent = $("authBtn").textContent = registering ? "Register" : "Log in";
  $("toggleAuth").textContent = registering ? "Have an account? Log in" : "New student? Register";
  $("authMsg").textContent = "";
};

$("authForm").onsubmit = e => {
  e.preventDefault();
  const email = $("email").value.trim().toLowerCase();
  const password = $("password").value;
  let user = users.find(u => u.email === email);

  if (registering) {
    if (user) return ($("authMsg").textContent = "This email is already registered. Log in instead.");
    user = { name: $("name").value.trim(), email, password, role: "student" };
    users.push(user);
    save("gc_users", users);
  } else if (!user || user.password !== password) {
    return ($("authMsg").textContent = "Wrong email or password.");
  }

  currentUser = { name: user.name, email: user.email, role: user.role };
  save("gc_session", currentUser);
  e.target.reset();
  start();
};

$("logout").onclick = () => {
  localStorage.removeItem("gc_session");
  location.reload();
};

// ---- Navigation ----
function showTab(name) {
  document.querySelectorAll(".tab").forEach(t => (t.hidden = t.id !== name));
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
}
document.querySelectorAll("nav button").forEach(b => (b.onclick = () => showTab(b.dataset.tab)));

// ---- Report an issue ----
$("issueForm").onsubmit = e => {
  e.preventDefault();
  issues.unshift({
    id: Date.now(),
    title: $("title").value.trim(),
    category: $("category").value,
    location: $("location").value.trim(),
    desc: $("desc").value.trim(),
    status: "Pending",
    by: currentUser.name,
    date: new Date().toLocaleDateString("en-IN")
  });
  save("gc_issues", issues);
  e.target.reset();
  render();
  showTab("issues");
};

// ---- Search, filter and list ----
function renderList() {
  const q = $("search").value.toLowerCase();
  const cat = $("fCategory").value;
  const status = $("fStatus").value;
  const found = issues.filter(i =>
    (!q || (i.title + " " + i.location).toLowerCase().includes(q)) &&
    (!cat || i.category === cat) &&
    (!status || i.status === status));

  $("list").innerHTML = found.map(i => `
    <article class="panel issue">
      <h2>${ICONS[i.category]} ${esc(i.title)}</h2>
      <span class="badge ${i.status === "Resolved" ? "resolved" : i.status === "In Progress" ? "progress" : ""}">${STATUS_ICONS[i.status]} ${i.status}</span>
      <p>${esc(i.desc)}</p>
      <small>${i.category} | 📍 ${esc(i.location)} | ${esc(i.by)}, ${i.date}</small>
      ${currentUser.role === "admin" ? `
      <div class="admin">
        <select data-id="${i.id}" data-field="category" aria-label="Category">${options(CATEGORIES, i.category)}</select>
        <select data-id="${i.id}" data-field="status" aria-label="Status">${options(STATUSES, i.status)}</select>
      </div>` : ""}
    </article>`).join("") || `<p class="panel">No issues found. Report one or change the filters.</p>`;
}
["search", "fCategory", "fStatus"].forEach(id => ($(id).oninput = renderList));

$("list").onchange = e => {
  const { id, field } = e.target.dataset;
  if (!id || currentUser.role !== "admin") return;
  issues.find(i => i.id === Number(id))[field] = e.target.value;
  save("gc_issues", issues);
  render();
};

// ---- Dashboard ----
function renderDashboard() {
  const count = status => issues.filter(i => i.status === status).length;
  const stats = [["Total complaints", issues.length], ...STATUSES.map(s => [s, count(s)])];
  $("stats").innerHTML = stats.map(([label, n]) => `<div class="stat"><span class="icon">${STATUS_ICONS[label]}</span><b>${n}</b>${label}</div>`).join("");

  const totals = CATEGORIES.map(c => issues.filter(i => i.category === c).length);
  const max = Math.max(1, ...totals);
  $("chart").innerHTML = CATEGORIES.map((c, n) => `
    <div class="row"><span>${ICONS[c]} ${c}</span>
      <div class="bar"><div style="background:var(--c${n});width:${totals[n] / max * 100}%"></div></div>
      <span>${totals[n]}</span></div>`).join("");
}

function render() { renderDashboard(); renderList(); }

function start() {
  if (!currentUser) return;
  $("auth").hidden = true;
  $("app").hidden = false;
  $("userBar").hidden = false;
  $("who").textContent = `${currentUser.name} (${currentUser.role})`;
  render();
  showTab("dashboard");
}
start();
