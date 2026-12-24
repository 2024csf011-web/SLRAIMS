(function () {
    function init() {
        const dialog = document.querySelector(".mp-search-dialog");
        if (!dialog || document.getElementById("liveSearchResults")) return;

        const input = dialog.querySelector(".mp-search-input");

        const output = document.createElement("div");
        output.id = "liveSearchResults";

        dialog.querySelector(".mp-search-results").after(output);

        const page = location.pathname.toLowerCase();

        let sources = [];

        if (page.endsWith("/admin.html")) {
            sources = [
                {
                    url: "/api/admin/students",
                    key: "students",
                    label: "Students",
                    target: "/manage-students.html"
                },
                {
                    url: "/api/admin/officers",
                    key: "officers",
                    label: "Officers",
                    target: "/manage-officers.html"
                },
                {
                    url: "/api/admin/complaints",
                    key: "complaints",
                    label: "Complaints",
                    target: "/manage-complaints.html"
                }
            ];
        } else if (page.endsWith("/student.html")) {
            sources = [{
                url: "/api/complaints/my-complaints",
                key: "complaints",
                label: "My Complaints",
                target: "/my-complaints.html"
            }];
        } else if (page.endsWith("/officer.html")) {
            sources = [{
                url: "/api/officer/my-complaints",
                key: "complaints",
                label: "Assigned Complaints",
                target: "#complaints"
            }];
        }

        let timer;
        let requestId = 0;
        let controller;

        function message(text) {
            const p = document.createElement("p");
            p.className = "ls-message";
            p.textContent = text;
            output.appendChild(p);
        }

        async function searchRecords() {
            const current = ++requestId;
            const query = input.value.trim().toLowerCase();

            if (controller) controller.abort();

            output.replaceChildren();

            if (query.length < 2 || !dialog.open) return;

            const token = sessionStorage.getItem("token");

            if (!token) {
                message("Please login again.");
                return;
            }

            controller = new AbortController();
            const signal = controller.signal;

            message("Searching live records...");

            const results = await Promise.allSettled(
                sources.map(async source => {
                    const response = await fetch(source.url, {
                        headers: {
                            Authorization: "Bearer " + token
                        },
                        cache: "no-store",
                        signal
                    });

                    if (!response.ok) {
                        throw new Error("Search unavailable");
                    }

                    const data = await response.json();

                    if (!data.success ||
                        !Array.isArray(data[source.key])) {
                        throw new Error("Invalid response");
                    }

                    return {
                        source,
                        records: data[source.key]
                    };
                })
            );

            if (current !== requestId || !dialog.open) return;

            output.replaceChildren();

            let count = 0;
            let failures = 0;

            results.forEach(result => {
                if (result.status !== "fulfilled") {
                    failures++;
                    return;
                }

                const {source, records} = result.value;

                const matches = records.filter(record => {
                    return [
                        record.id,
                        record.full_name,
                        record.roll_no,
                        record.department,
                        record.title,
                        record.category,
                        record.status
                    ].join(" ").toLowerCase().includes(query);
                }).slice(0, 6);

                if (!matches.length) return;

                const heading = document.createElement("div");
                heading.className = "mp-search-label";
                heading.textContent = source.label.toUpperCase();

                output.appendChild(heading);

                matches.forEach(record => {
                    count++;

                    const button = document.createElement("button");
                    button.type = "button";
                    button.className = "ls-record";

                    const icon = document.createElement("i");

                    icon.className = source.key === "complaints"
                        ? "fa-solid fa-clipboard-list"
                        : "fa-solid fa-user";

                    const content = document.createElement("div");

                    const name = document.createElement("strong");
                    name.textContent =
                        record.full_name || record.title || "Record";

                    const details = document.createElement("small");

                    details.textContent = [
                        "#" + record.id,
                        record.roll_no,
                        record.department,
                        record.category,
                        record.status
                    ].filter(Boolean).join(" | ");

                    content.append(name, details);
                    button.append(icon, content);

                    button.addEventListener("click", function () {
                        dialog.close();
                        location.href = source.target;
                    });

                    output.appendChild(button);
                });
            });

            if (!count && !failures) {
                message("No matching database records.");
            }

            if (failures) {
                message("Some records could not be loaded.");
            }
        }

        input.addEventListener("input", function () {
            clearTimeout(timer);
            requestId++;

            if (controller) controller.abort();

            output.replaceChildren();

            timer = setTimeout(searchRecords, 400);
        });

        dialog.addEventListener("close", function () {
            clearTimeout(timer);
            requestId++;

            if (controller) controller.abort();

            output.replaceChildren();
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();