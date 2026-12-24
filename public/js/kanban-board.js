(function () {
    function init() {
        if (document.getElementById("kbBoard")) return;

        const panel = document.querySelector("section.panel");
        if (!panel) return;

        const statuses = [
            { key: "pending", name: "Pending", color: "#d97706" },
            { key: "assigned", name: "Assigned", color: "#2563eb" },
            { key: "in_progress", name: "In Progress", color: "#7c3aed" },
            { key: "resolved", name: "Resolved", color: "#059669" },
            { key: "rejected", name: "Rejected", color: "#dc2626" }
        ];

        let complaints = [];
        let loading = false;
        let timer = null;

        const toolbar = document.createElement("div");
        toolbar.id = "kbToolbar";

        toolbar.innerHTML = `
            <button type="button" class="kb-switch active" id="kbListButton">
                <i class="fa-solid fa-list"></i> List View
            </button>
            <button type="button" class="kb-switch" id="kbBoardButton">
                <i class="fa-solid fa-table-columns"></i> Board View
            </button>
        `;

        const board = document.createElement("section");
        board.id = "kbBoard";
        board.hidden = true;

        board.innerHTML = `
            <div class="kb-heading">Complaint Management Board</div>
            <div class="kb-subtitle">
                Monitor complaints across every stage.
            </div>
            <div class="kb-controls">
                <input id="kbSearch" type="search"
                    placeholder="Search complaint ID, title or student..."
                    aria-label="Search complaints">
                <select id="kbCategory" aria-label="Filter category">
                    <option value="">All Categories</option>
                </select>
                <button type="button" class="kb-switch" id="kbRefresh">
                    <i class="fa-solid fa-rotate"></i> Refresh
                </button>
            </div>
            <div id="kbMessage" role="status"></div>
            <div class="kb-columns" id="kbColumns"></div>
        `;

        panel.before(toolbar, board);

        const search = board.querySelector("#kbSearch");
        const category = board.querySelector("#kbCategory");
        const columns = board.querySelector("#kbColumns");
        const message = board.querySelector("#kbMessage");
        const listButton = toolbar.querySelector("#kbListButton");
        const boardButton = toolbar.querySelector("#kbBoardButton");

        function element(tag, className, text) {
            const node = document.createElement(tag);
            node.className = className;
            if (text !== undefined) node.textContent = String(text);
            return node;
        }

        function statusOf(value) {
            return String(value || "")
                .trim()
                .toLowerCase()
                .replace(/[\s-]+/g, "_");
        }

        function updateCategories() {
            const selected = category.value;

            category.replaceChildren(
                new Option("All Categories", "")
            );

            const values = [...new Set(
                complaints.map(c => c.category).filter(Boolean)
            )].sort();

            values.forEach(value => {
                category.add(new Option(value, value));
            });

            if (values.includes(selected)) {
                category.value = selected;
            }
        }

        function createCard(c) {
            const card = element("article", "kb-card");

            card.append(
                element("div", "kb-id", "Complaint #" + c.id),
                element("div", "kb-title", c.title || "Untitled"),
                element("span", "kb-category", c.category || "General"),
                element("div", "kb-meta", "Student: " + (c.student_name || "Unknown")),
                element("div", "kb-meta", "Officer: " + (c.officer_name || "Not assigned"))
            );

            const date = new Date(c.created_at);

            if (c.created_at && !Number.isNaN(date.getTime())) {
                card.appendChild(
                    element("div", "kb-meta", date.toLocaleDateString())
                );
            }

            const button = element("button", "kb-view", "View Details");
            button.type = "button";

            button.addEventListener("click", function () {
                if (typeof window.viewComplaint === "function") {
                    window.viewComplaint(c.id);
                } else {
                    showList();
                    message.textContent = "Open complaint details from List View.";
                }
            });

            card.appendChild(button);
            return card;
        }

        function render() {
            columns.replaceChildren();

            const query = search.value.trim().toLowerCase();
            const selected = category.value;

            const filtered = complaints.filter(c => {
                const text = [
                    c.id, c.title, c.student_name,
                    c.category, c.officer_name
                ].join(" ").toLowerCase();

                return text.includes(query) &&
                    (!selected || c.category === selected);
            });

            const known = new Set(statuses.map(s => s.key));
            const groups = [...statuses];

            if (filtered.some(c => !known.has(statusOf(c.status)))) {
                groups.push({
                    key: "other",
                    name: "Other",
                    color: "#64748b"
                });
            }

            groups.forEach(status => {
                const group = filtered.filter(c => {
                    const key = statusOf(c.status);
                    return status.key === "other"
                        ? !known.has(key)
                        : key === status.key;
                });

                const column = element("div", "kb-column");
                column.style.setProperty("--kb-accent", status.color);

                const head = element("div", "kb-column-head");

                head.append(
                    element("span", "", status.name),
                    element("span", "kb-count", group.length)
                );

                column.appendChild(head);

                if (!group.length) {
                    column.appendChild(
                        element("div", "kb-empty", "No complaints")
                    );
                } else {
                    group.forEach(c => {
                        column.appendChild(createCard(c));
                    });
                }

                columns.appendChild(column);
            });
        }

        async function loadBoard() {
            if (loading || board.hidden) return;

            const token = sessionStorage.getItem("token");

            if (!token) {
                location.href = "/login.html";
                return;
            }

            loading = true;
            message.textContent = "Loading complaints...";

            try {
                const response = await fetch("/api/admin/complaints", {
                    headers: {
                        Authorization: "Bearer " + token
                    },
                    cache: "no-store"
                });

                if (response.status === 401 ||
                    response.status === 403) {
                    complaints = [];
                    columns.replaceChildren();
                    message.textContent = "Session expired or access denied.";
                    clearInterval(timer);
                    timer = null;
                    return;
                }

                const data = await response.json();

                if (!response.ok ||
                    !data.success ||
                    !Array.isArray(data.complaints)) {
                    throw new Error("Unable to load complaints.");
                }

                complaints = data.complaints;

                updateCategories();
                render();

                message.textContent =
                    complaints.length + " complaints | Updated: " +
                    new Date().toLocaleTimeString();

            } catch (error) {
                message.textContent =
                    "Unable to refresh. Displayed records may be outdated.";
            } finally {
                loading = false;
            }
        }

        function showList() {
            board.hidden = true;
            panel.classList.remove("kb-list-hidden");

            listButton.classList.add("active");
            boardButton.classList.remove("active");

            clearInterval(timer);
            timer = null;

            if (typeof window.loadComplaints === "function") {
                window.loadComplaints();
            }
        }

        function showBoard() {
            panel.classList.add("kb-list-hidden");
            board.hidden = false;

            listButton.classList.remove("active");
            boardButton.classList.add("active");

            loadBoard();

            clearInterval(timer);

            timer = setInterval(function () {
                if (!document.hidden && !board.hidden) {
                    loadBoard();
                }
            }, 30000);
        }

        listButton.addEventListener("click", showList);
        boardButton.addEventListener("click", showBoard);
        search.addEventListener("input", render);
        category.addEventListener("change", render);

        board.querySelector("#kbRefresh")
            .addEventListener("click", loadBoard);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();