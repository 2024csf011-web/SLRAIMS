(function () {

    function init() {

        const token = sessionStorage.getItem("token");

        let user;

        try {
            user = JSON.parse(sessionStorage.getItem("user"));
        } catch {
            return;
        }

        if (!token || !user || user.role !== "student") return;

        if (document.getElementById("notificationWidget")) return;

        const key = "slraims_notifications_" + user.id;

        let state = {
            initialized: false,
            statuses: {},
            notifications: []
        };

        try {
            const saved = JSON.parse(localStorage.getItem(key));
            if (saved && saved.statuses && Array.isArray(saved.notifications)) {
                state = saved;
            }
        } catch {}

        const widget = document.createElement("div");

        widget.id = "notificationWidget";

        widget.innerHTML = `
            <button id="notificationBell" type="button"
                aria-label="Notifications"
                aria-expanded="false">

                <svg width="22" height="22" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor"
                    stroke-width="2">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/>
                    <path d="M10 21h4"/>
                </svg>

                <span id="notificationCount" hidden>0</span>

            </button>

            <section id="notificationPanel" hidden>

                <div class="notification-heading">
                    <h3>Notifications</h3>
                    <button id="markAllRead" type="button">
                        Mark all as read
                    </button>
                </div>

                <p id="notificationStatus" role="status"></p>

                <div id="notificationList"></div>

                <a href="my-complaints.html"
                    class="notification-link">
                    View My Complaints
                </a>

            </section>
        `;

        document.body.appendChild(widget);

        const el = id => document.getElementById(id);

        const labels = {
            pending: "Complaint Submitted",
            assigned: "Officer Assigned",
            in_progress: "Complaint Under Review",
            resolved: "Complaint Resolved",
            rejected: "Complaint Rejected"
        };

        function save() {
            try {
                localStorage.setItem(key, JSON.stringify(state));
            } catch {}
        }

        function render() {

            const list = el("notificationList");

            list.replaceChildren();

            const unread = state.notifications.filter(n => !n.read).length;

            el("notificationCount").textContent =
                unread > 99 ? "99+" : unread;

            el("notificationCount").hidden = unread === 0;

            if (!state.notifications.length) {

                const empty = document.createElement("p");

                empty.textContent = "You have no new notifications.";

                list.appendChild(empty);

                return;
            }

            state.notifications.forEach(n => {

                const item = document.createElement("article");

                item.className =
                    "notification-item " +
                    (n.read ? "" : "notification-unread");

                const title = document.createElement("strong");

                title.textContent = n.title;

                const description = document.createElement("p");

                description.textContent =
                    "Complaint #" + n.complaintId +
                    " - " + n.title;

                const date = document.createElement("small");

                date.textContent =
                    "Detected: " + new Date(n.time).toLocaleString();

                item.append(title, description, date);

                list.appendChild(item);
            });
        }

        let loading = false;

        async function checkNotifications() {

            if (loading) return;

            loading = true;

            try {

                const response = await fetch(
                    "/api/complaints/my-complaints",
                    {
                        headers: {
                            Authorization: "Bearer " + token
                        },
                        cache: "no-store"
                    }
                );

                if (response.status === 401 ||
                    response.status === 403) {

                    el("notificationStatus").textContent =
                        "Please login again.";

                    return;
                }

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error("Unable to fetch complaints");
                }

                if (!Array.isArray(data.complaints)) return;

                data.complaints.forEach(c => {

                    const id = String(c.id);

                    const previous = state.statuses[id];

                    if (state.initialized &&
                        previous !== c.status) {

                        state.notifications.unshift({

                            complaintId: c.id,

                            title: labels[c.status] ||
                                "Complaint Status Updated",

                            time: new Date().toISOString(),

                            read: false

                        });
                    }

                    state.statuses[id] = c.status;

                });

                state.initialized = true;

                state.notifications =
                    state.notifications.slice(0, 50);

                save();

                render();

                el("notificationStatus").textContent =
                    "Last checked: " +
                    new Date().toLocaleTimeString();

            } catch {

                el("notificationStatus").textContent =
                    "Unable to check for new updates.";

            } finally {

                loading = false;
            }
        }

        el("notificationBell").addEventListener("click", () => {

            const panel = el("notificationPanel");

            panel.hidden = !panel.hidden;

            el("notificationBell").setAttribute(
                "aria-expanded", String(!panel.hidden)
            );

            if (!panel.hidden) checkNotifications();
        });

        el("markAllRead").addEventListener("click", () => {

            state.notifications.forEach(n => n.read = true);

            save();

            render();
        });

        document.addEventListener("keydown", event => {

            if (event.key === "Escape") {

                el("notificationPanel").hidden = true;

                el("notificationBell").setAttribute(
                    "aria-expanded", "false"
                );
            }
        });

        render();

        checkNotifications();

        setInterval(() => {

            if (!document.hidden) checkNotifications();

        }, 20000);

    }

    if (document.readyState === "loading") {

        document.addEventListener("DOMContentLoaded", init);

    } else {

        init();
    }

})();
