(function () {
    function init() {
        const page = location.pathname.toLowerCase();

        let role = "student";
        let icon = "fa-scale-balanced";

        if (page.endsWith("/admin.html")) {
            role = "admin";
            icon = "fa-shield-halved";
        }

        if (page.endsWith("/officer.html")) {
            role = "officer";
            icon = "fa-clipboard-check";
        }

        document.body.classList.add("dv-" + role);

        let hero = document.querySelector(".welcome");

        if (!hero && role === "officer") {
            const stats = document.querySelector(".main .stats");

            if (stats) {
                hero = document.createElement("section");
                hero.className = "dv-officer-welcome";

                const heading = document.createElement("h2");
                heading.textContent = "Welcome, Officer!";

                const description = document.createElement("p");
                description.textContent = "Review cases. Resolve concerns. Make a difference.";

                hero.append(heading, description);
                stats.before(hero);
            }
        }

        if (!hero || hero.querySelector(".dv-hero-icon")) return;

        const graphic = document.createElement("div");
        graphic.className = "dv-hero-icon";
        graphic.setAttribute("aria-hidden", "true");

        const symbol = document.createElement("i");
        symbol.className = "fa-solid " + icon;

        graphic.appendChild(symbol);
        hero.appendChild(graphic);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();