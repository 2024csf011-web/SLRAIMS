(function () {

    function init() {

        const token = sessionStorage.getItem("token");

        let user;

        try {
            user = JSON.parse(sessionStorage.getItem("user"));
        } catch {
            return;
        }

        if (!token || !user || user.role !== "admin") return;

        if (document.getElementById("adminAnalytics")) return;

        const panel = document.createElement("section");

        panel.id = "adminAnalytics";

        panel.innerHTML = `
            <div class="analytics-heading">
                <div>
                    <h2>Administrative Analytics</h2>
                    <p>Live university complaint statistics</p>
                </div>

                <button id="analyticsRefresh" type="button">
                    Refresh Analytics
                </button>
            </div>

            <div id="analyticsMetrics"></div>

            <div class="analytics-grid">

                <article class="analytics-card">
                    <h3>Complaint Distribution</h3>

                    <div id="analyticsDonut">
                        <div class="donut-center">
                            <strong id="donutTotal">--</strong>
                            <small>Total Complaints</small>
                        </div>
                    </div>

                    <div id="analyticsLegend"></div>
                </article>

                <article class="analytics-card">
                    <h3>Complaint Overview</h3>
                    <div id="analyticsBars"></div>
                </article>

            </div>

            <article class="analytics-card">
                <h3>Complaint Resolution Rate</h3>

                <strong id="resolutionRate">--</strong>

                <div class="resolution-track">
                    <div id="resolutionFill"></div>
                </div>

                <p id="resolutionText"></p>
            </article>

            <p id="analyticsStatus" role="status"></p>

            <a class="analytics-report" href="reports.html">
                Open Detailed Reports
            </a>
        `;

        const services = document.querySelector(".services");

        const main = document.querySelector("main")
            || document.body;

        if (services) {
            services.before(panel);
        } else {
            main.appendChild(panel);
        }

        const el = id => document.getElementById(id);

        const colors = [
            "#f59e0b",
            "#2563eb",
            "#16a34a",
            "#94a3b8"
        ];

        function number(value) {

            if (value === null || value === undefined) {
                throw new Error("Required statistics unavailable.");
            }

            const n = Number(value);

            if (!Number.isFinite(n) || n < 0) {
                throw new Error("Invalid statistics.");
            }

            return n;
        }

        function create(tag, text, className) {

            const node = document.createElement(tag);

            node.textContent = text;

            if (className) node.className = className;

            return node;
        }

        function render(stats) {

            const students = number(stats.total_students);

            const officers = number(stats.total_officers);

            const total = number(
                stats.total_complaints ?? stats.total
            );

            const pending = number(
                stats.pending ?? stats.pending_complaints
            );

            const progress = number(
                stats.in_progress ?? stats.in_progress_complaints
            ) + number(stats.assigned ?? 0);

            const resolved = number(
                stats.resolved ?? stats.resolved_complaints
            );

            if (pending + progress + resolved > total) {
                throw new Error("Complaint totals are inconsistent.");
            }

            const other = total - pending - progress - resolved;

            const metrics = [
                ["Registered Students", students, "#2563eb"],
                ["Grievance Officers", officers, "#7c3aed"],
                ["Total Complaints", total, "#0891b2"],
                ["Resolved Complaints", resolved, "#16a34a"]
            ];

            el("analyticsMetrics").replaceChildren();

            metrics.forEach(item => {

                const card = create("div", "", "analytics-metric");

                card.style.borderTopColor = item[2];

                const value = create("strong", String(item[1]));

                value.style.color = item[2];

                card.append(
                    create("p", item[0]),
                    value
                );

                el("analyticsMetrics").appendChild(card);
            });

            const values = [pending, progress, resolved, other];

            const labels = [
                "Pending",
                "Assigned / In Progress",
                "Resolved",
                "Other Statuses"
            ];

            el("donutTotal").textContent = total;

            let start = 0;

            const segments = values.map((value, index) => {

                const end = start + (total ? value / total * 100 : 0);

                const segment =
                    colors[index] + " " + start + "% " + end + "%";

                start = end;

                return segment;
            });

            el("analyticsDonut").style.background = total
                ? "conic-gradient(" + segments.join(",") + ")"
                : "#e2e8f0";

            el("analyticsLegend").replaceChildren();

            el("analyticsBars").replaceChildren();

            values.forEach((value, index) => {

                const legend = create("div", "", "analytics-legend-row");

                const dot = create("span", "", "analytics-dot");

                dot.style.background = colors[index];

                legend.append(
                    dot,
                    create("span", labels[index] + ": " + value)
                );

                el("analyticsLegend").appendChild(legend);

                const row = create("div", "", "analytics-bar-row");

                row.appendChild(
                    create("p", labels[index] + " - " + value)
                );

                const track = create("div", "", "analytics-bar-track");

                const bar = create("div", "", "analytics-bar-fill");

                bar.style.width =
                    (total ? value / total * 100 : 0) + "%";

                bar.style.background = colors[index];

                track.appendChild(bar);

                row.appendChild(track);

                el("analyticsBars").appendChild(row);
            });

            const rate = total
                ? Math.round(resolved / total * 100)
                : 0;

            el("resolutionRate").textContent =
                total ? rate + "%" : "N/A";

            el("resolutionFill").style.width = rate + "%";

            el("resolutionText").textContent =
                resolved + " of " + total +
                " complaints have been resolved.";
        }

        let loading = false;

        async function loadAnalytics() {

            if (loading) return;

            loading = true;

            el("analyticsRefresh").disabled = true;

            el("analyticsStatus").textContent =
                "Loading live statistics...";

            try {

                const response = await fetch("/api/admin/stats", {

                    headers: {
                        Authorization: "Bearer " + token
                    },

                    cache: "no-store"
                });

                if (response.status === 401 ||
                    response.status === 403) {

                    window.location.replace("login.html");

                    return;
                }

                const data = await response.json();

                if (!response.ok || !data.success || !data.stats) {
                    throw new Error("Unable to load statistics.");
                }

                render(data.stats);

                el("analyticsStatus").textContent =
                    "Last updated: " + new Date().toLocaleString();

            } catch (error) {

                el("analyticsStatus").textContent =
                    error.message + " Displayed data may be outdated.";

            } finally {

                loading = false;

                el("analyticsRefresh").disabled = false;
            }
        }

        el("analyticsRefresh").addEventListener(
            "click", loadAnalytics
        );

        loadAnalytics();

        setInterval(() => {
            if (!document.hidden) loadAnalytics();
        }, 30000);
    }

    if (document.readyState === "loading") {

        document.addEventListener("DOMContentLoaded", init);

    } else {

        init();
    }

})();
