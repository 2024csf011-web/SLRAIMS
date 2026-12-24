(function () {
    function init() {
        document.body.classList.add("dashboard-v2");

        const sidebar = document.querySelector(".sidebar");
        const header = document.querySelector(".topbar, .main > .header");

        if (!sidebar || !header) return;
        if (document.querySelector(".dv-menu")) return;

        sidebar.id = sidebar.id || "dashboardSidebar";

        const button = document.createElement("button");
        button.type = "button";
        button.className = "dv-menu";
        button.innerHTML = '<i class="fa-solid fa-bars"></i>';
        button.setAttribute("aria-label", "Toggle navigation");
        button.setAttribute("aria-controls", sidebar.id);
        button.setAttribute("aria-expanded", "false");

        header.prepend(button);

        function setOpen(open) {
            document.body.classList.toggle("dv-sidebar-open", open);
            button.setAttribute("aria-expanded", String(open));
        }

        button.addEventListener("click", function () {
            setOpen(!document.body.classList.contains("dv-sidebar-open"));
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") setOpen(false);
        });

        document.addEventListener("click", function (event) {
            if (!sidebar.contains(event.target) &&
                !button.contains(event.target)) {
                setOpen(false);
            }
        });

        sidebar.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                setOpen(false);
            });
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();