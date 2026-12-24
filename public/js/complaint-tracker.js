(function () {
    async function init() {

        const token = sessionStorage.getItem("token");

        if (!token) return;
        if (document.getElementById("liveTracker")) return;

        const panel = document.createElement("section");

        panel.id = "liveTracker";

        panel.innerHTML = `
            <h2>Live Complaint Tracker</h2>
            <p>Track the progress of your submitted complaints.</p>

            <div class="tracker-controls">

                <input id="trackerSearch"
                    placeholder="Search by title or complaint ID">

                <select id="trackerFilter">
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="assigned">Assigned</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                </select>

                <button id="trackerRefresh" type="button">
                    Refresh Status
                </button>

            </div>

            <p id="trackerStatus" role="status"></p>

            <div id="trackerResults"></div>
        `;

        const main = document.querySelector("main")
            || document.body;

        main.appendChild(panel);

        const el = id => document.getElementById(id);

        let complaints = [];
        let loading = false;

        const labels = {
            pending: "Pending",
            assigned: "Assigned",
            in_progress: "In Progress",
            resolved: "Resolved",
            rejected: "Rejected"
        };

        function create(tag, text, className) {

            const node = document.createElement(tag);

            node.textContent = text || "";

            if (className) node.className = className;

            return node;
        }

        function formatDate(value) {

            if (!value) return "Not available";

            const date = new Date(value);

            return Number.isNaN(date.getTime())
                ? "Not available"
                : date.toLocaleString();
        }

        function render() {

            const query = el("trackerSearch").value
                .trim().toLowerCase();

            const filter = el("trackerFilter").value;

            const results = el("trackerResults");

            results.replaceChildren();

            const filtered = complaints.filter(c => {

                const matches =
                    String(c.title).toLowerCase().includes(query)
                    || String(c.id).includes(query);

                return matches && (!filter || c.status === filter);
            });

            if (!filtered.length) {

                results.appendChild(
                    create("p", "No matching complaints found.")
                );

                return;
            }

            filtered.forEach(c => {

                const card = create("article", "", "tracker-card");

                card.appendChild(
                    create("small", "Complaint #" + c.id)
                );

                card.appendChild(
                    create("h3", c.title)
                );

                card.appendChild(
                    create("span",
                        labels[c.status] || c.status,
                        "tracker-badge tracker-" + c.status
                    )
                );

                card.appendChild(
                    create("p", "Category: " + c.category)
                );

                card.appendChild(
                    create("p",
                        "Submitted: " + formatDate(c.created_at)
                    )
                );

                const stages = [
                    "Submitted",
                    "Officer Assigned",
                    "Under Investigation",
                    "Resolved"
                ];

                const progress = {
                    pending: 0,
                    assigned: 1,
                    in_progress: 2,
                    resolved: 3
                };

                const current = progress[c.status] ?? -1;

                const timeline = create(
                    "div", "", "tracker-timeline"
                );

                if (c.status === "rejected") {

                    timeline.appendChild(
                        create("div", "Complaint Submitted",
                            "tracker-step completed")
                    );

                    timeline.appendChild(
                        create("div", "Complaint Rejected",
                            "tracker-step rejected")
                    );

                } else {

                    stages.forEach((stage, index) => {

                        const state = index === current
                            ? "current"
                            : index < current
                            ? "completed"
                            : "waiting";

                        timeline.appendChild(
                            create("div",
                                (index + 1) + ". " + stage,
                                "tracker-step " + state
                            )
                        );
                    });
                }

                card.appendChild(timeline);

                card.appendChild(
                    create("small",
                        "Last updated: " + formatDate(c.updated_at)
                    )
                );

                const details = document.createElement("details");

                details.appendChild(
                    create("summary", "View Complaint Details")
                );

                details.appendChild(
                    create("p", c.description)
                );

                details.appendChild(
                    create("h4", "Resolution Remarks")
                );

                details.appendChild(
                    create("p",
                        c.resolution || "No remarks available yet."
                    )
                );

                card.appendChild(details);

                results.appendChild(card);
            });
        }

        async function loadComplaints() {

            if (loading) return;

            loading = true;

            el("trackerRefresh").disabled = true;

            el("trackerStatus").textContent =
                "Updating complaint status...";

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

                    window.location.replace("login.html");
                    return;
                }

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error("Unable to load complaints.");
                }

                complaints = data.complaints || [];

                render();

                el("trackerStatus").textContent =
                    "Last synced: " + new Date().toLocaleTimeString();

            } catch (error) {

                el("trackerStatus").textContent =
                    "Unable to refresh. Displayed information may be outdated.";

            } finally {

                loading = false;

                el("trackerRefresh").disabled = false;
            }
        }

        el("trackerSearch").addEventListener("input", render);

        el("trackerFilter").addEventListener("change", render);

        el("trackerRefresh").addEventListener(
            "click", loadComplaints
        );

        await loadComplaints();

        setInterval(function () {

            if (!document.hidden) loadComplaints();

        }, 30000);
    }

    if (document.readyState === "loading") {

        document.addEventListener("DOMContentLoaded", init);

    } else {

        init();
    }

})();
