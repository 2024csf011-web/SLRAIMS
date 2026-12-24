(function () {
    function init() {
        const sidebar = document.querySelector(".sidebar");
        const header = document.querySelector(".topbar, .main > .header");

        if (!sidebar || !header) return;
        if (document.querySelector(".mp-tools")) return;

        const tools = document.createElement("div");
        tools.className = "mp-tools";

        const collapse = document.createElement("button");
        collapse.type = "button";
        collapse.className = "mp-button mp-collapse";
        collapse.innerHTML = '<i class="fa-solid fa-bars"></i>';
        collapse.setAttribute("aria-label", "Toggle desktop sidebar");
        collapse.setAttribute("aria-expanded", "true");
        collapse.setAttribute("aria-controls", sidebar.id || "dashboardSidebar");

        collapse.addEventListener("click", function () {
            const hidden = document.body.classList.toggle("mp-collapsed");
            collapse.setAttribute("aria-expanded", String(!hidden));
            collapse.title = hidden ? "Show sidebar" : "Hide sidebar";
        });

        const search = document.createElement("button");
        search.type = "button";
        search.className = "mp-button";
        search.innerHTML =
            '<i class="fa-solid fa-magnifying-glass"></i> Search <kbd>Ctrl K</kbd>';

        tools.append(collapse, search);
        header.prepend(tools);

        const dialog = document.createElement("dialog");
        dialog.className = "mp-search-dialog";
        dialog.setAttribute("aria-label", "Search dashboard navigation");

        dialog.innerHTML = `
            <div class="mp-search-head">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input class="mp-search-input"
                       placeholder="Search dashboard pages..."
                       aria-label="Search dashboard pages">
                <button type="button" class="mp-button mp-close">Esc</button>
            </div>
            <div class="mp-search-label">QUICK NAVIGATION</div>
            <div class="mp-search-results"></div>
            <div class="mp-search-footer">
                Enter to open first result | Esc to close
            </div>
        `;

        document.body.appendChild(dialog);

        const input = dialog.querySelector(".mp-search-input");
        const results = dialog.querySelector(".mp-search-results");

        const links = Array.from(sidebar.querySelectorAll("a"))
            .map(function (link) {
                return {
                    element: link,
                    name: link.textContent.trim(),
                    href: link.getAttribute("href")
                };
            })
            .filter(function (item) {
                return item.name &&
                    item.href &&
                    item.href !== "#" &&
                    !/logout|sign out/i.test(item.name) &&
                    !/^javascript:/i.test(item.href);
            });

        function render() {
            results.replaceChildren();

            const query = input.value.trim().toLowerCase();

            const filtered = links.filter(function (item) {
                return item.name.toLowerCase().includes(query);
            });

            filtered.forEach(function (item) {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "mp-result";

                const icon = document.createElement("i");
                icon.className = "fa-solid fa-arrow-up-right-from-square";

                const label = document.createElement("span");
                label.textContent = item.name;

                button.append(icon, label);

                button.addEventListener("click", function () {
                    dialog.close();
                    item.element.click();
                });

                results.appendChild(button);
            });

            if (!filtered.length) {
                const empty = document.createElement("p");
                empty.className = "mp-search-label";
                empty.textContent = "No matching pages found.";
                results.appendChild(empty);
            }
        }

        function openSearch() {
            if (dialog.open) return;
            input.value = "";
            render();
            dialog.showModal();
            input.focus();
        }

        search.addEventListener("click", openSearch);
        input.addEventListener("input", render);

        dialog.querySelector(".mp-close")
            .addEventListener("click", function () {
                dialog.close();
            });

        input.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                event.preventDefault();
                const first = results.querySelector(".mp-result");
                if (first) first.click();
            }
        });

        document.addEventListener("keydown", function (event) {
            if ((event.ctrlKey || event.metaKey) &&
                event.key.toLowerCase() === "k") {
                event.preventDefault();
                openSearch();
            }
        });

        dialog.addEventListener("close", function () {
            search.focus();
        });

        const container = document.createElement("div");
        container.id = "mp-toast-container";
        container.setAttribute("aria-live", "polite");
        document.body.appendChild(container);

        window.showModernToast = function (message, type) {
            const allowed = ["success", "error", "info"];
            type = allowed.includes(type) ? type : "info";

            const toast = document.createElement("div");
            toast.className = "mp-toast " + type;

            const icon = document.createElement("i");
            icon.className = type === "success"
                ? "fa-solid fa-circle-check"
                : type === "error"
                ? "fa-solid fa-circle-exclamation"
                : "fa-solid fa-circle-info";

            const text = document.createElement("span");
            text.textContent = String(message);

            const close = document.createElement("button");
            close.type = "button";
            close.textContent = "X";
            close.setAttribute("aria-label", "Dismiss notification");

            close.addEventListener("click", function () {
                toast.remove();
            });

            toast.append(icon, text, close);
            container.appendChild(toast);

            while (container.children.length > 4) {
                container.firstElementChild.remove();
            }

            setTimeout(function () {
                toast.remove();
            }, 6000);
        };
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();