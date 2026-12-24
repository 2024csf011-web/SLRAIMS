const token = sessionStorage.getItem("token");
const el = id => document.getElementById(id);

let complaints = [];
let role = "";
let selectedId = null;

if (!token) {
    location.replace("login.html");
}

async function api(path, options = {}) {

    const response = await fetch("/api/advanced" + path, {
        ...options,
        headers: {
            Authorization: "Bearer " + token
        }
    });

    if (response.status === 401) {
        location.replace("login.html");
        throw new Error("Login required.");
    }

    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

function date(value) {
    return new Date(value).toLocaleString();
}

function status(value) {
    return String(value || "").replace(/_/g, " ");
}

function node(tag, text, parent, className) {

    const item = document.createElement(tag);

    if (className) item.className = className;

    item.textContent = text;

    parent.appendChild(item);

    return item;
}

function error(message) {
    el("message").textContent = message;
}

async function loadNotifications() {

    const data = await api("/notifications");

    el("unread").textContent = data.unread;

    const list = el("notifications");
    list.replaceChildren();

    if (!data.notifications.length) {
        node("p", "No notifications yet.", list);
    }

    data.notifications.forEach(n => {

        const item = node("div", "", list,
            Number(n.is_read) === 1 ? "item" : "item unread");

        node("strong", n.title, item);
        node("p", n.message, item);
        node("small", date(n.created_at), item);
    });
}

function renderComplaints() {

    const query = el("search").value.toLowerCase();

    const list = el("complaints");
    list.replaceChildren();

    const filtered = complaints.filter(c =>
        `${c.id} ${c.title} ${c.category} ${status(c.status)}`
        .toLowerCase().includes(query)
    );

    if (!filtered.length) {
        node("p", "No complaints found.", list);
    }

    filtered.forEach(c => {

        const item = node("div", "", list, "item");

        node("strong", "#" + c.id + " - " + c.title, item);
        node("p", c.category + " | " + status(c.status), item);

        const btn = node("button", "View Timeline", item);

        btn.addEventListener("click", () => {
            loadHistory(c.id).catch(e => error(e.message));
        });
    });
}

async function loadComplaints() {

    const data = await api("/complaints");

    complaints = data.complaints;
    role = data.role;

    const pages = {
        student:"student.html",
        admin:"admin.html",
        officer:"officer.html"
    };

    el("backLink").href = pages[role] || "login.html";

    el("complaintCount").textContent = complaints.length;

    renderComplaints();
}

async function loadHistory(id) {

    const data = await api(`/complaints/${id}/history`);

    selectedId = id;

    el("historyTitle").textContent = "Complaint #" + id;

    el("currentStatus").textContent =
        "Current status: " + status(data.complaint.status);

    const timeline = el("timeline");
    timeline.replaceChildren();

    if (!data.events.some(e => e.event_type === "submitted")) {

        const initial = node(
            "div", "", timeline, "timeline-item"
        );

        node("strong", "Original submission", initial);

        node("p", date(data.complaint.created_at), initial);

        node("small",
            "Detailed history unavailable before the upgrade.",
            initial);
    }

    data.events.forEach(e => {

        const item = node(
            "div", "", timeline, "timeline-item"
        );

        node("strong",
            e.event_type === "submitted"
                ? "Complaint submitted"
                : "Complaint updated",
            item);

        node("p",
            e.old_status
                ? status(e.old_status) + " to " +
                  status(e.new_status)
                : status(e.new_status),
            item);

        if (
            Number(e.assignment_changed) &&
            e.event_type !== "submitted"
        ) {
            node("p", "Officer assignment changed.", item);
        }

        node("small", date(e.created_at), item);
    });

    el("receipt").hidden = role !== "student";
    el("historyCard").hidden = false;

    el("historyCard").scrollIntoView({
        behavior:"smooth"
    });
}

el("markRead").addEventListener("click", async () => {

    try {
        await api("/notifications/read-all", {
            method:"PUT"
        });

        await loadNotifications();

    } catch(e) {
        error(e.message);
    }
});

el("search").addEventListener("input", renderComplaints);

el("receipt").addEventListener("click", async () => {

    if (!selectedId) return;

    try {
        const response = await fetch(
            `/api/advanced/complaints/${selectedId}/receipt`,
            {headers:{Authorization:"Bearer " + token}}
        );

        if (!response.ok) throw new Error("Receipt unavailable.");

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `Complaint-${selectedId}.pdf`;

        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch(e) {
        error(e.message);
    }
});

if (token) {

    Promise.all([
        loadComplaints(),
        loadNotifications()
    ]).catch(e => error(e.message));

    setInterval(() => {
        if (!document.hidden) {
            loadNotifications().catch(e => error(e.message));
        }
    }, 20000);
}
